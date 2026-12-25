'use strict';

export default {
  async up(q) {
    await q.sequelize.query('CREATE EXTENSION IF NOT EXISTS pg_trgm;');
    await q.sequelize.query('DROP INDEX IF EXISTS "purchases_item_type_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "rewards_status_expiry_idx";');

    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "purchases_user_status_points_incl_idx" ON "purchases" ("user_uuid", "status") INCLUDE ("points_earned", "total_amount", "item_type");'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "redemptions_user_status_points_incl_idx" ON "redemptions" ("user_uuid", "status") INCLUDE ("points_used");'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "rewards_status_created_at_idx" ON "rewards" ("status", "created_at" DESC);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "rewards_name_trgm_idx" ON "rewards" USING GIN ("name" gin_trgm_ops);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "rewards_type_trgm_idx" ON "rewards" USING GIN ("reward_type" gin_trgm_ops);'
    );
  },

  async down(q) {
    await q.sequelize.query('DROP INDEX IF EXISTS "rewards_type_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "rewards_name_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "rewards_status_created_at_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "redemptions_user_status_points_incl_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "purchases_user_status_points_incl_idx";');
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "rewards_status_expiry_idx" ON "rewards" ("status", "expiry_date");'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "purchases_item_type_idx" ON "purchases" ("item_type");'
    );
  },
};
