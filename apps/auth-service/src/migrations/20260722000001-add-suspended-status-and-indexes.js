'use strict';

export default {
  async up(q) {
    await q.sequelize.query(`ALTER TYPE "enum_users_status" ADD VALUE IF NOT EXISTS 'suspended';`);
    await q.addIndex('users', ['status'], { name: 'users_status_idx' });
    await q.addIndex('modules', ['parent_id', 'status'], { name: 'modules_parent_status_idx' });
    await q.addIndex('module_permissions', ['module_id', 'permission_id'], { unique: true, name: 'module_permissions_unique_idx' });
    await q.addIndex('role_modules', ['role', 'module_id'], { unique: true, name: 'role_modules_role_module_unique_idx' });
    await q.addIndex('user_permissions', ['user_id'], { name: 'user_permissions_user_id_idx' });
  },

  async down(q) {
    await q.removeIndex('user_permissions', 'user_permissions_user_id_idx');
    await q.removeIndex('role_modules', 'role_modules_role_module_unique_idx');
    await q.removeIndex('module_permissions', 'module_permissions_unique_idx');
    await q.removeIndex('modules', 'modules_parent_status_idx');
    await q.removeIndex('users', 'users_status_idx');
  },
};
