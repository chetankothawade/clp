import { jest } from "@jest/globals";

const CMS = {
  findAndCountAll: jest.fn(),
  create: jest.fn(),
  findOne: jest.fn(),
};

jest.unstable_mockModule("../../../src/models/index.js", () => ({
  default: { CMS },
}));

const { cmsService } = await import("../../../src/services/cms.service.js");

describe("cms.service unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("listCms returns paginated CMS entries", async () => {
    CMS.findAndCountAll.mockResolvedValue({ count: 1, rows: [{ uuid: "c-1", title: "FAQ" }] });

    const result = await cmsService.listCms({ page: 1, limit: 10, search: "faq" });

    expect(result.cms).toHaveLength(1);
    expect(result.pagination.total).toBe(1);
  });

  it("updateCms throws 404 when CMS entry does not exist", async () => {
    CMS.findOne.mockResolvedValue(null);

    await expect(
      cmsService.updateCms("missing", { title: "Privacy", content: "Text" })
    ).rejects.toMatchObject({
      status: 404,
      exposeMessage: "error.not_found",
    });
  });

  it("listCms restricts customer role to active CMS entries and createCms sanitizes HTML", async () => {
    CMS.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
    await cmsService.listCms({ page: 1, limit: 10 }, "user");
    expect(CMS.findAndCountAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ status: "active" }),
      })
    );

    CMS.create.mockImplementation(async (payload) => payload);
    const created = await cmsService.createCms({
      title: "Terms",
      content: '<p onclick="alert(1)">Hello</p><script>evil()</script><a href="javascript:xss()">link</a>',
    });
    expect(created.content).not.toContain("<script");
    expect(created.content).not.toContain("onclick=");
    expect(created.content).not.toContain("javascript:");
  });
});
