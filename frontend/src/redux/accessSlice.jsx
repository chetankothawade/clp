// src/redux/accessSlice.jsx
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import permissionService from "../services/permissionService";
import { isAdminRole } from "../utils/portal";
import { logout } from "./authSlice";

export const fetchAccess = createAsyncThunk(
  "access/fetchAccess",
  async (userUuid, { rejectWithValue }) => {
    try {
      if (!userUuid) {
        return rejectWithValue("User UUID is required.");
      }

      const response = await permissionService.getModuleAccess(userUuid);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error?.response?.data?.message || "Failed to fetch access permissions"
      );
    }
  },
  {
    // Prevent duplicate concurrent or repeated RBAC permission fetches once loaded for the session.
    condition: (userUuid, { getState }) => {
      const access = getState()?.access;
      return Boolean(userUuid) && !access?.loading && !access?.loaded;
    },
  }
);

const initialState = {
  list: {},
  roleModules: [],
  loading: false,
  loaded: false,
  error: null,
};

const accessSlice = createSlice({
  name: "access",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAccess.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAccess.fulfilled, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.list = action.payload?.data?.permissions || {};
        state.roleModules = action.payload?.data?.roleModules || [];
      })
      .addCase(fetchAccess.rejected, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.error = action.payload || action.error?.message;
        state.list = {};
        state.roleModules = [];
      })
      .addCase(logout, (state, action) => {
        const role = action.payload?.role;
        // Customer logout must not clear cached admin RBAC permissions when both sessions coexist.
        if (!role || isAdminRole(role)) {
          return initialState;
        }
        return state;
      });
  },
});

export default accessSlice.reducer;
