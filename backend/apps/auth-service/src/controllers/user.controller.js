// src/controllers/user.controller.js
import { Parser } from "json2csv";
import { sendResponse, handleError } from "../utils/response.js";
import { userService, userCsvFields } from "../services/user.service.js";
import logger from "../utils/logger.js";

/**
 * @desc List users with pagination/search
 * @route GET /user/list
 * @access Authenticated
 */
export const listUser = async (req, res) => {
  try {
    const data = await userService.listUsers({
      currentUserId: req.user.uuid || req.user.id || 0,
      query: req.validated || req.query,
    });

    return sendResponse(res, 200, true, "user.list.success", data);
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "List user error:" });
  }
};

/**
 * @desc Create new user
 * @route POST /user/create
 * @access Authenticated
 */
export const createUser = async (req, res) => {
  try {
    const user = await userService.createUser({
      body: req.validated || req.body,
      file: req.file,
      req,
    });

    return sendResponse(res, 201, true, "user.create.success", { user });
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "Create user error:" });
  }
};

/**
 * @desc Update user by UUID
 * @route PUT /user/update/:uuid
 * @access Authenticated
 */
export const updateUser = async (req, res) => {
  try {
    const user = await userService.updateUser({
      uuid: req.params.uuid,
      body: req.validated || req.body,
      file: req.file,
      req,
    });

    return sendResponse(res, 200, true, "user.update.success", { user });
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "Update user error:" });
  }
};

/**
 * @desc Soft-delete user by UUID
 * @route PATCH /user/delete/:uuid
 * @access Authenticated
 */
export const deleteUser = async (req, res) => {
  try {
    await userService.deleteUser(req.params.uuid, req.user);
    return sendResponse(res, 200, true, "user.delete.success");
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "Delete user error:" });
  }
};

/**
 * @desc Get single user by UUID
 * @route GET /user/get/:uuid
 * @access Authenticated
 */
export const getUser = async (req, res) => {
  try {
    const user = await userService.getUser(req.params.uuid);
    return sendResponse(res, 200, true, "user.getMe.success", { user });
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "Get user error:" });
  }
};

/**
 * @desc Toggle user status by UUID
 * @route PUT /user/status/:uuid
 * @access Authenticated
 */
export const userStatus = async (req, res) => {
  try {
    const user = await userService.updateUserStatus(req.params.uuid, req.validated || req.body, req.user);
    return sendResponse(res, 200, true, "user.status.success", { user });
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "User status error:" });
  }
};

/**
 * @desc Get current authenticated user profile
 * @route GET /user/me
 * @access Authenticated
 */
export const getMe = async (req, res) => {
  try {
    const user = await userService.getMe(req.user.uuid || req.user.id);
    return sendResponse(res, 200, true, "user.getMe.success", { user });
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "Get me error:" });
  }
};

/**
 * @desc Update current authenticated user profile
 * @route PUT /user/me
 * @access Authenticated
 */
export const updateMe = async (req, res) => {
  try {
    const user = await userService.updateMe({
      userId: req.user.uuid || req.user.id,
      body: req.validated || req.body,
      file: req.file,
    });
    return sendResponse(res, 200, true, "user.update.success", { user });
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "Update me error:" });
  }
};

/**
 * @desc Get admin user list
 * @route GET /user/getList
 * @access Authenticated
 */
export const getUserList = async (req, res) => {
  try {
    const users = await userService.getAdminUsers();
    return sendResponse(res, 200, true, "user.list.success", { users });
  } catch (error) {
    return handleError(req, res, error, { logPrefix: "Get user list error:" });
  }
};

// Prefix spreadsheet formula triggers (`=`, `+`, `-`, `@`, tab, CR) to prevent CSV formula injection in Excel/Sheets.
const sanitizeCsvValue = (value) => {
  if (typeof value !== "string") return value;
  return /^\s*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
};

const sanitizeCsvRows = (rows) =>
  rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [key, sanitizeCsvValue(value)])
    )
  );

/**
 * @desc Export users as CSV
 * @route GET /user/export/csv
 * @access Authenticated
 */
export const exportUsersCSV = async (req, res) => {
  try {
    const userData = await userService.getUsersForCsv();
    const parser = new Parser({ fields: userCsvFields });
    const csv = parser.parse(sanitizeCsvRows(userData));

    res.header("Content-Type", "text/csv");
    res.attachment("users_export.csv");
    return res.send(csv);
  } catch (error) {
    if (error.status && error.exposeMessage) {
      return sendResponse(res, error.status, false, error.exposeMessage);
    }

    logger.error({ err: error }, "Export CSV error");
    return sendResponse(res, 500, false, "Failed to export users.");
  }
};
