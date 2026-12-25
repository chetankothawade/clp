import { Op } from "sequelize";
import db from "../models/index.js";
import { BaseService } from "./base.service.js";
import { getPaginationParams, buildPaginationMeta } from "./pagination.service.js";

const { CMS } = db;
const ALLOWED_CMS_SORT_FIELDS = ["id", "uuid", "title", "status", "createdAt"];

/**
 * Strips dangerous active tags, inline event handlers, and scriptable URI schemes from CMS HTML before persistence.
 * Acts as server-side defense-in-depth alongside frontend DOM sanitization.
 *
 * @param {unknown} html
 * @returns {unknown}
 */
const sanitizeCmsHtml = (html) => {
  if (typeof html !== "string") return html;
  return html
    .replace(/<\s*(script|iframe|object|embed|form|base|meta|link|svg|math)\b[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*(script|iframe|object|embed|form|base|meta|link|svg|math)\b[^>]*\/?>/gi, "")
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src|action|formaction)\s*=\s*(["'])\s*(?:javascript:|vbscript:|data:text\/html)[^"']*\2/gi, '$1="#"');
};

export const cmsService = {
  async listCms(query, role) {
    const { page, limit, offset, sortedField, sortedBy } = getPaginationParams(query, {
      allowedSortFields: ALLOWED_CMS_SORT_FIELDS,
    });
    const search = query.search || "";
    const isCustomer = String(role || "").toLowerCase() === "user";

    const whereClause = {
      ...(isCustomer ? { status: "active" } : {}),
      ...(search && {
        title: { [Op.iLike]: `%${search}%` },
      }),
    };

    const { count, rows } = await CMS.findAndCountAll({
      where: whereClause,
      attributes: ["id", "uuid", "title", "status", "createdAt"],
      limit,
      offset,
      order: [[sortedField, sortedBy]],
      raw: true,
    });

    return { cms: rows || [], pagination: buildPaginationMeta(count || 0, page, limit) };
  },

  async createCms(payload) {
    const { title, content } = payload;
    if (!title || !content) {
      BaseService.throwError(400, "validation.missing_fields");
    }
    return CMS.create({ title, content: sanitizeCmsHtml(content) });
  },

  async updateCms(uuid, payload) {
    const { title, content } = payload;
    if (!title || !content) {
      BaseService.throwError(400, "validation.missing_fields");
    }

    const cms = await CMS.findOne({ where: { uuid } });
    if (!cms) BaseService.throwError(404, "error.not_found");

    cms.title = title;
    cms.content = sanitizeCmsHtml(content);
    await cms.save();
    return cms;
  },

  async deleteCms(uuid) {
    const cms = await CMS.findOne({ where: { uuid } });
    if (!cms) BaseService.throwError(404, "error.not_found");
    await cms.destroy();
  },

  async getCms(uuid, role) {
    const isCustomer = String(role || "").toLowerCase() === "user";
    const cms = await CMS.findOne({
      where: { uuid, ...(isCustomer ? { status: "active" } : {}) },
      attributes: ["id", "uuid", "title", "content", "status", "createdAt"],
    });
    if (!cms) BaseService.throwError(404, "error.not_found");
    return cms;
  },

  async cmsStatus(uuid, status) {
    if (!status) BaseService.throwError(400, "validation.missing_fields");

    const cms = await CMS.findOne({ where: { uuid } });
    if (!cms) BaseService.throwError(404, "error.not_found");

    cms.status = status;
    await cms.save();
    return cms;
  },
};
