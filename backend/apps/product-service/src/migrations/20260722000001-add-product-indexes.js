'use strict';

export default {
  async up(q) {
    await q.addIndex('categories', ['parent_id', 'status'], { name: 'categories_parent_status_idx' });
    await q.addIndex('products', ['category_id', 'status'], { name: 'products_category_status_idx' });
    await q.addIndex('products', ['status'], { name: 'products_status_idx' });
  },

  async down(q) {
    await q.removeIndex('products', 'products_status_idx');
    await q.removeIndex('products', 'products_category_status_idx');
    await q.removeIndex('categories', 'categories_parent_status_idx');
  },
};
