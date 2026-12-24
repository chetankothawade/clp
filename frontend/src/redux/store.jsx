import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import modulesReducer from "./modulesSlice";
import accessReducer from "./accessSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    modules: modulesReducer,
    access: accessReducer,
  },
});

export default store;


