import dotenv from "dotenv";
import express from "express";
import cookieParser from "cookie-parser";
import { createServiceApp } from "@loyalty/shared";

import * as middlewares from "./src/middlewares/index.js";
import v1Routes from "./src/routes/v1/index.js";
import v2Routes from "./src/routes/v2/index.js";
import internalRoutes from "./src/routes/internal.route.js";
import { initializeAppTimezone } from "./src/bootstrap/timezone.js";
import db from "./src/models/index.js";

dotenv.config({ quiet: true });
initializeAppTimezone();

export default createServiceApp({
  express,
  cookieParser,
  db,
  middlewares,
  routes: {
    v1: v1Routes,
    v2: v2Routes,
    extra: [["/internal", internalRoutes]],
  },
});
