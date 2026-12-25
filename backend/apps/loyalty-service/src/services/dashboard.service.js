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
      pointsByItemTypeRows,
      redemptionsByTypeRows,
      recentPurchases,
      recentRedemptions,
      availableRewards,
    ] = await Promise.all([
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
        attributes: ['uuid', 'productName', 'itemType', 'quantity', 'totalAmount', 'pointsEarned', 'purchaseDate'],
        order: [['purchaseDate', 'DESC']],
        limit: 5,
        raw: true,
      }),
      Redemption.findAll({
        where: redemptionWhere,
        attributes: ['uuid', 'pointsUsed', 'redeemedAt'],
        include: [{ model: Reward, as: 'reward', attributes: ['name', 'rewardType'] }],
        order: [['redeemedAt', 'DESC']],
        limit: 5,
      }),
      Reward.count({ where: availableRewardWhere() }),
    ]);

    const pointsByItemType = (pointsByItemTypeRows || []).map((row) => ({
      itemType: row.itemType || 'General',
      purchaseCount: toNumber(row.purchaseCount),
      totalAmountSpent: toNumber(row.totalAmountSpent),
      totalPointsEarned: toNumber(row.totalPointsEarned),
    }));

    const redemptionsByType = (redemptionsByTypeRows || []).map((row) => ({
      rewardType: row.rewardType || 'other',
      redemptionCount: toNumber(row.redemptionCount),
      totalPointsUsed: toNumber(row.totalPointsUsed),
    }));

    const { totalPurchases, totalAmountSpent, earnedPoints } = pointsByItemType.reduce(
      (acc, row) => ({
        totalPurchases: acc.totalPurchases + row.purchaseCount,
        totalAmountSpent: acc.totalAmountSpent + row.totalAmountSpent,
        earnedPoints: acc.earnedPoints + row.totalPointsEarned,
      }),
      { totalPurchases: 0, totalAmountSpent: 0, earnedPoints: 0 }
    );

    const { totalRewardsRedeemed, redeemedPoints } = redemptionsByType.reduce(
      (acc, row) => ({
        totalRewardsRedeemed: acc.totalRewardsRedeemed + row.redemptionCount,
        redeemedPoints: acc.redeemedPoints + row.totalPointsUsed,
      }),
      { totalRewardsRedeemed: 0, redeemedPoints: 0 }
    );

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
      pointsByItemType,
      redemptionsByType,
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
