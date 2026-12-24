import { sendResponse, handleError } from "../utils/response.js";
import { userPermissionService } from "../services/userPermission.service.js";

export const toggleUserPermission = async (req, res) => {
  try {
    const body = req.validated || req.body;
    const { user_id, module_permission_id } = body;
    const isChecked = body.isChecked ?? body.checked;
    const data = await userPermissionService.toggle({
      ...body,
      user_id,
      module_permission_id,
      isChecked,
    });

    return sendResponse(res, 200, true, "user_permission.update.success", data);
  } catch (error) {
    return handleError(req, res, error, {
      logPrefix: "Toggle permission error:",
    });
  }
};

export const getUsersModulesPermission = async (req, res) => {
  try {
    const data = await userPermissionService.getUsersModulesPermission(req.params.uuid);

    return sendResponse(res, 200, true, "user_permission.matrix.success", data);
  } catch (error) {
    return handleError(req, res, error, {
      logPrefix: "Get permission matrix error:",
    });
  }
};

export const userModuleAccess = async (req, res) => {
  try {
    const data = await userPermissionService.getUserModuleAccess(req.params.uuid);

    return sendResponse(res, 200, true, "user_permission.module_access.success", data);
  } catch (error) {
    return handleError(req, res, error, {
      logPrefix: "User module access error:",
    });
  }
};

export const sidebarMenu = async (req, res) => {
  try {
    const userId = req.user?.uuid || req.user?.id;
    if (!userId) {
      return sendResponse(res, 401, false, "auth.unauthorized");
    }

    const menu = await userPermissionService.buildSidebarMenu(userId);

    return sendResponse(res, 200, true, "user_permission.sidebar.success", menu);
  } catch (error) {
    return handleError(req, res, error, {
      logPrefix: "Sidebar error:",
    });
  }
};
