import dotenv from "dotenv";
import { Sequelize } from "sequelize";

import logger from "../utils/logger.js";

dotenv.config({ path: process.env.DOTENV_CONFIG_PATH || ".env.local", quiet: true });

const isProduction = process.env.NODE_ENV === "production";
const database = process.env.PRODUCT_DB_NAME || process.env.DB_NAME || process.env.DB_DATABASE || "product_db";
const username = process.env.DB_USER || process.env.DB_USERNAME || (isProduction ? "" : "postgres");
const password = process.env.DB_PASS || process.env.DB_PASSWORD || (isProduction ? "" : "postgres");
const host = process.env.DB_HOST || process.env.DB_HOSTNAME || "127.0.0.1";
const port = Number.parseInt(process.env.DB_PORT || "5432", 10);
const dialect = process.env.DB_DIALECT || "postgres";
const useSsl = process.env.DB_SSL === "true" || (isProduction && process.env.DB_SSL !== "false");

if (isProduction && (!username || !password || password === "postgres")) {
  throw new Error("Production database credentials (DB_USER, DB_PASS) must be explicitly configured");
}

const statementTimeoutMs = Number(process.env.DB_STATEMENT_TIMEOUT_MS || 15000);
const idleTxTimeoutMs = Number(process.env.DB_IDLE_TX_TIMEOUT_MS || 30000);
const lockTimeoutMs = Number(process.env.DB_LOCK_TIMEOUT_MS || 4000);

const sequelize = new Sequelize(database, username, password, {
  host,
  port,
  dialect,
  dialectOptions: {
    ...(dialect === "postgres"
      ? {
          statement_timeout: statementTimeoutMs,
          idle_in_transaction_session_timeout: idleTxTimeoutMs,
          lock_timeout: lockTimeoutMs,
        }
      : {}),
    ...(useSsl
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== "false",
          },
        }
      : {}),
  },
  logging: !isProduction && process.env.DB_LOGGING === "true" ? (msg) => logger.debug({ sql: msg }) : false,
  pool: {
    max: Number(process.env.DB_POOL_MAX || 10),
    min: Number(process.env.DB_POOL_MIN ?? (isProduction ? 1 : 0)),
    acquire: Number(process.env.DB_POOL_ACQUIRE || 30000),
    idle: Number(process.env.DB_POOL_IDLE || 10000),
  },
  define: {
    timestamps: true,
  },
});

export default sequelize;
