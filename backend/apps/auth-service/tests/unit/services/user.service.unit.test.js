import { jest, describe, beforeEach, it, expect } from "@jest/globals";

const userRepository = {
  findByUuid: jest.fn(),
};

jest.unstable_mockModule("../../../src/repositories/user.repository.js", () => ({
  userRepository,
}));

const { userService } = await import("../../../src/services/user.service.js");

describe("user.service unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("updateUserStatus applies the requested active or inactive status directly", async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const targetUser = {
      id: 12,
      uuid: "00000000-0000-4000-8000-000000000012",
      role: "user",
      status: "active",
      save,
    };
    userRepository.findByUuid.mockResolvedValue(targetUser);

    await userService.updateUserStatus(
      targetUser.uuid,
      { status: "inactive" },
      { uuid: "00000000-0000-4000-8000-000000000001", role: "super_admin" }
    );
    expect(targetUser.status).toBe("inactive");
    expect(save).toHaveBeenCalledTimes(1);

    await userService.updateUserStatus(
      targetUser.uuid,
      { status: "active" },
      { uuid: "00000000-0000-4000-8000-000000000001", role: "super_admin" }
    );
    expect(targetUser.status).toBe("active");
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("updateUserStatus rejects self-mutation", async () => {
    const actorUuid = "00000000-0000-4000-8000-000000000001";
    userRepository.findByUuid.mockResolvedValue({
      id: 1,
      uuid: actorUuid,
      role: "admin",
      status: "active",
    });

    await expect(
      userService.updateUserStatus(actorUuid, { status: "inactive" }, { uuid: actorUuid, role: "admin" })
    ).rejects.toMatchObject({ status: 403, exposeMessage: "error.not_allowed" });
  });
});
