import http from "../utils/http";
import { encodePathSegment } from "../utils/helpers";

const permissionService = {
  getModuleAccess: (userUuid, config = {}) =>
    http.get(`user-permissions/module-access/${encodePathSegment(userUuid)}`, config),

  getUserPermissionMatrix: (userUuid, config = {}) =>
    http.get(`user-permissions/getAll/${encodePathSegment(userUuid)}`, config),

  toggleUserPermission: ({ userId, modulePermissionId, isChecked }) =>
    http.post("user-permissions/toggle", {
      user_id: userId,
      module_permission_id: modulePermissionId,
      isChecked,
    }),

  getRoleModuleMatrix: (config = {}) => http.get("role-modules/matrix", config),

  toggleRoleModule: ({ role, moduleId, enabled }) =>
    http.post("role-modules/toggle", {
      role,
      module_id: moduleId,
      enabled,
    }),
};

export default permissionService;
