import nodemailer from "nodemailer";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import handlebars from "handlebars";
import logger from "./logger.js";

const DEFAULT_TEMPLATES_DIR = fileURLToPath(new URL("../../emails/templates", import.meta.url));
const LOGO_CID = "nack-logo";

const resolveBaseUrl = () => {
  const raw = process.env.FRONTEND_USER_URL || process.env.CLIENT_ORIGIN || "";
  const firstOrigin = String(raw).split(",")[0]?.trim() || "";
  return firstOrigin.replace(/\/+$/, "");
};

class EmailService {
  constructor(templatesDir = DEFAULT_TEMPLATES_DIR) {
    this.templatesDir = templatesDir;
    this.logoPath = path.join(templatesDir, "logo.png");
    this.transporter = nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT) || 2525,
      secure: process.env.MAIL_SECURE === "true",
      requireTLS: process.env.MAIL_REQUIRE_TLS === "true" || process.env.NODE_ENV === "production",
      auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASS,
      },
    });

    this.layoutVars = {
      siteName: process.env.APP_NAME || "Customer Loyalty Program",
      baseUrl: resolveBaseUrl(),
      year: new Date().getFullYear(),
    };

    this.templateCache = new Map();
    this.preloadPromise = null;
  }

  /**
   * Compiles and caches Handlebars templates once across concurrent cold-start sends.
   */
  async ensureTemplatesLoaded() {
    if (this.templateCache.size > 0) return;
    if (!this.preloadPromise) {
      // Share a single in-flight preload promise; clear on failure so a subsequent send can retry.
      this.preloadPromise = this.preloadTemplates(this.templatesDir).catch((err) => {
        this.preloadPromise = null;
        throw err;
      });
    }
    await this.preloadPromise;
  }

  async preloadTemplates(templatesDir) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const files = await fs.readdir(templatesDir);
    for (const file of files) {
      if (file.endsWith(".html")) {
        const filePath = path.join(templatesDir, file);
        // eslint-disable-next-line security/detect-non-literal-fs-filename
        const source = await fs.readFile(filePath, "utf8");
        const template = handlebars.compile(source);
        const templateKey = path.parse(file).name;
        this.templateCache.set(templateKey, template);
      }
    }
    logger.info(`Preloaded ${this.templateCache.size} email templates`);
  }

  async buildAttachments(attachments = []) {
    const list = Array.isArray(attachments) ? [...attachments] : [];
    const hasLogoCid = list.some((item) => item?.cid === LOGO_CID);
    if (hasLogoCid) return list;

    try {
      await fs.access(this.logoPath);
      list.push({
        filename: "logo.png",
        path: this.logoPath,
        cid: LOGO_CID,
      });
    } catch {
      // Skip inline attachment when no logo file exists on disk.
    }

    return list;
  }

  /**
   * Renders a named Handlebars body inside `layout.html`, attaches inline brand logo if present, and sends via SMTP.
   */
  async send(templateName, options = {}) {
    const { to, subject, cc, bcc, attachments, templateVars = {} } = options;

    if (!to) throw new Error("Recipient email (to) is required");
    if (!subject) throw new Error("Email subject is required");

    await this.ensureTemplatesLoaded();

    const bodyTemplate = this.templateCache.get(templateName);
    if (!bodyTemplate) throw new Error(`Template "${templateName}" not found`);

    const bodyHtml = bodyTemplate(templateVars);
    const layoutTemplate = this.templateCache.get("layout");
    if (!layoutTemplate) throw new Error(`Layout template "layout" not found`);

    const html = layoutTemplate({
      ...this.layoutVars,
      ...templateVars,
      body: bodyHtml,
    });

    const rawSubject = typeof subject === "function" ? subject(templateVars) : subject;
    // Strip CR/LF characters to prevent SMTP email header injection.
    const emailSubject = String(rawSubject).replace(/[\r\n]+/g, " ").trim();
    const from = `"${process.env.MAIL_FROM_NAME || "No Reply"}" <${process.env.MAIL_FROM_EMAIL || "no-reply@example.com"}>`;
    const resolvedAttachments = await this.buildAttachments(attachments);

    try {
      const info = await this.transporter.sendMail({
        from,
        to,
        cc,
        bcc,
        subject: emailSubject,
        html,
        attachments: resolvedAttachments,
      });

      logger.info({ to, messageId: info.messageId }, "Email sent");
      return info;
    } catch (err) {
      logger.error({ err }, "Email sending failed");
      const error = new Error(err.message || "Failed to send email");
      error.cause = err;
      throw error;
    }
  }
}

export const emailService = new EmailService();
