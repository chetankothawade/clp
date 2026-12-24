import { roleModuleRepository } from "../repositories/roleModule.repository.js";
import { moduleRepository } from "../repositories/module.repository.js";
import { BaseService } from "./base.service.js";

export const roleModuleService = {
  async matrix() {
    const roles = await roleModuleRepository.getRoles();

    const [modules, roleModules] = await Promise.all([
      moduleRepository.findMany({
        where: { status: "active" },
        order: [["seqNo", "ASC"], ["id", "ASC"]],
      }),
      roleModuleRepository.findAll(),
    ]);
    const roleModuleMap = {};

    roleModules.forEach((rm) => {
      if (!roleModuleMap[rm.moduleId]) {
        roleModuleMap[rm.moduleId] = [];
      }
      roleModuleMap[rm.moduleId].push(rm.role);
    });

    const matrix = modules.map((module) => {
      const permissions = {};

      roles.forEach((role) => {
        permissions[role] = roleModuleMap[module.id]?.includes(role) || false;
      });

      return {
        id: module.id,
        name: module.name,
        permissions,
      };
    });

    return {
      roles,
      modules: matrix,
    };
  },

  async toggle(payload, currentUser) {
    const enabled = payload.enabled ?? payload.checked;
    const { role } = payload;
    const moduleId = Number(payload.moduleId ?? payload.module_id);
    const normalizedRole = String(role || "").trim().toLowerCase();
    const callerRole = String(currentUser?.role || "").trim().toLowerCase();

    if (normalizedRole === "super_admin" && callerRole !== "super_admin") {
      BaseService.throwError(403, "error.not_allowed");
    }

    if (Boolean(enabled)) {
      await roleModuleRepository.upsert({
        role: normalizedRole,
        moduleId,
      });

      return;
    }

    await roleModuleRepository.delete({
      role: normalizedRole,
      moduleId,
    });
  },
};
