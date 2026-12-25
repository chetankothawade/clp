'use strict';

export default {
  async up(q) {
    await q.sequelize.query('CREATE EXTENSION IF NOT EXISTS pg_trgm;');
    await q.sequelize.query('DROP INDEX IF EXISTS "products_status_idx";');

    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "products_status_created_at_idx" ON "products" ("status", "created_at" DESC);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "categories_parent_created_at_idx" ON "categories" ("parent_id", "created_at" DESC);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "products_name_trgm_idx" ON "products" USING GIN ("name" gin_trgm_ops);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "products_sku_trgm_idx" ON "products" USING GIN ("sku" gin_trgm_ops);'
    );
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "categories_name_trgm_idx" ON "categories" USING GIN ("name" gin_trgm_ops);'
    );
  },

  async down(q) {
    await q.sequelize.query('DROP INDEX IF EXISTS "categories_name_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "products_sku_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "products_name_trgm_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "categories_parent_created_at_idx";');
    await q.sequelize.query('DROP INDEX IF EXISTS "products_status_created_at_idx";');
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "products_status_idx" ON "products" ("status");'
    );
  },
};
