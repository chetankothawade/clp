import db from "../models/index.js";
import { BaseRepository } from "./base.repository.js";

const { sequelize, Module, Permission, ModulePermission, RoleModule } = db;

class ModuleRepository extends BaseRepository {
  constructor() {
    super(Module);
  }

  transaction(fn) {
    return sequelize.transaction((transaction) => fn(transaction));
  }

  count(where) {
    return Module.count({ where });
  }

  findMany(params = {}) {
    return Module.findAll({
      where: params.where,
      limit: params.limit,
      offset: params.offset,
      order: params.order,
      include: params.include,
    });
  }

  findByUuid(uuid, include) {
    return Module.findOne({
      where: { uuid },
      ...(include ? { include } : {}),
    });
  }

  create(data, transaction = null) {
    return Module.create(data, { transaction });
  }

  async updateById(id, data, transaction = null) {
    const [affectedCount, updatedRows] = await Module.update(data, {
      where: { id },
      returning: true,
      transaction,
    });
    if (!affectedCount) return null;
    return updatedRows?.[0] || null;
  }

  deleteById(id, transaction = null) {
    return Module.destroy({ where: { id }, transaction });
  }

  findPermissions(where, transaction = null) {
    return Permission.findAll({ where, transaction });
  }

  findModulePermissions(params = {}, transaction = null) {
    return ModulePermission.findAll({
      where: params.where,
      include: params.include,
      transaction,
    });
  }

  createModulePermissions(data, transaction = null) {
    return ModulePermission.bulkCreate(data, {
      transaction,
      ignoreDuplicates: true,
    });
  }

  deleteModulePermissions(where, transaction = null) {
    return ModulePermission.destroy({ where, transaction });
  }

  deleteRoleModules(where, transaction = null) {
    return RoleModule.destroy({ where, transaction });
  }

  async createRoleModule(data, transaction = null) {
    const moduleId = Number(data.moduleId ?? data.module_id);
    const role = data.role;

    const [roleModule] = await RoleModule.findOrCreate({
      where: { role, moduleId },
      defaults: { role, moduleId },
      transaction,
    });

    return roleModule;
  }
}

export const moduleRepository = new ModuleRepository();
