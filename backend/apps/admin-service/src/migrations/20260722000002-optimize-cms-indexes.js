'use strict';

export default {
  async up(q) {
    await q.sequelize.query('CREATE EXTENSION IF NOT EXISTS pg_trgm;');
    await q.sequelize.query(
      'CREATE INDEX IF NOT EXISTS "cms_title_trgm_idx" ON "cms" USING GIN ("title" gin_trgm_ops);'
    );
  },

  async down(q) {
    await q.sequelize.query('DROP INDEX IF EXISTS "cms_title_trgm_idx";');
  },
};
