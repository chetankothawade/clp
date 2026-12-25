import { Op } from "sequelize";
import { BaseService } from "./base.service.js";
import { getPaginationParams, buildPaginationMeta } from "./pagination.service.js";
import { userRepository } from "../repositories/user.repository.js";
import fs from "fs/promises";
import path from "path";

const USER_LIST_ATTRIBUTES = ["id", "uuid", "name", "email", "phone", "avatar", "role", "status", "createdAt"];
const USER_DETAIL_ATTRIBUTES = ["id", "uuid", "name", "email", "phone", "avatar", "role", "createdAt", "status"];
const USER_ME_ATTRIBUTES = ["id", "uuid", "name", "email", "phone", "avatar", "role", "status", "createdAt"];
const USER_CSV_ATTRIBUTES = ["id", "uuid", "name", "email", "phone", "role", "status", "createdAt"];

export const userCsvFields = [
  { label: "User ID", value: "id" },
  { label: "User UUID", value: "uuid" },
  { label: "Name", value: "name" },
  { label: "Email", value: "email" },
  { label: "Phone", value: "phone" },
  { label: "Role", value: "role" },
  { label: "Status", value: "status" },
  { label: "Created Date", value: (row) => new Date(row.createdAt).toLocaleString() },
];

const hasRequiredFields = (payload, fields) => fields.every((field) => Boolean(payload[field]));
const validateCreateUserPayload = (payload) =>
  hasRequiredFields(payload, ["name", "email", "phone", "role", "password"]);
const validateUpdateUserPayload = (payload) =>
  hasRequiredFields(payload, ["name", "email", "phone", "role"]);
const validateStatusPayload = (payload) => Boolean(payload?.status);

const UPLOAD_PATH = process.env.UPLOAD_PATH || "uploads";

const buildAvatarUrl = (filename) => {
  const relativePath = `/${UPLOAD_PATH}/images/${filename}`;
  const publicBaseUrl = process.env.PUBLIC_BASE_URL?.replace(/\/+$/, "");
  return publicBaseUrl ? `${publicBaseUrl}${relativePath}` : relativePath;
};

const removeAvatarFromDisk = async (avatarUrl) => {
  if (!avatarUrl) return;
  const safeFilename = path.basename(avatarUrl);
  const oldFile = path.resolve(process.cwd(), UPLOAD_PATH, "images", safeFilename);
  try {
    await fs.unlink(oldFile);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const buildUserListWhereClause = ({ currentUserId, search = "" }) => {
  // JWT `sub` can be a UUID or legacy numeric id; match against the appropriate column when excluding self.
  const exclusionFilter = UUID_REGEX.test(String(currentUserId || ""))
    ? { uuid: { [Op.ne]: String(currentUserId) } }
    : { id: { [Op.ne]: Number(currentUserId) || 0 } };

  return {
    // Exclude suspended users and current logged-in user from admin list endpoint.
    status: { [Op.ne]: "suspended" },
    ...exclusionFilter,
    ...(search && {
      [Op.or]: [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { phone: { [Op.iLike]: `%${search}%` } },
      ],
    }),
  };
};

const ALLOWED_USER_SORT_FIELDS = ["id", "uuid", "name", "email", "phone", "role", "status", "createdAt"];

// Prevent non-super-admins from creating, modifying, or deleting `super_admin` accounts.
const assertCanManageTargetRole = (currentUser, targetRole) => {
  const callerRole = String(currentUser?.role || "").toLowerCase();
  if (String(targetRole || "").toLowerCase() === "super_admin" && callerRole !== "super_admin") {
    BaseService.throwError(403, "error.not_allowed");
  }
};

// Prevent admins from deactivating or deleting their own active session account.
const assertNotSelfMutation = (currentUser, targetUser) => {
  const callerUuid = String(currentUser?.uuid || currentUser?.id || "");
  if (callerUuid && String(targetUser?.uuid || "") === callerUuid) {
    BaseService.throwError(403, "error.not_allowed");
  }
};

export const userService = {
  async listUsers({ currentUserId, query }) {
    const { page, limit, offset, sortedField, sortedBy } = getPaginationParams(query, {
      allowedSortFields: ALLOWED_USER_SORT_FIELDS,
    });
    const search = query.search || "";
    const where = buildUserListWhereClause({ currentUserId, search });

    const { count, rows } = await userRepository.listUsers({
      where,
      attributes: USER_LIST_ATTRIBUTES,
      limit,
      offset,
      order: [[sortedField, sortedBy]],
    });

    return {
      users: rows || [],
      pagination: buildPaginationMeta(count || 0, page, limit),
    };
  },

  async createUser({ body, file, req, currentUser }) {
    if (!validateCreateUserPayload(body)) {
      BaseService.throwError(400, "validation.missing_fields");
    }
    assertCanManageTargetRole(currentUser || req?.user, body.role);

    const existingUser = await userRepository.findByEmail(body.email);
    if (existingUser) {
      BaseService.throwError(409, "auth.register.user_exists");
    }

    const avatar = file ? buildAvatarUrl(file.filename) : "";
    return userRepository.create({
      name: body.name,
      email: body.email,
      phone: body.phone,
      avatar,
      role: body.role,
      password: body.password,
    });
  },

  async updateUser({ uuid, body, file, req, currentUser }) {
    if (!validateUpdateUserPayload(body)) {
      BaseService.throwError(400, "validation.missing_fields");
    }

    const user = await userRepository.findByUuid(uuid);
    if (!user || user.status === "suspended") {
      BaseService.throwError(404, "error.not_found");
    }
    const actor = currentUser || req?.user;
    assertCanManageTargetRole(actor, user.role);
    assertCanManageTargetRole(actor, body.role);

    const emailTaken = await userRepository.findByEmailExcludingId(body.email, user.id);
    if (emailTaken) {
      BaseService.throwError(409, "validation.email_already_exists");
    }

    const previousAvatar = user.avatar;
    if (file) {
      user.avatar = buildAvatarUrl(file.filename);
    }

    user.name = body.name;
    user.email = body.email;
    user.phone = body.phone;
    user.role = body.role;
    await user.save();

    if (file && previousAvatar) {
      // Remove old avatar only after DB persistence succeeds.
      await removeAvatarFromDisk(previousAvatar);
    }

    return user;
  },

  async deleteUser(uuid, currentUser) {
    const user = await userRepository.findByUuid(uuid);
    if (!user || user.status === "suspended") {
      BaseService.throwError(404, "error.not_found");
    }
    assertCanManageTargetRole(currentUser, user.role);
    assertNotSelfMutation(currentUser, user);

    // Soft-delete strategy:
    // keep row for audit/history, prevent login/listing via suspended status.
    user.status = "suspended";
    // Prefix with timestamp so repeated soft-deletes stay unique and fit STRING(150).
    user.email = `deleted_${Date.now()}_${user.email}`.slice(0, 150);
    await user.save();
  },

  async getUser(uuid) {
    const user = await userRepository.findByUuid(uuid, USER_DETAIL_ATTRIBUTES);
    if (!user || user.status === "suspended") {
      BaseService.throwError(404, "error.not_found");
    }
    return user;
  },

  async updateUserStatus(uuid, payload, currentUser) {
    if (!validateStatusPayload(payload)) {
      BaseService.throwError(400, "validation.missing_fields");
    }

    const user = await userRepository.findByUuid(uuid);
    if (!user || user.status === "suspended") {
      BaseService.throwError(404, "error.not_found");
    }
    assertCanManageTargetRole(currentUser, user.role);
    assertNotSelfMutation(currentUser, user);

    const nextStatus = String(payload.status || "").trim().toLowerCase();
    if (nextStatus !== "active" && nextStatus !== "inactive") {
      BaseService.throwError(400, "validation.in");
    }

    user.status = nextStatus;
    await user.save();
    return user;
  },

  async getMe(userId) {
    const isUuid = UUID_REGEX.test(String(userId || ""));
    const user = isUuid
      ? await userRepository.findByUuid(String(userId), USER_ME_ATTRIBUTES)
      : await userRepository.findByPk(userId, { attributes: USER_ME_ATTRIBUTES });
    if (!user) {
      BaseService.throwError(404, "error.not_found");
    }
    if (user.status !== "active") {
      BaseService.throwError(401, "auth.login.account_inactive");
    }
    return user;
  },

  async updateMe({ userId, body, file }) {
    const isUuid = UUID_REGEX.test(String(userId || ""));
    const user = isUuid
      ? await userRepository.findByUuid(String(userId))
      : await userRepository.findByPk(userId);
    if (!user || user.status === "suspended") {
      BaseService.throwError(404, "error.not_found");
    }
    if (user.status !== "active") {
      BaseService.throwError(401, "auth.login.account_inactive");
    }

    const emailTaken = await userRepository.findByEmailExcludingId(body.email, user.id);
    if (emailTaken) {
      BaseService.throwError(409, "validation.email_already_exists");
    }

    const previousAvatar = user.avatar;
    if (file) {
      user.avatar = buildAvatarUrl(file.filename);
    }

    user.name = body.name;
    user.email = body.email;
    if (body.phone !== undefined) {
      user.phone = body.phone;
    }
    if (body.password) {
      user.password = body.password;
    }
    await user.save();

    if (file && previousAvatar) {
      await removeAvatarFromDisk(previousAvatar);
    }

    return user;
  },

  getAdminUsers() {
    return userRepository.listAdmins(USER_LIST_ATTRIBUTES);
  },

  async getUsersForCsv() {
    const users = await userRepository.listForCsv(USER_CSV_ATTRIBUTES);
    if (!users || users.length === 0) {
      BaseService.throwError(404, "No users found to export.");
    }
    return users.map((u) => (typeof u?.toJSON === "function" ? u.toJSON() : u));
  },
};
