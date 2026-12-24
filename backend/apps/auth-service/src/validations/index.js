import accessRules from "./access.rules.js";
import authRules from "./auth.rules.js";
import moduleRules from "./module.rules.js";
import roleModuleRules from "./roleModule.rules.js";
import userRules from "./user.rules.js";
import userPermissionRules from "./userPermission.rules.js";

export const validationRegistry = {
  access: accessRules,
  auth: authRules,
  module: moduleRules,
  roleModule: roleModuleRules,
  user: userRules,
  userPermission: userPermissionRules,
};
