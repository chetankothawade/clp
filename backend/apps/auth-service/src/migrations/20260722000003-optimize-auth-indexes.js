'use strict';

export default {
  async up(q) {
    await q.sequelize.query('CREATE EXTENSION IF NOT EXISTS pg_trgm;');
    await q.sequelize.query('DROP INDEX IF EXISTS "user_permissions_user_id_idx";');

    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "user_permissions_module_permission_id_idx" ON "user_permissions" ("module_permission_id");'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "role_modules_module_id_idx" ON "role_modules" ("module_id");'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "modules_status_seq_id_idx" ON "modules" ("status", "seq_no", "id");'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "users_active_created_at_idx" ON "users" ("created_at" DESC) WHERE status <> \'suspended\';'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "users_name_trgm_idx" ON "users" USING GIN ("name" gin_trgm_ops);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "users_email_trgm_idx" ON "users" USING GIN ("email" gin_trgm_ops);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "users_phone_trgm_idx" ON "users" USING GIN ("phone" gin_trgm_ops);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "modules_name_trgm_idx" ON "modules" USING GIN ("name" gin_trgm_ops);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "modules_url_trgm_idx" ON "modules" USING GIN ("url" gin_trgm_ops);'
    );
  },

  async down(q) {
    await q.sequelize.query('DROP INDEX IF EXISTS "modules_url_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "modules_name_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "users_phone_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "users_email_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "users_name_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "users_active_created_at_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "modules_status_seq_id_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "role_modules_module_id_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "user_permissions_module_permission_id_idx";');
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "user_permissions_user_id_idx" ON "user_permissions" ("user_id");'
    );
  },
};
