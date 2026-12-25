import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import http from "../utils/http";
import { isAdminRole } from "../utils/portal";
import { logout } from "./authSlice";

export const fetchModules = createAsyncThunk(
  "modules/fetchModules",
  async (_, { rejectWithValue }) => {
    try {
      const res = await http.get("user-permissions/side-menu");
      return res.data;
    } catch (error) {
      return rejectWithValue(
        error?.response?.data?.message || "Failed to fetch navigation modules"
      );
    }
  },
  {
    // Avoid refetching sidebar navigation modules while an active request or cache already exists.
    condition: (_, { getState }) => {
      const modules = getState()?.modules;
      return !modules?.loading && !modules?.loaded;
    },
  }
);

const initialState = {
  list: [],
  loading: false,
  loaded: false,
  error: null,
};

const modulesSlice = createSlice({
  name: "modules",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchModules.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchModules.fulfilled, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.list = action.payload?.data || [];
      })
      .addCase(fetchModules.rejected, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.error = action.payload || action.error?.message;
        state.list = [];
      })
      .addCase(logout, (state, action) => {
        const role = action.payload?.role;
        // Preserve admin sidebar cache when only the end-user portal logs out.
        if (!role || isAdminRole(role)) {
          return initialState;
        }
        return state;
      });
  },
});

export default modulesSlice.reducer;
