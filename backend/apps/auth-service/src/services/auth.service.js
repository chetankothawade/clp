import crypto from "crypto";
import { Op } from "sequelize";
import db from "../models/index.js";
import { BaseService } from "./base.service.js";
import { emailService } from "../utils/sendEmail.js";
import { generateToken } from "../utils/token.js";
import logger from "../utils/logger.js";

const { User } = db;

export const authService = {
  /**
   * Registers a new end-user account, forcing the `user` role and returning a signed JWT.
   */
  async register(body) {
    const { name, email, password, phone } = body || {};
    if (!name || !email || !password) {
      BaseService.throwError(400, "auth.register.fields_required");
    }

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      BaseService.throwError(409, "auth.register.user_exists");
    }

    // Never trust client-supplied roles on public self-registration.
    const newUser = await User.create({
      name,
      email,
      password,
      ...(phone ? { phone } : {}),
      role: "user",
    });
    const token = generateToken({
      sub: newUser.uuid,
      role: newUser.role,
      permissions: [],
    });

    return {
      token,
      user: {
        uuid: newUser.uuid,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        avatar: newUser.avatar || null,
      },
    };
  },

  /**
   * Authenticates an active user with email/password credentials and issues an access token.
   */
  async login(body) {
    const { email, password } = body || {};
    if (!email || !password) {
      BaseService.throwError(400, "auth.login.fields_required");
    }

    const user = await User.scope("withPassword").findOne({ where: { email } });
    if (!user) {
      BaseService.throwError(401, "auth.login.incorrect_credentials");
    }

    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      BaseService.throwError(401, "auth.login.incorrect_credentials");
    }

    if (user.status !== "active") {
      BaseService.throwError(401, "auth.login.account_inactive");
    }

    const token = generateToken({
      sub: user.uuid,
      role: user.role,
      permissions: [],
    });
    return {
      token,
      user: {
        uuid: user.uuid,
        name: user.name,
        email: user.email,
        avatar: user.avatar || null,
        role: user.role,
      },
    };
  },

  /**
   * Issues a short-lived password reset token (15m), storing only its SHA-256 digest in Postgres.
   */
  async forgotPassword(body) {
    const { email } = body || {};
    if (!email) {
      BaseService.throwError(400, "auth.forgot_password.email_required");
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      // Avoid account enumeration on password reset requests.
      return;
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenHash = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.resetPasswordToken = resetTokenHash;
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save();

    const isAdminRole = ["admin", "super_admin"].includes(String(user.role || "").toLowerCase());
    const baseUrl = (isAdminRole ? process.env.FRONTEND_ADMIN_URL : process.env.FRONTEND_USER_URL)?.replace(/\/+$/, "");
    if (!baseUrl) {
      logger.error({ userUuid: user.uuid, role: user.role }, "Password reset frontend URL is not configured");
      return;
    }
    const resetUrl = `${baseUrl}/reset-password/${resetToken}`;

    try {
      await emailService.send("forgotPassword", {
        to: user.email,
        subject: `Hello ${user.name}, reset your password`,
        templateVars: { name: user.name, resetUrl },
      });
    } catch (error) {
      // Do not surface SMTP errors to callers, preventing email-existence timing/error side channels.
      logger.error({ err: error, userUuid: user.uuid }, "Failed to send password reset email");
    }
  },

  /**
   * Verifies a reset token against its unexpired SHA-256 hash and updates the user's password.
   */
  async resetPassword(token, body) {
    const { password } = body || {};
    if (!token || typeof token !== "string") {
      BaseService.throwError(400, "auth.reset_password.invalid_or_expired");
    }
    if (!password) {
      BaseService.throwError(400, "auth.reset_password.password_required");
    }

    const resetTokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const user = await User.scope("withPassword").findOne({
      where: {
        resetPasswordToken: resetTokenHash,
        resetPasswordExpire: { [Op.gt]: Date.now() },
      },
    });

    if (!user) {
      BaseService.throwError(400, "auth.reset_password.invalid_or_expired");
    }

    // User.beforeUpdate hook hashes `password` when changed; assign plaintext to avoid double-hashing.
    user.password = password;
    user.resetPasswordToken = null;
    user.resetPasswordExpire = null;
    await user.save();
  },

  logout(user) {
    return { role: user?.role };
  },
};
