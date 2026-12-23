import { Op, col, fn } from 'sequelize';
import db from '../models/index.js';
const { Purchase, Redemption, Reward } = db;

const completedPurchaseWhere = (userUuid) => ({ userUuid, status: 'completed' });
const completedRedemptionWhere = (userUuid) => ({ userUuid, status: 'completed' });
const availableRewardWhere = () => ({
  status: 'active',
  stock: { [Op.gt]: 0 },
  [Op.or]: [{ expiryDate: null }, { expiryDate: { [Op.gte]: new Date() } }],
});
const toNumber = (value) => Number(value) || 0;

/**
 * Builds the compact loyalty overview, including static reward classification by item type
 * and redemption summary by reward type, for one authenticated customer.
 */
export const dashboardService = {
  async getDashboard(userUuid) {
    const purchaseWhere = completedPurchaseWhere(userUuid);
    const redemptionWhere = completedRedemptionWhere(userUuid);

    const [
      purchaseAggregate,
      redemptionAggregate,
      pointsByItemTypeRows,
      redemptionsByTypeRows,
      recentPurchases,
      recentRedemptions,
      availableRewards,
    ] = await Promise.all([
      Purchase.findOne({
        where: purchaseWhere,
        attributes: [
          [fn('COUNT', col('id')), 'totalPurchases'],
          [fn('COALESCE', fn('SUM', col('total_amount')), 0), 'totalAmountSpent'],
          [fn('COALESCE', fn('SUM', col('points_earned')), 0), 'totalPointsEarned'],
        ],
        raw: true,
      }),
      Redemption.findOne({
        where: redemptionWhere,
        attributes: [
          [fn('COUNT', col('id')), 'totalRewardsRedeemed'],
          [fn('COALESCE', fn('SUM', col('points_used')), 0), 'totalPointsRedeemed'],
        ],
        raw: true,
      }),
      Purchase.findAll({
        where: purchaseWhere,
        attributes: [
          [fn('COALESCE', col('item_type'), 'General'), 'itemType'],
          [fn('COUNT', col('id')), 'purchaseCount'],
          [fn('COALESCE', fn('SUM', col('total_amount')), 0), 'totalAmountSpent'],
          [fn('COALESCE', fn('SUM', col('points_earned')), 0), 'totalPointsEarned'],
        ],
        group: [fn('COALESCE', col('item_type'), 'General')],
        raw: true,
      }),
      Redemption.findAll({
        where: redemptionWhere,
        include: [{ model: Reward, as: 'reward', attributes: [] }],
        attributes: [
          [col('reward.reward_type'), 'rewardType'],
          [fn('COUNT', col('Redemption.id')), 'redemptionCount'],
          [fn('COALESCE', fn('SUM', col('points_used')), 0), 'totalPointsUsed'],
        ],
        group: [col('reward.reward_type')],
        raw: true,
      }),
      Purchase.findAll({
        where: purchaseWhere,
        order: [['purchaseDate', 'DESC']],
        limit: 5,
      }),
      Redemption.findAll({
        where: redemptionWhere,
        include: [{ model: Reward, as: 'reward', attributes: ['name', 'rewardType'] }],
        order: [['redeemedAt', 'DESC']],
        limit: 5,
      }),
      Reward.count({ where: availableRewardWhere() }),
    ]);

    const totalPurchases = toNumber(purchaseAggregate?.totalPurchases);
    const totalAmountSpent = toNumber(purchaseAggregate?.totalAmountSpent);
    const earnedPoints = toNumber(purchaseAggregate?.totalPointsEarned);
    const totalRewardsRedeemed = toNumber(redemptionAggregate?.totalRewardsRedeemed);
    const redeemedPoints = toNumber(redemptionAggregate?.totalPointsRedeemed);

    return {
      user: { uuid: userUuid },
      summary: {
        totalPurchases,
        totalAmountSpent,
        totalPointsEarned: earnedPoints,
        totalRewardsRedeemed,
        totalPointsRedeemed: redeemedPoints,
        availablePoints: earnedPoints - redeemedPoints,
      },
      pointsByItemType: (pointsByItemTypeRows || []).map((row) => ({
        itemType: row.itemType || 'General',
        purchaseCount: toNumber(row.purchaseCount),
        totalAmountSpent: toNumber(row.totalAmountSpent),
        totalPointsEarned: toNumber(row.totalPointsEarned),
      })),
      redemptionsByType: (redemptionsByTypeRows || []).map((row) => ({
        rewardType: row.rewardType || 'other',
        redemptionCount: toNumber(row.redemptionCount),
        totalPointsUsed: toNumber(row.totalPointsUsed),
      })),
      recentPurchases: recentPurchases.map((purchase) => ({
        purchaseUuid: purchase.uuid,
        productName: purchase.productName,
        itemType: purchase.itemType || 'General',
        quantity: purchase.quantity,
        amount: toNumber(purchase.totalAmount),
        pointsEarned: purchase.pointsEarned,
        purchaseDate: purchase.purchaseDate,
      })),
      recentRedemptions: recentRedemptions.map((redemption) => ({
        redemptionUuid: redemption.uuid,
        rewardName: redemption.reward?.name || null,
        rewardType: redemption.reward?.rewardType || null,
        pointsUsed: redemption.pointsUsed,
        redeemedAt: redemption.redeemedAt,
      })),
      availableRewards,
    };
  },
};
