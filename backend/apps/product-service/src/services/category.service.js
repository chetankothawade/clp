import { Op } from "sequelize";
import db from "../models/index.js";
import { BaseService } from "./base.service.js";
import { getPaginationParams, buildPaginationMeta } from "./pagination.service.js";

const { Category } = db;
const ALLOWED_CATEGORY_SORT_FIELDS = ["id", "uuid", "name", "parentId", "status", "createdAt"];

export const categoryService = {
  async listCategories({ params, query, role }) {
    const { page, limit, offset, sortedField, sortedBy } = getPaginationParams(query, {
      allowedSortFields: ALLOWED_CATEGORY_SORT_FIELDS,
    });
    const search = query.search || "";
    const parentId = params.id ?? null;
    const isCustomer = String(role || "").toLowerCase() === "user";

    const where = {
      parentId,
      ...(isCustomer ? { status: "active" } : {}),
      ...(search && { name: { [Op.iLike]: `%${search}%` } }),
    };

    const { count, rows } = await Category.findAndCountAll({
      where,
      attributes: ["id", "uuid", "name", "parentId", "status", "createdAt"],
      limit,
      offset,
      order: [[sortedField, sortedBy]],
      include: [
        {
          model: Category,
          as: "subcategories",
          // Run subcategories in a separate query so JOIN rows do not inflate paginated `findAndCountAll` counts.
          separate: true,
          attributes: ["id", "uuid", "name", "parentId", "status"],
          ...(isCustomer ? { where: { status: "active" }, required: false } : {}),
        },
        ...(parentId
          ? [{ model: Category, as: "parent", attributes: ["id", "uuid", "name"] }]
          : []),
      ],
    });

    return {
      categories: rows,
      pagination: buildPaginationMeta(count || 0, page, limit),
    };
  },

  async createCategory(payload) {
    const { name, parentId } = payload;
    if (!name) BaseService.throwError(400, "validation.missing_fields");
    if (parentId) {
      const parent = await Category.findByPk(parentId);
      if (!parent) BaseService.throwError(422, "validation.invalid");
    }
    return Category.create({ name, parentId: parentId || null });
  },

  async updateCategory(uuid, payload) {
    const { name, parentId } = payload;
    const category = await Category.findOne({ where: { uuid } });
    if (!category) BaseService.throwError(404, "error.not_found");

    if (parentId !== undefined && parentId !== null) {
      // Prevent self-referencing category hierarchy cycles.
      if (Number(parentId) === Number(category.id)) {
        BaseService.throwError(422, "validation.invalid");
      }
      const parent = await Category.findByPk(parentId);
      if (!parent) BaseService.throwError(422, "validation.invalid");
    }

    category.name = name || category.name;
    category.parentId = parentId ?? category.parentId;
    await category.save();
    return category;
  },

  async deleteCategory(uuid) {
    const category = await Category.findOne({ where: { uuid } });
    if (!category) BaseService.throwError(404, "error.not_found");
    await category.destroy();
  },

  async getCategory(uuid, role) {
    const isCustomer = String(role || "").toLowerCase() === "user";
    const category = await Category.findOne({
      where: { uuid, ...(isCustomer ? { status: "active" } : {}) },
      include: [{ model: Category, as: "subcategories", ...(isCustomer ? { where: { status: "active" }, required: false } : {}) }],
    });
    if (!category) BaseService.throwError(404, "error.not_found");
    return category;
  },

  async updateCategoryStatus(uuid, status) {
    if (status === undefined) BaseService.throwError(400, "validation.missing_fields");

    const category = await Category.findOne({ where: { uuid } });
    if (!category) BaseService.throwError(404, "error.not_found");
    category.status = status;
    await category.save();
    return category;
  },

  getCategoryList(role) {
    const isCustomer = String(role || "").toLowerCase() === "user";
    return Category.findAll({
      where: {
        parentId: null,
        ...(isCustomer ? { status: "active" } : {}),
      },
      attributes: ["id", "uuid", "name", "status"],
      order: [["name", "ASC"]],
    });
  },
};
