import { Op } from 'sequelize';
import db from '../models/index.js';
import { BaseService } from './base.service.js';
import { buildPaginationMeta, getPaginationParams } from './pagination.service.js';

const { Purchase, Redemption, Reward, sequelize } = db;

const ALLOWED_REDEMPTION_SORT_FIELDS = ['id', 'uuid', 'pointsUsed', 'redeemedAt', 'status', 'createdAt'];

const rewardInclude = [{
  model: Reward,
  as: 'reward',
  attributes: ['id', 'uuid', 'name', 'description', 'rewardType', 'pointsRequired', 'expiryDate'],
}];

const availableRewardWhere = (uuid) => ({
  uuid,
  status: 'active',
  stock: { [Op.gt]: 0 },
  [Op.or]: [{ expiryDate: null }, { expiryDate: { [Op.gte]: new Date() } }],
});

const getAvailablePoints = async (userUuid, transaction) => {
  const [earnedRaw, usedRaw] = await Promise.all([
    Purchase.sum('pointsEarned', { where: { userUuid, status: 'completed' }, transaction }),
    Redemption.sum('pointsUsed', { where: { userUuid, status: 'completed' }, transaction }),
  ]);
  return (Number(earnedRaw) || 0) - (Number(usedRaw) || 0);
};

export const redemptionService = {
  /**
   * Redeems a reward atomically while guarding against double-spend point races and overselling stock.
   *
   * @param {string} userUuid
   * @param {{ reward_uuid: string }} payload
   * @returns {Promise<import('sequelize').Model>}
   */
  async createRedemption(userUuid, payload) {
    return sequelize.transaction(async (transaction) => {
      // Serialize concurrent redemptions for the same customer via transaction-scoped PostgreSQL advisory lock.
      await sequelize.query('SELECT pg_advisory_xact_lock(hashtextextended(:userUuid, 0))', {
        replacements: { userUuid },
        transaction,
      });

      // Compute user point balance under the per-user advisory lock before acquiring a row lock on Reward.
      const availablePoints = await getAvailablePoints(userUuid, transaction);

      // Lock the reward row so concurrent stock decrements cannot oversell remaining inventory.
      const reward = await Reward.findOne({
        where: availableRewardWhere(payload.reward_uuid),
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!reward) BaseService.throwError(404, 'redemption.reward_not_available');

      if (availablePoints < reward.pointsRequired) BaseService.throwError(422, 'redemption.insufficient_points');

      const redemption = await Redemption.create({
        userUuid,
        rewardId: reward.id,
        pointsUsed: reward.pointsRequired,
        redeemedAt: new Date(),
        status: 'completed',
      }, { transaction });

      reward.stock -= 1;
      await reward.save({ transaction });
      return redemption;
    });
  },

  async listRedemptions(userUuid, query) {
    const { page, limit, offset, sortedField, sortedBy } = getPaginationParams(query, {
      sortedField: 'redeemedAt',
      allowedSortFields: ALLOWED_REDEMPTION_SORT_FIELDS,
    });
    const { count, rows } = await Redemption.findAndCountAll({
      where: { userUuid },
      attributes: ['id', 'uuid', 'userUuid', 'rewardId', 'pointsUsed', 'redeemedAt', 'status', 'createdAt'],
      include: rewardInclude,
      limit,
      offset,
      order: [[sortedField, sortedBy]],
      distinct: true,
    });
    return { redemptions: rows, pagination: buildPaginationMeta(count, page, limit) };
  },

  async getRedemption(userUuid, uuid) {
    const redemption = await Redemption.findOne({ where: { uuid, userUuid }, include: rewardInclude });
    if (!redemption) BaseService.throwError(404, 'error.not_found');
    return redemption;
  },
};
