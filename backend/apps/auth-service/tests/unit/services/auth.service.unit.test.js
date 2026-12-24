import { jest } from "@jest/globals";

const mockUserModel = {
  findOne: jest.fn(),
  create: jest.fn(),
  scope: jest.fn(),
};
const generateToken = jest.fn(() => "mock-jwt-token");
const emailSend = jest.fn();

jest.unstable_mockModule("../../../src/models/index.js", () => ({
  default: { User: mockUserModel },
}));

jest.unstable_mockModule("../../../src/utils/token.js", () => ({
  generateToken,
}));

jest.unstable_mockModule("../../../src/utils/sendEmail.js", () => ({
  emailService: { send: emailSend },
}));

const { authService } = await import("../../../src/services/auth.service.js");

describe("auth.service unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("register always forces role to 'user' regardless of client input", async () => {
    mockUserModel.findOne.mockResolvedValue(null);
    mockUserModel.create.mockImplementation(async (attrs) => ({
      uuid: "user-uuid-1",
      ...attrs,
    }));

    const result = await authService.register({
      name: "Mallory",
      email: "mallory@example.com",
      password: "Password123",
      role: "super_admin",
    });

    expect(mockUserModel.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "mallory@example.com",
        role: "user",
      })
    );
    expect(result.user.role).toBe("user");
    expect(generateToken).toHaveBeenCalledWith({
      sub: "user-uuid-1",
      role: "user",
      permissions: [],
    });
  });

  it("login returns generic 401 when user does not exist or password mismatches", async () => {
    const scopeQuery = { findOne: jest.fn().mockResolvedValue(null) };
    mockUserModel.scope.mockReturnValue(scopeQuery);

    await expect(
      authService.login({ email: "nobody@example.com", password: "secret" })
    ).rejects.toMatchObject({
      status: 401,
      exposeMessage: "auth.login.incorrect_credentials",
    });
  });

  it("login rejects suspended or inactive users", async () => {
    const user = {
      uuid: "u-1",
      status: "suspended",
      comparePassword: jest.fn().mockResolvedValue(true),
    };
    mockUserModel.scope.mockReturnValue({ findOne: jest.fn().mockResolvedValue(user) });

    await expect(
      authService.login({ email: "suspended@example.com", password: "secret" })
    ).rejects.toMatchObject({
      status: 401,
      exposeMessage: "auth.login.account_inactive",
    });
  });

  it("forgotPassword succeeds silently when email is unknown", async () => {
    mockUserModel.findOne.mockResolvedValue(null);

    await expect(authService.forgotPassword({ email: "missing@example.com" })).resolves.toBeUndefined();
    expect(emailSend).not.toHaveBeenCalled();
  });

  it("resetPassword assigns plaintext password so model hook hashes once", async () => {
    const user = {
      password: "old-hash",
      resetPasswordToken: "hashed-token",
      resetPasswordExpire: Date.now() + 60_000,
      save: jest.fn(),
    };
    mockUserModel.scope.mockReturnValue({ findOne: jest.fn().mockResolvedValue(user) });

    await authService.resetPassword("raw-token", { password: "NewPassword@123" });

    expect(user.password).toBe("NewPassword@123");
    expect(user.resetPasswordToken).toBeNull();
    expect(user.resetPasswordExpire).toBeNull();
    expect(user.save).toHaveBeenCalled();
  });
});
