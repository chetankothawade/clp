'use strict';

export default {
  async up(q) {
    await q.addIndex('users', ['reset_password_token'], { name: 'users_reset_password_token_idx' });
    await q.addIndex('users', ['role', 'status'], { name: 'users_role_status_idx' });
    await q.addIndex('users', ['created_at'], { name: 'users_created_at_idx' });
    await q.addIndex('user_permissions', ['user_id', 'module_permission_id'], {
      unique: true,
      name: 'user_permissions_user_module_perm_unique_idx',
    });
  },

  async down(q) {
    await q.removeIndex('user_permissions', 'user_permissions_user_module_perm_unique_idx');
    await q.removeIndex('users', 'users_created_at_idx');
    await q.removeIndex('users', 'users_role_status_idx');
    await q.removeIndex('users', 'users_reset_password_token_idx');
  },
};
