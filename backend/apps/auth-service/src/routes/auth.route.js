import express from "express";
import rateLimit from "express-rate-limit";

import { login, logout, register, forgotPassword, resetPassword } from "../controllers/auth.controller.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";
import { validateRequest } from "../middlewares/validateRequest.js";

const router = express.Router();

const authEndpointLimiter = rateLimit({
  windowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  max: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts, please try again later." },
});

router.route("/register").post(authEndpointLimiter, validateRequest("auth.register"), register);
router.route("/login").post(authEndpointLimiter, validateRequest("auth.login"), login);
router.route("/logout").post(isAuthenticated, logout);
router.route("/forgot-password").post(authEndpointLimiter, validateRequest("auth.forgot_password"), forgotPassword);
router.route("/reset-password").put(authEndpointLimiter, validateRequest("auth.reset_password"), resetPassword);
router.route("/reset-password/:token").put(authEndpointLimiter, validateRequest("auth.reset_password"), resetPassword);

export default router;
