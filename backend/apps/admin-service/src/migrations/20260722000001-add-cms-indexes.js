'use strict';

export default {
  async up(q) {
    await q.addIndex('cms', ['status', 'created_at'], { name: 'cms_status_created_at_idx' });
  },

  async down(q) {
    await q.removeIndex('cms', 'cms_status_created_at_idx');
  },
};
