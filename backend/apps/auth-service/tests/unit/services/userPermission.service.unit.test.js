import { jest } from "@jest/globals";

const userPermissionRepository = {
  findUser: jest.fn(),
  findRoleModules: jest.fn(),
  findModules: jest.fn(),
  findPermissions: jest.fn(),
  findModulePermissions: jest.fn(),
  findUserPermissions: jest.fn(),
  findModulePermissionById: jest.fn(),
  upsertUserPermission: jest.fn(),
  deleteUserPermission: jest.fn(),
};

jest.unstable_mockModule("../../../src/repositories/userPermission.repository.js", () => ({
  userPermissionRepository,
}));

const { userPermissionService } = await import("../../../src/services/userPermission.service.js");

describe("userPermission.service unit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("buildSidebarMenu resolves user by UUID once and builds tree from permission map", async () => {
    userPermissionRepository.findUser.mockResolvedValue({ id: 7, role: "user" });
    userPermissionRepository.findRoleModules.mockResolvedValue([{ moduleId: 1 }, { moduleId: 2 }]);
    userPermissionRepository.findModules.mockResolvedValue([
      { id: 1, name: "Dashboard", url: "/dashboard", icon: "home", seqNo: 1, isSubModule: "N", parentId: 0, isPermission: "Y" },
      { id: 2, name: "Overview", url: "/dashboard/overview", icon: "chart", seqNo: 2, isSubModule: "Y", parentId: 1, isPermission: "N" },
    ]);
    userPermissionRepository.findPermissions.mockResolvedValue([{ id: 10, action: "view" }]);
    userPermissionRepository.findModulePermissions.mockResolvedValue([
      { id: 100, moduleId: 1, permissionId: 10 },
    ]);
    userPermissionRepository.findUserPermissions.mockResolvedValue([{ modulePermissionId: 100 }]);

    const menu = await userPermissionService.buildSidebarMenu("00000000-0000-4000-8000-000000000007");

    expect(userPermissionRepository.findUser).toHaveBeenCalledTimes(1);
    expect(userPermissionRepository.findRoleModules).toHaveBeenCalledTimes(1);
    expect(menu).toEqual([
      expect.objectContaining({
        id: 1,
        name: "Dashboard",
        children: [expect.objectContaining({ id: 2, name: "Overview" })],
      }),
    ]);
  });

  it("toggle supports checked fallback alongside isChecked", async () => {
    userPermissionRepository.findUser.mockResolvedValue({ id: 3 });
    userPermissionRepository.findModulePermissionById.mockResolvedValue({ id: 5 });
    userPermissionRepository.upsertUserPermission.mockResolvedValue({ id: 1 });

    await userPermissionService.toggle({ user_id: 3, module_permission_id: 5, checked: true });

    expect(userPermissionRepository.upsertUserPermission).toHaveBeenCalledWith(3, 5);
  });

  it("getUserModuleAccess fails closed when user has no explicit module permissions", async () => {
    userPermissionRepository.findUser.mockResolvedValue({ id: 7, role: "admin" });
    userPermissionRepository.findRoleModules.mockResolvedValue([{ moduleId: 1 }]);
    userPermissionRepository.findModules.mockResolvedValue([
      {
        id: 1,
        name: "Users",
        modulePermissions: [{ permission: { action: "create" } }, { permission: { action: "delete" } }],
      },
    ]);
    userPermissionRepository.findUserPermissions.mockResolvedValue([]);

    const access = await userPermissionService.getUserModuleAccess("00000000-0000-4000-8000-000000000007");

    expect(access.permissions.Users).toEqual([]);
  });

  it("buildSidebarMenu returns all role modules for super_admin without explicit user_permissions", async () => {
    userPermissionRepository.findUser.mockResolvedValue({ id: 1, role: "super_admin" });
    userPermissionRepository.findRoleModules.mockResolvedValue([{ moduleId: 1 }, { moduleId: 2 }]);
    userPermissionRepository.findModules.mockResolvedValue([
      { id: 1, name: "Dashboard", url: "/dashboard", icon: "dashboard", seqNo: 1, isSubModule: "N", parentId: 0, isPermission: "Y" },
      { id: 2, name: "Users", url: "/users", icon: "users", seqNo: 2, isSubModule: "N", parentId: 0, isPermission: "Y" },
    ]);
    userPermissionRepository.findPermissions.mockResolvedValue([{ id: 10, action: "read" }]);
    userPermissionRepository.findModulePermissions.mockResolvedValue([
      { id: 100, moduleId: 1, permissionId: 10 },
      { id: 101, moduleId: 2, permissionId: 10 },
    ]);
    userPermissionRepository.findUserPermissions.mockResolvedValue([]);

    const menu = await userPermissionService.buildSidebarMenu("00000000-0000-4000-8000-000000000001");

    expect(menu).toHaveLength(2);
    expect(menu.map((item) => item.name)).toEqual(["Dashboard", "Users"]);
  });
});
