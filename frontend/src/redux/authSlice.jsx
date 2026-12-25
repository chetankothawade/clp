// src/redux/authSlice.jsx
import { createSlice } from "@reduxjs/toolkit";
import { isAdminRole } from "../utils/portal";
import { isUsableToken } from "../utils/token";

// Isolate admin and customer sessions in separate storage buckets so both portals can operate concurrently.
const prefixForRole = (role) => (isAdminRole(role) ? "admin" : "customer");

const safeParse = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const emptyAuthBucket = () => ({
  user: null,
  token: null,
  role: null,
  isAuth: false,
});

const clearStorageBucket = (prefix) => {
  localStorage.removeItem(`${prefix}_user`);
  localStorage.removeItem(`${prefix}_auth_token`);
  localStorage.removeItem(`${prefix}_role`);
  localStorage.removeItem(`${prefix}_is_auth`);
};

/**
 * Rehydrates one portal auth bucket from localStorage and purges stale/expired or cross-portal tokens.
 */
const getAuthFromStorage = (prefix) => {
  const token = localStorage.getItem(`${prefix}_auth_token`);
  const role = localStorage.getItem(`${prefix}_role`);
  const user = safeParse(localStorage.getItem(`${prefix}_user`));
  const isAuthFlag = localStorage.getItem(`${prefix}_is_auth`) === "true";

  const roleMatchesBucket =
    Boolean(role) && (prefix === "admin" ? isAdminRole(role) : !isAdminRole(role));

  if (!isAuthFlag || !isUsableToken(token) || !roleMatchesBucket) {
    if (token || user || role || isAuthFlag) {
      clearStorageBucket(prefix);
    }
    return emptyAuthBucket();
  }

  return {
    user,
    token,
    role,
    isAuth: true,
  };
};

const initialState = {
  admin: getAuthFromStorage("admin"),
  user: getAuthFromStorage("customer"),
  loading: true,
};

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    initAuth: (state) => {
      state.admin = getAuthFromStorage("admin");
      state.user = getAuthFromStorage("customer");
      state.loading = false;
    },

    loginSuccess: (state, action) => {
      const { user, token, role } = action.payload;
      const resolvedRole = role || user?.role || "user";
      const prefix = prefixForRole(resolvedRole);
      const target = prefix === "admin" ? state.admin : state.user;

      if (token && !isUsableToken(token)) {
        clearStorageBucket(prefix);
        if (prefix === "admin") {
          state.admin = emptyAuthBucket();
        } else {
          state.user = emptyAuthBucket();
        }
        state.loading = false;
        return;
      }

      target.user = user;
      target.role = resolvedRole;
      target.isAuth = true;

      if (token) {
        target.token = token;
        localStorage.setItem(`${prefix}_auth_token`, token);
      }

      localStorage.setItem(`${prefix}_user`, JSON.stringify(user));
      localStorage.setItem(`${prefix}_role`, resolvedRole);
      localStorage.setItem(`${prefix}_is_auth`, "true");

      state.loading = false;
    },

    logout: (state, action) => {
      const role = action.payload?.role;

      // Omit role to sign out both portals; otherwise clear only the targeted portal session.
      if (!role) {
        state.admin = emptyAuthBucket();
        state.user = emptyAuthBucket();
        clearStorageBucket("admin");
        clearStorageBucket("customer");
      } else {
        const prefix = prefixForRole(role);
        if (prefix === "admin") {
          state.admin = emptyAuthBucket();
        } else {
          state.user = emptyAuthBucket();
        }
        clearStorageBucket(prefix);
      }

      state.loading = false;
    },
  },
});

export const selectAdminAuth = (state) => state?.auth?.admin;
export const selectUserAuth = (state) => state?.auth?.user;
export const selectPortalAuth = (state, isAdminPortal = false) =>
  isAdminPortal ? selectAdminAuth(state) : selectUserAuth(state);

export const { initAuth, loginSuccess, logout } = authSlice.actions;
export default authSlice.reducer;
