import { Op } from "sequelize";
import db from "../models/index.js";
import { BaseRepository } from "./base.repository.js";

const { User } = db;

class UserRepository extends BaseRepository {
  constructor() {
    super(User);
  }

  findByUuid(uuid, attributes = undefined) {
    return this.findOne({
      where: { uuid },
      ...(attributes ? { attributes } : {}),
    });
  }

  findByEmail(email) {
    return this.findOne({ where: { email } });
  }

  findByEmailExcludingId(email, excludedUserId) {
    return this.findOne({
      where: {
        email,
        id: { [Op.ne]: excludedUserId },
      },
    });
  }

  listUsers({ where, attributes, limit, offset, order }) {
    return this.findAndCountAll({ where, attributes, limit, offset, order });
  }

  listAdmins(attributes) {
    return this.findAll({
      where: { role: "admin", status: { [Op.ne]: "suspended" } },
      attributes,
    });
  }

  async listForCsv(attributes, maxRows = Number(process.env.CSV_EXPORT_LIMIT || 10000)) {
    const batchSize = Math.min(500, Math.max(1, maxRows));
    const rows = [];
    let lastId = null;

    while (rows.length < maxRows) {
      const remaining = maxRows - rows.length;
      const chunk = await this.findAll({
        attributes,
        where: {
          status: { [Op.ne]: "suspended" },
          ...(lastId !== null ? { id: { [Op.lt]: lastId } } : {}),
        },
        order: [["id", "DESC"]],
        limit: Math.min(batchSize, remaining),
        raw: true,
      });

      if (!chunk.length) break;
      rows.push(...chunk);
      lastId = chunk[chunk.length - 1].id;
      if (chunk.length < batchSize) break;
    }

    return rows;
  }
}

export const userRepository = new UserRepository();
