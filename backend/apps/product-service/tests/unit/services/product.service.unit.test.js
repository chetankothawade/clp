import { jest } from "@jest/globals";

const Product = {
  findAndCountAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
};
const Category = {
  findByPk: jest.fn(),
};

jest.unstable_mockModule("../../../src/models/index.js", () => ({
  default: { Product, Category },
}));

const { productService } = await import("../../../src/services/product.service.js");

describe("product.service unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("listProducts restricts customer queries to active products", async () => {
    Product.findAndCountAll.mockResolvedValue({ count: 1, rows: [{ uuid: "p-1", status: "active" }] });

    const result = await productService.listProducts({ status: "inactive" }, "user");

    expect(Product.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "active" }),
      })
    );
    expect(result.products).toHaveLength(1);
  });

  it("createProduct throws 409 when SKU already exists", async () => {
    Category.findByPk.mockResolvedValue({ id: 1 });
    Product.findOne.mockResolvedValue({ id: 9, sku: "DUP-1" });

    await expect(
      productService.createProduct({
        name: "Coffee",
        sku: "DUP-1",
        price: 10,
        loyalty_points: 5,
        category_id: 1,
      })
    ).rejects.toMatchObject({
      status: 409,
      exposeMessage: "validation.sku_already_exists",
    });
  });

  it("getProduct throws 404 when missing", async () => {
    Product.findOne.mockResolvedValue(null);

    await expect(productService.getProduct("missing-uuid", "user")).rejects.toMatchObject({
      status: 404,
      exposeMessage: "error.not_found",
    });
  });
});
