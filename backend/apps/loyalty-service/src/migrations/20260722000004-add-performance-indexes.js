'use strict';

export default {
  async up(q) {
    await q.addIndex('purchases', ['user_uuid', 'purchase_date'], { name: 'purchases_user_date_idx' });
    await q.addIndex('redemptions', ['user_uuid', 'redeemed_at'], { name: 'redemptions_user_date_idx' });
    await q.addIndex('rewards', ['status', 'stock', 'expiry_date'], { name: 'rewards_active_stock_expiry_idx' });
  },

  async down(q) {
    await q.removeIndex('rewards', 'rewards_active_stock_expiry_idx');
    await q.removeIndex('redemptions', 'redemptions_user_date_idx');
    await q.removeIndex('purchases', 'purchases_user_date_idx');
  },
};
