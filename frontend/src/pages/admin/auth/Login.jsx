import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { Button, Form, InputGroup } from "react-bootstrap";

import AuthLayout from "./components/AuthLayout";
import { useAuthHandlers } from "../../../redux/authHelpers";
import { fetchModules } from "../../../redux/modulesSlice";
import { emailPattern } from "../../../utils/helpers";
import authService from "../../../services/authService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";
import { getPortalBase, isAdminPath, isAdminRole } from "../../../utils/portal";

const Login = () => {
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const portalBase = getPortalBase(pathname);
  const { handleLogin } = useAuthHandlers();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, touchedFields },
    setError,
    clearErrors,
    setValue,
  } = useForm({
    mode: "onBlur",
    defaultValues: { email: "", password: "", remember: false },
  });

  useEffect(() => {
    localStorage.removeItem("remembered_admin");
    const rememberedEmail = localStorage.getItem("remembered_email");
    if (rememberedEmail) {
      setValue("email", rememberedEmail);
      setValue("remember", true);
    }
  }, [setValue]);

  const onSubmit = async (data) => {
    clearErrors();
    try {
      const result = await authService.login({
        email: data.email.trim(),
        password: data.password,
      });

      if (isApiSuccess(result)) {
        const { user, token } = result.data.data;

        if (isAdminPortal && !isAdminRole(user?.role)) {
          toast.error("Access denied. Admin credentials are required for this portal.");
          return;
        }

        toast.success(result.data.message);
        handleLogin(user, token, user.role);

        if (data.remember) {
          localStorage.setItem("remembered_email", data.email.trim());
        } else {
          localStorage.removeItem("remembered_email");
        }

        if (isAdminRole(user?.role)) {
          dispatch(fetchModules());
        }
      }
    } catch (error) {
      applyServerValidationErrors(error, setError);
    }
  };

  return (
    <AuthLayout
      isAdminPortal={isAdminPortal}
      heroTitle={isAdminPortal ? "Loyalty Program Control Center" : "Earn & Redeem with NACK"}
      heroSubtitle={
        isAdminPortal
          ? "Manage members, catalog products, loyalty rewards, CMS content, and role permissions."
          : "Track your purchase points, monitor your available balance, and unlock exclusive rewards."
      }
      title={isAdminPortal ? "Admin Sign In" : "Welcome Back"}
      subtitle={
        isAdminPortal
          ? "Sign in with your administrator credentials"
          : "Sign in to view your loyalty points and rewards"
      }
    >
      <Form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Form.Group className="mb-3" controlId="login-email">
          <Form.Label>Email Address</Form.Label>
          <Form.Control
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            isInvalid={!!errors.email}
            isValid={touchedFields.email && !errors.email}
            {...register("email", {
              required: "Email is required",
              pattern: {
                value: emailPattern,
                message: "Please enter a valid email address",
              },
            })}
          />
          <Form.Control.Feedback type="invalid">
            {errors.email?.message}
          </Form.Control.Feedback>
        </Form.Group>

        <Form.Group className="mb-3" controlId="login-password">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <Form.Label className="mb-0">Password</Form.Label>
            <Link to={`${portalBase}/forgot-password`} className="nack-link small">
              Forgot password?
            </Link>
          </div>

          <InputGroup hasValidation>
            <Form.Control
              type={showPassword ? "text" : "password"}
              placeholder="Enter password"
              autoComplete="current-password"
              isInvalid={!!errors.password}
              isValid={touchedFields.password && !errors.password}
              {...register("password", {
                required: "Password is required",
              })}
            />
            <Button
              type="button"
              variant="outline-secondary"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((prev) => !prev)}
            >
              <i className={showPassword ? "ri-eye-off-fill" : "ri-eye-fill"} />
            </Button>
            <Form.Control.Feedback type="invalid">
              {errors.password?.message}
            </Form.Control.Feedback>
          </InputGroup>
        </Form.Group>

        <Form.Check
          id="login-remember"
          {...register("remember")}
          type="checkbox"
          label="Remember my email"
          className="mb-3"
        />

        <div className="d-grid">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="rounded-3 nack-btn-brand"
          >
            {isSubmitting && <span className="spinner-border spinner-border-sm me-2" />}
            Sign In
          </Button>
        </div>
      </Form>

      <div className="text-center mt-3 small text-muted d-flex align-items-center justify-content-center gap-1">
        <i className="ri-lock-2-line" />
        <span>Protected by JWT & role-based access control</span>
      </div>

      <div className="text-center mt-4 pt-3 border-top small">
        {isAdminPortal ? (
          <>
            <div className="text-muted mb-1">
              Admin accounts are provisioned by your system administrator.
            </div>
            <Link to="/login" className="nack-link">
              Customer Portal Sign In
            </Link>
          </>
        ) : (
          <>
            <div className="mb-2">
              <span className="text-muted">New to NACK Rewards? </span>
              <Link to="/register" className="nack-link">
                Create a loyalty account
              </Link>
            </div>
            <Link to="/admin/login" className="text-muted text-decoration-none">
              Administrator Sign In <i className="ri-arrow-right-line align-middle" />
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
};

export default Login;
