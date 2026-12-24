import { jest } from "@jest/globals";

const transaction = jest.fn(async (callback) => callback({ LOCK: { UPDATE: "UPDATE" } }));
const Purchase = {
  create: jest.fn(),
  findOne: jest.fn(),
  findAll: jest.fn(),
  findAndCountAll: jest.fn(),
};
const IdempotencyKey = {
  findOne: jest.fn(),
  create: jest.fn(),
};
const Redemption = {
  create: jest.fn(),
  findOne: jest.fn(),
  findAll: jest.fn(),
  sum: jest.fn(),
};
const Reward = {
  findOne: jest.fn(),
  count: jest.fn(),
};
const sequelize = {
  transaction,
  query: jest.fn(),
};

jest.unstable_mockModule("../../../src/models/index.js", () => ({
  default: {
    Purchase,
    IdempotencyKey,
    Redemption,
    Reward,
    sequelize,
  },
}));

jest.unstable_mockModule("../../../src/utils/logger.js", () => ({
  default: { info: jest.fn(), error: jest.fn() },
  logger: { info: jest.fn(), error: jest.fn() },
}));

const { purchaseService } = await import("../../../src/services/purchase.service.js");
const { redemptionService } = await import("../../../src/services/redemption.service.js");
const { dashboardService } = await import("../../../src/services/dashboard.service.js");

describe("loyalty services unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("purchaseService rejects reused Idempotency-Key with different payload", async () => {
    IdempotencyKey.findOne.mockResolvedValue({ purchaseUuid: "purchase-1" });
    Purchase.findOne.mockResolvedValue({
      uuid: "purchase-1",
      productUuid: "prod-1",
      quantity: 1,
    });

    await expect(
      purchaseService.createPurchase(
        "user-1",
        { product_uuid: "prod-2", quantity: 1 },
        "req-1",
        "key-1"
      )
    ).rejects.toMatchObject({
      status: 409,
      exposeMessage: "purchase.idempotency_conflict",
    });
  });

  it("redemptionService rejects redemption when available points are insufficient", async () => {
    Reward.findOne.mockResolvedValue({ id: 10, pointsRequired: 500, stock: 5 });
    Purchase.sum = jest.fn().mockResolvedValue(200);
    Redemption.sum = jest.fn().mockResolvedValue(50);

    await expect(
      redemptionService.createRedemption("user-1", { reward_uuid: "reward-1" })
    ).rejects.toMatchObject({
      status: 422,
      exposeMessage: "redemption.insufficient_points",
    });
  });

  it("dashboardService returns static reward summary by item type and redemption type", async () => {
    Purchase.findOne.mockResolvedValue({
      totalPurchases: "2",
      totalAmountSpent: "150.00",
      totalPointsEarned: "30",
    });
    Redemption.findOne.mockResolvedValue({
      totalRewardsRedeemed: "1",
      totalPointsRedeemed: "10",
    });
    Purchase.findAll
      .mockResolvedValueOnce([
        { itemType: "Beverages", purchaseCount: "2", totalAmountSpent: "150.00", totalPointsEarned: "30" },
      ])
      .mockResolvedValueOnce([
        {
          uuid: "p-1",
          productName: "Coffee",
          itemType: "Beverages",
          quantity: 2,
          totalAmount: "150.00",
          pointsEarned: 30,
          purchaseDate: "2026-12-20T00:00:00.000Z",
        },
      ]);
    Redemption.findAll
      .mockResolvedValueOnce([
        { rewardType: "voucher", redemptionCount: "1", totalPointsUsed: "10" },
      ])
      .mockResolvedValueOnce([
        {
          uuid: "r-1",
          pointsUsed: 10,
          redeemedAt: "2026-12-21T00:00:00.000Z",
          reward: { name: "Coffee Voucher", rewardType: "voucher" },
        },
      ]);
    Reward.count.mockResolvedValue(3);

    const dashboard = await dashboardService.getDashboard("user-1");

    expect(dashboard.summary).toEqual({
      totalPurchases: 2,
      totalAmountSpent: 150,
      totalPointsEarned: 30,
      totalRewardsRedeemed: 1,
      totalPointsRedeemed: 10,
      availablePoints: 20,
    });
    expect(dashboard.pointsByItemType).toEqual([
      { itemType: "Beverages", purchaseCount: 2, totalAmountSpent: 150, totalPointsEarned: 30 },
    ]);
    expect(dashboard.redemptionsByType).toEqual([
      { rewardType: "voucher", redemptionCount: 1, totalPointsUsed: 10 },
    ]);
  });
});
