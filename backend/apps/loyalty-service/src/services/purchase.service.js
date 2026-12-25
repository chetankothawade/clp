import db from '../models/index.js';
import { BaseService } from './base.service.js';
import { buildPaginationMeta, getPaginationParams } from './pagination.service.js';
import logger from '../utils/logger.js';

const { Purchase, IdempotencyKey, sequelize } = db;

const formatCurrencyFromCents = (cents) => (cents / 100).toFixed(2);
const ALLOWED_PURCHASE_SORT_FIELDS = [
  'id',
  'uuid',
  'productName',
  'productSku',
  'itemType',
  'quantity',
  'unitPrice',
  'totalAmount',
  'pointsEarned',
  'purchaseDate',
  'status',
  'createdAt',
];
const IDEMPOTENCY_KEY_REGEX = /^[\x21-\x7e]{1,255}$/;
const MAX_PG_INT32 = 2147483647;
const MAX_DECIMAL_10_2 = 99999999.99;
const productServiceTimeoutMs = () => Number(process.env.PRODUCT_SERVICE_TIMEOUT_MS || 2000);
const productReadRetries = () => Number(process.env.PRODUCT_SERVICE_READ_RETRIES || 1);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const circuitFailureThreshold = () => Number(process.env.PRODUCT_SERVICE_CIRCUIT_FAILURES || 3);
const circuitOpenMs = () => Number(process.env.PRODUCT_SERVICE_CIRCUIT_OPEN_MS || 30000);
const productCircuit = { failures: 0, openedUntil: 0 };

const logProductClient = (entry) => logger.info({
  callerService: 'loyalty-service',
  targetService: 'product-service',
  ...entry,
}, 'REST client request');

const isProductCircuitOpen = () => Date.now() < productCircuit.openedUntil;
const recordProductCircuitResult = (ok) => {
  if (ok) {
    productCircuit.failures = 0;
    productCircuit.openedUntil = 0;
    return;
  }
  productCircuit.failures += 1;
  if (productCircuit.failures >= circuitFailureThreshold()) productCircuit.openedUntil = Date.now() + circuitOpenMs();
};

const fetchPurchaseDetails = async (productUuid, requestId) => {
  if (isProductCircuitOpen()) {
    logProductClient({ requestId, method: 'GET', status: 503, latencyMs: 0, error: 'CircuitOpen' });
    BaseService.throwError(503, 'purchase.product_service_unavailable');
  }

  const startedAt = Date.now();
  const url = `${process.env.PRODUCT_SERVICE_URL || 'http://127.0.0.1:8002'}/internal/products/${productUuid}/purchase-details`;
  const maxAttempts = productReadRetries() + 1;
  const timeoutBudgetMs = productServiceTimeoutMs();
  const deadlineAt = startedAt + timeoutBudgetMs * maxAttempts;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const remainingMs = deadlineAt - Date.now();
    if (remainingMs <= 0) break;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Math.min(timeoutBudgetMs, remainingMs));
    try {
      const response = await fetch(url, {
        headers: { 'X-Request-Id': requestId || '', 'X-Internal-Service-Key': process.env.INTERNAL_SERVICE_KEY || '' },
        signal: controller.signal,
      });
      if (response.status < 500 || attempt === maxAttempts) {
        recordProductCircuitResult(response.status < 500);
        logProductClient({ requestId, method: 'GET', status: response.status, latencyMs: Date.now() - startedAt, attempt });
        return response;
      }
    } catch (error) {
      if (attempt === maxAttempts) {
        recordProductCircuitResult(false);
        logProductClient({ requestId, method: 'GET', status: error.name === 'AbortError' ? 504 : 502, latencyMs: Date.now() - startedAt, attempt, error: error.name });
        BaseService.throwError(503, 'purchase.product_service_unavailable');
      }
    } finally {
      clearTimeout(timeout);
    }
    const backoffMs = Math.min(50 * attempt + Math.floor(Math.random() * 50), Math.max(0, deadlineAt - Date.now()));
    if (backoffMs > 0) await sleep(backoffMs);
  }

  recordProductCircuitResult(false);
  BaseService.throwError(503, 'purchase.product_service_unavailable');
};

export const purchaseService = {
  /**
   * Creates a purchase transactionally using authoritative product-service pricing and points.
   * Enforces per-user `Idempotency-Key` deduplication (`409` on payload mismatch) and retries
   * product-service lookup reads under a local circuit breaker.
   *
   * @param {string} userUuid
   * @param {{ product_uuid: string, quantity: number }} payload
   * @param {string} requestId
   * @param {string} idempotencyKey
   * @returns {Promise<import('sequelize').Model>}
   */
  async createPurchase(userUuid, payload, requestId, idempotencyKey) {
    if (!idempotencyKey) BaseService.throwError(400, 'purchase.idempotency_key_required');
    if (typeof idempotencyKey !== 'string' || !IDEMPOTENCY_KEY_REGEX.test(idempotencyKey)) {
      BaseService.throwError(400, 'validation.invalid');
    }
    const assertIdempotencyPayloadMatches = (existingPurchase) => {
      if (
        existingPurchase.productUuid !== payload.product_uuid ||
        Number(existingPurchase.quantity) !== Number(payload.quantity)
      ) {
        BaseService.throwError(409, 'purchase.idempotency_conflict');
      }
    };

    const previous = await IdempotencyKey.findOne({
      where: { userUuid, key: idempotencyKey },
      attributes: ['purchaseUuid'],
      raw: true,
    });
    if (previous) {
      const existingPurchase = await this.getPurchase(userUuid, previous.purchaseUuid);
      assertIdempotencyPayloadMatches(existingPurchase);
      return existingPurchase;
    }

    const response = await fetchPurchaseDetails(payload.product_uuid, requestId);
    if (!response?.ok) BaseService.throwError(response?.status === 404 ? 404 : 503, response?.status === 404 ? 'purchase.product_not_available' : 'purchase.product_service_unavailable');
    let responseBody;
    try {
      responseBody = await response.json();
    } catch (_) {
      BaseService.throwError(503, 'purchase.product_service_unavailable');
    }
    const product = responseBody.data?.product;
    if (!product) BaseService.throwError(503, 'purchase.product_service_unavailable');
    if (product.status !== 'active') BaseService.throwError(404, 'purchase.product_not_available');

    // Compute prices in integer cents to avoid floating-point rounding drift before formatting DECIMAL(10, 2).
    const quantity = Number(payload.quantity);
    const unitCents = Math.round(Number(product.price) * 100);
    const totalCents = unitCents * quantity;
    const pointsEarned = Number(product.loyalty_points) * quantity;
    if (
      !Number.isFinite(unitCents) ||
      unitCents <= 0 ||
      totalCents / 100 > MAX_DECIMAL_10_2 ||
      !Number.isSafeInteger(pointsEarned) ||
      pointsEarned < 0 ||
      pointsEarned > MAX_PG_INT32
    ) {
      BaseService.throwError(422, 'validation.max');
    }

    try {
      return await sequelize.transaction(async (transaction) => {
      const unitPrice = formatCurrencyFromCents(unitCents);
      const totalAmount = formatCurrencyFromCents(totalCents);

      const purchase = await Purchase.create({
        userUuid,
        productUuid: product.uuid,
        productName: product.name,
        productSku: product.sku,
        itemType: product.category?.name || product.item_type || 'General',
        quantity,
        unitPrice,
        totalAmount,
        pointsEarned,
        purchaseDate: new Date(),
        status: 'completed',
      }, { transaction });
      await IdempotencyKey.create({ userUuid, key: idempotencyKey, purchaseUuid: purchase.uuid }, { transaction });
      return purchase;
      });
    } catch (error) {
      if (error.name !== 'SequelizeUniqueConstraintError') throw error;
      // Handle concurrent duplicate submissions racing past the initial IdempotencyKey lookup.
      const duplicate = await IdempotencyKey.findOne({
        where: { userUuid, key: idempotencyKey },
        attributes: ['purchaseUuid'],
        raw: true,
      });
      if (duplicate) {
        const existingPurchase = await this.getPurchase(userUuid, duplicate.purchaseUuid);
        assertIdempotencyPayloadMatches(existingPurchase);
        return existingPurchase;
      }
      throw error;
    }
  },

  async listPurchases(userUuid, query) {
    const { page, limit, offset, sortedField, sortedBy } = getPaginationParams(query, {
      sortedField: 'purchaseDate',
      allowedSortFields: ALLOWED_PURCHASE_SORT_FIELDS,
    });
    const { count, rows } = await Purchase.findAndCountAll({
      where: { userUuid },
      attributes: [
        'id',
        'uuid',
        'userUuid',
        'productUuid',
        'productName',
        'productSku',
        'itemType',
        'quantity',
        'unitPrice',
        'totalAmount',
        'pointsEarned',
        'purchaseDate',
        'status',
        'createdAt',
      ],
      limit,
      offset,
      order: [[sortedField, sortedBy]],
    });

    return { purchases: rows, pagination: buildPaginationMeta(count, page, limit) };
  },

  async getPurchase(userUuid, uuid) {
    const purchase = await Purchase.findOne({
      where: { uuid, userUuid },
    });
    if (!purchase) BaseService.throwError(404, 'error.not_found');
    return purchase;
  },
};
