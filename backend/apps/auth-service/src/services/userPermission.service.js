import { BaseService } from "./base.service.js";
import { userPermissionRepository } from "../repositories/userPermission.repository.js";

export const userPermissionService = {
  toModuleIdList(roleModules = []) {
    return roleModules
      .map((row) => Number(row.moduleId ?? row.module_id))
      .filter((id) => Number.isInteger(id) && id > 0);
  },

  /**
   * Resolves a user identifier accepting either primary numeric ID or public UUID.
   */
  async resolveUser(userIdentifier, attributes = { id: true, role: true }) {
    const raw = String(userIdentifier ?? "").trim();

    if (!raw) BaseService.throwError(404, "error.not_found");

    const numericId = Number(raw);
    const where = Number.isInteger(numericId) && numericId > 0
      ? { id: numericId }
      : { uuid: raw };

    const user = await userPermissionRepository.findUser(where, attributes);

    if (!user) BaseService.throwError(404, "error.not_found");
    return user;
  },

  async resolveModulePermissionId(payload) {
    const directId = Number(payload.modulePermissionId ?? payload.module_permission_id);
    if (Number.isInteger(directId) && directId > 0) {
      const modulePermission = await userPermissionRepository.findModulePermissionById(directId);
      if (!modulePermission) {
        BaseService.throwError(400, "validation.invalid_module_permission");
      }
      return modulePermission.id;
    }

    const moduleId = Number(payload.moduleId ?? payload.module_id);
    const permissionId = Number(payload.permissionId ?? payload.permission_id);
    if (Number.isInteger(moduleId) && moduleId > 0 && Number.isInteger(permissionId) && permissionId > 0) {
      const modulePermission = await userPermissionRepository.findModulePermissionByModuleAndPermission(
        moduleId,
        permissionId
      );
      if (!modulePermission) {
        BaseService.throwError(400, "validation.invalid_module_permission");
      }
      return modulePermission.id;
    }

    BaseService.throwError(400, "validation.invalid_module_permission");
  },

  async toggle(userIdOrPayload, modulePermissionIdArg, isCheckedArg) {
    const payload = typeof userIdOrPayload === "object" && userIdOrPayload !== null
      ? userIdOrPayload
      : {
        user_id: userIdOrPayload,
        module_permission_id: modulePermissionIdArg,
        isChecked: isCheckedArg,
      };

    const checkedRaw = payload.isChecked ?? payload.checked;
    if (checkedRaw === undefined || checkedRaw === null) {
      BaseService.throwError(400, "validation.missing_fields");
    }

    const isChecked = checkedRaw === true || checkedRaw === "true" || checkedRaw === 1 || checkedRaw === "1";
    const user = await this.resolveUser(payload.userId ?? payload.user_id, { id: true });
    const modulePermissionId = await this.resolveModulePermissionId(payload);

    if (isChecked) {
      return userPermissionRepository.upsertUserPermission(user.id, modulePermissionId);
    }

    return userPermissionRepository.deleteUserPermission(user.id, modulePermissionId);
  },

  async getUsersModulesPermission(uuid) {
    const user = await this.resolveUser(uuid, { id: true });
    return this.getModulePermissionMatrix(user.id, "N");
  },

  /**
   * Builds the role-scoped module/permission grid and the user's granted `modulePermissionId` list.
   * Accepts a pre-loaded user record and role-module set to avoid duplicate queries during sidebar generation.
   */
  async getModulePermissionMatrix(userOrId, isPermission = "N", preloadedRoleModules = null) {
    const user = typeof userOrId === "object" && userOrId !== null
      ? userOrId
      : await this.resolveUser(userOrId, { id: true, role: true });
    const roleModules = preloadedRoleModules ?? await userPermissionRepository.findRoleModules(user.role);
    const roleModuleIds = this.toModuleIdList(roleModules);

    const [modules, permissions, modulePermissions, userPermissions] = await Promise.all([
      userPermissionRepository.findModules({
        where: {
          id: roleModuleIds,
          status: "active",
          ...(isPermission === "Y" ? { isPermission: "Y" } : {}),
        },
        order: [
          ["seqNo", "ASC"],
          ["id", "ASC"],
        ],
        raw: true,
      }),
      userPermissionRepository.findPermissions({
        where: { status: "active" },
        order: [["id", "ASC"]],
        raw: true,
      }),
      userPermissionRepository.findModulePermissions({
        where: { moduleId: roleModuleIds },
        raw: true,
      }),
      userPermissionRepository.findUserPermissions({
        where: { userId: user.id },
        attributes: ["modulePermissionId"],
        raw: true,
      }),
    ]);

    const modulePermissionMap = new Map(
      modulePermissions.map((mp) => [`${mp.moduleId}:${mp.permissionId}`, mp.id])
    );
    const userPermissionIds = userPermissions.map((p) => p.modulePermissionId);

    const modulesResult = modules.map((m) => {
      const perms = permissions.map((p) => ({
        id: p.id,
        action: p.action,
        modulePermissionId: modulePermissionMap.get(`${m.id}:${p.id}`) ?? null,
      }));

      return {
        id: m.id,
        name: m.name,
        url: m.url,
        icon: m.icon,
        seq_no: m.seqNo,
        seqNo: m.seqNo,
        is_sub_module: m.isSubModule,
        isSubModule: m.isSubModule,
        parent_id: m.parentId,
        parentId: m.parentId,
        is_permission: m.isPermission,
        isPermission: m.isPermission,
        permissions: perms,
      };
    });

    return {
      modules: modulesResult,
      userPermissions: [...new Set(userPermissionIds)],
    };
  },

  /**
   * Returns `{ roleModules, permissions }` keyed by module name for frontend route and button guards.
   */
  async getUserModuleAccess(userId) {
    const user = await this.resolveUser(userId, { id: true, role: true });
    const roleModules = await userPermissionRepository.findRoleModules(user.role);
    const roleModuleIds = this.toModuleIdList(roleModules);

    const [modules, userPermissions] = await Promise.all([
      userPermissionRepository.findModules({
        where: { id: roleModuleIds },
        attributes: ["id", "name"],
        raw: true,
      }),
      userPermissionRepository.findUserPermissions({
        where: { userId: user.id },
        attributes: ["id", "modulePermissionId"],
        include: [
          {
            association: "modulePermission",
            attributes: ["id", "moduleId"],
            include: [{ association: "permission", attributes: ["action"] }],
          },
        ],
      }),
    ]);

    const userAccess = {};

    for (const up of userPermissions) {
      const mp = up.modulePermission;
      if (!mp) continue;

      if (!userAccess[mp.moduleId]) {
        userAccess[mp.moduleId] = [];
      }

      userAccess[mp.moduleId].push(mp.permission.action);
    }

    const permissionMap = {};
    const roleModulesNames = [];

    for (const module of modules) {
      const moduleKey = module.name;
      roleModulesNames.push(moduleKey);

      if (userAccess[module.id]) {
        permissionMap[moduleKey] = [...new Set(userAccess[module.id])];
      } else {
        permissionMap[moduleKey] = [];
      }
    }

    return {
      roleModules: [...new Set(roleModulesNames)],
      permissions: permissionMap,
    };
  },

  /**
   * Constructs the hierarchical admin sidebar tree filtered by role modules and user permissions.
   */
  async buildSidebarMenu(userId) {
    const user = await this.resolveUser(userId, { id: true, role: true });
    const roleModules = await userPermissionRepository.findRoleModules(user.role);
    const matrix = await this.getModulePermissionMatrix(user, "N", roleModules);
    const isSuperAdmin = String(user.role || "").toLowerCase() === "super_admin";

    return this.applyUserPermissionRules(matrix.modules, matrix.userPermissions, isSuperAdmin);
  },

  applyUserPermissionRules(modules, userPermissions, isSuperAdmin = false) {
    const userPermissionSet = new Set(userPermissions);
    const moduleMap = {};

    for (const m of modules) {
      const permissions = m.permissions || [];
      const configuredPermissionIds = [];
      let readOrViewMPId = null;

      for (const perm of permissions) {
        if (perm.modulePermissionId) {
          configuredPermissionIds.push(perm.modulePermissionId);
        }

        if (perm.action === "view" || perm.action === "read") {
          if (!readOrViewMPId || userPermissionSet.has(perm.modulePermissionId)) {
            readOrViewMPId = perm.modulePermissionId;
          }
        }
      }

      const hasConfigured = configuredPermissionIds.length > 0;
      const userHasReadOrView = Boolean(readOrViewMPId && userPermissionSet.has(readOrViewMPId));
      const userHasAny = configuredPermissionIds.some((id) => userPermissionSet.has(id));

      // Keep menu item visible for super_admin, un-permissioned modules, read/view grants, or action-only modules lacking explicit view rows.
      if (isSuperAdmin || !hasConfigured || userHasReadOrView || (!readOrViewMPId && userHasAny)) {
        moduleMap[m.id] = {
          id: m.id,
          name: m.name,
          url: m.url,
          icon: m.icon,
          parent_id: m.parent_id,
          parentId: m.parentId,
          children: [],
        };
      }
    }

    const tree = {};

    for (const m of Object.values(moduleMap)) {
      const parentId = m.parent_id ?? m.parentId;
      if (!parentId) {
        tree[m.id] = m;
      } else if (moduleMap[parentId]) {
        moduleMap[parentId].children.push(m);
      }
    }

    return Object.values(tree);
  },
};
