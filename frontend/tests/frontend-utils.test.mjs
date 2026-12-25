import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  applyServerValidationErrors,
  extractPagination,
  isApiSuccess,
} from "../src/utils/apiResponse.js";
import {
  hasModulePermission,
  hasRoleModuleAccess,
} from "../src/utils/permissions.js";
import {
  getPortalBase,
  isAdminPath,
  isAdminRole,
  withPortalPrefix,
} from "../src/utils/portal.js";
import { formatDisplayDate } from "../src/utils/date.js";

describe("apiResponse utilities", () => {
  it("recognizes backend success and legacy status flags", () => {
    assert.equal(isApiSuccess({ status: 200, data: { success: true } }), true);
    assert.equal(isApiSuccess({ status: 200, data: { success: false } }), false);
    assert.equal(isApiSuccess({ status: 200, data: { status: true } }), true);
    assert.equal(isApiSuccess({ status: 400, data: null }), false);
  });

  it("extracts pagination across backend limit/page and legacy formats", () => {
    assert.deepEqual(
      extractPagination({
        data: { pagination: { page: 2, limit: 25, totalPages: 4, total: 80 } },
      }),
      { currentPage: 2, perPage: 25, totalPages: 4, total: 80 }
    );

    assert.deepEqual(
      extractPagination({
        pagination: { currentPage: 3, perPage: 15, lastPage: 6 },
      }),
      { currentPage: 3, perPage: 15, totalPages: 6, total: 0 }
    );
  });

  it("maps both backend string and array 422 validation errors", () => {
    const captured = {};
    const setError = (field, opts) => {
      captured[field] = opts;
    };

    const applied = applyServerValidationErrors(
      {
        response: {
          status: 422,
          data: {
            errors: {
              email: "Invalid email format",
              password: ["Password too short"],
            },
          },
        },
      },
      setError
    );

    assert.equal(applied, true);
    assert.deepEqual(captured.email, { type: "server", message: "Invalid email format" });
    assert.deepEqual(captured.password, { type: "server", message: "Password too short" });
  });
});

describe("permission utilities", () => {
  it("grants full access to super_admin and system_admin", () => {
    assert.equal(hasModulePermission({ role: "super_admin" }, {}, "Users", "delete"), true);
    assert.equal(hasRoleModuleAccess({ role: "super_admin" }, [], "Users"), true);
  });

  it("matches module names case-insensitively and maps action aliases", () => {
    const accessList = {
      Users: ["read", "update", "approve"],
    };

    assert.equal(hasModulePermission({ role: "admin" }, accessList, "users", "view"), true);
    assert.equal(hasModulePermission({ role: "admin" }, accessList, "USERS", "edit"), true);
    assert.equal(hasModulePermission({ role: "admin" }, accessList, "Users", "status"), true);
    assert.equal(hasModulePermission({ role: "admin" }, accessList, "Users", "delete"), false);
  });

  it("validates role module access case-insensitively", () => {
    assert.equal(hasRoleModuleAccess({ role: "admin" }, ["Dashboard", "Users"], "users"), true);
    assert.equal(hasRoleModuleAccess({ role: "admin" }, ["Dashboard"], "Users"), false);
  });
});

describe("portal routing utilities", () => {
  it("separates admin roles from end-user roles", () => {
    assert.equal(isAdminRole("admin"), true);
    assert.equal(isAdminRole("super_admin"), true);
    assert.equal(isAdminRole("editor"), true);
    assert.equal(isAdminRole("user"), false);
    assert.equal(isAdminRole(""), false);
  });

  it("detects admin paths without false-positive substring matches", () => {
    assert.equal(isAdminPath("/admin"), true);
    assert.equal(isAdminPath("/admin/dashboard"), true);
    assert.equal(isAdminPath("/admin/user/list"), true);
    assert.equal(isAdminPath("/"), false);
    assert.equal(isAdminPath("/dashboard"), false);
    assert.equal(isAdminPath("/administrator"), false);
  });

  it("prefixes sidebar and redirect routes accurately per portal", () => {
    assert.equal(getPortalBase("/admin/users"), "/admin");
    assert.equal(getPortalBase("/dashboard"), "");
    assert.equal(withPortalPrefix("/dashboard", "/admin/user"), "/admin/dashboard");
    assert.equal(withPortalPrefix("/user", "/admin"), "/admin/user");
    assert.equal(withPortalPrefix("/admin/module", "/admin"), "/admin/module");
    assert.equal(withPortalPrefix("/", "/admin"), "/admin/dashboard");
    assert.equal(withPortalPrefix("/dashboard", "/"), "/dashboard");
  });
});

describe("date formatting utilities", () => {
  it("formats dates in D/M/Y H:I:S (DD/MM/YYYY HH:mm:ss) format", () => {
    const sample = new Date(2026, 11, 5, 9, 4, 7);
    assert.equal(formatDisplayDate(sample), "05/12/2026 09:04:07");
    assert.equal(formatDisplayDate(null), "-");
    assert.equal(formatDisplayDate("not-a-date"), "not-a-date");
  });
});
