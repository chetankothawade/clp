'use strict';

export default {
  async up(q, S) {
    await q.addColumn('purchases', 'item_type', {
      type: S.STRING(100),
      allowNull: true,
      defaultValue: 'General',
    });
    await q.addIndex('purchases', ['user_uuid', 'status', 'purchase_date'], { name: 'purchases_user_status_date_idx' });
    await q.addIndex('purchases', ['product_uuid'], { name: 'purchases_product_uuid_idx' });
    await q.addIndex('purchases', ['item_type'], { name: 'purchases_item_type_idx' });
    await q.addIndex('redemptions', ['user_uuid', 'status', 'redeemed_at'], { name: 'redemptions_user_status_date_idx' });
    await q.addIndex('redemptions', ['reward_id'], { name: 'redemptions_reward_id_idx' });
    await q.addIndex('rewards', ['status', 'expiry_date'], { name: 'rewards_status_expiry_idx' });
  },

  async down(q) {
    await q.removeIndex('rewards', 'rewards_status_expiry_idx');
    await q.removeIndex('redemptions', 'redemptions_reward_id_idx');
    await q.removeIndex('redemptions', 'redemptions_user_status_date_idx');
    await q.removeIndex('purchases', 'purchases_item_type_idx');
    await q.removeIndex('purchases', 'purchases_product_uuid_idx');
    await q.removeIndex('purchases', 'purchases_user_status_date_idx');
    await q.removeColumn('purchases', 'item_type');
  },
};
