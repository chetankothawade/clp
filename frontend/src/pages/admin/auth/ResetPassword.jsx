import React, { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Alert, Button, Form, InputGroup } from "react-bootstrap";

import AuthLayout from "./components/AuthLayout";
import authService from "../../../services/authService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";
import { passwordPattern } from "../../../utils/helpers";
import { getPortalBase, isAdminPath } from "../../../utils/portal";

const ResetPassword = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const isAdminPortal = isAdminPath(pathname);
  const portalBase = getPortalBase(pathname);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const urlToken = paramToken || searchParams.get("token") || "";

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, touchedFields },
    setError,
    clearErrors,
    setValue,
  } = useForm({
    mode: "onBlur",
    defaultValues: {
      token: urlToken,
      password: "",
      password_confirmation: "",
    },
  });

  const passwordValue = useWatch({ control, name: "password" });

  useEffect(() => {
    if (urlToken) {
      setValue("token", urlToken);
    }
  }, [urlToken, setValue]);

  const onSubmit = async (data) => {
    clearErrors();
    try {
      const resetToken = (data.token || urlToken).trim();
      const response = await authService.resetPassword(
        { token: resetToken, password: data.password },
        resetToken
      );

      if (isApiSuccess(response)) {
        toast.success(response?.data?.message);
        navigate(`${portalBase}/login`, { replace: true });
      }
    } catch (error) {
      applyServerValidationErrors(error, setError);
    }
  };

  return (
    <AuthLayout
      isAdminPortal={isAdminPortal}
      heroTitle="Set a New Password"
      heroSubtitle="Choose a strong password to protect your loyalty points and account profile."
      title="Create New Password"
      subtitle="Enter a strong new password below"
    >
      {!urlToken && (
        <Alert variant="warning" className="small mb-3">
          No reset token detected in the URL. Paste your reset token below or{" "}
          <Link to={`${portalBase}/forgot-password`} className="alert-link">
            request a new reset link
          </Link>
          .
        </Alert>
      )}

      <Form onSubmit={handleSubmit(onSubmit)} noValidate>
        {urlToken ? (
          <input type="hidden" {...register("token", { required: "Reset token is required" })} />
        ) : (
          <Form.Group className="mb-3" controlId="reset-token">
            <Form.Label>Reset Token</Form.Label>
            <Form.Control
              type="text"
              placeholder="Paste your password reset token"
              isInvalid={!!errors.token}
              isValid={touchedFields.token && !errors.token}
              {...register("token", {
                required: "Reset token is required",
                maxLength: {
                  value: 256,
                  message: "Reset token is invalid",
                },
              })}
            />
            <Form.Control.Feedback type="invalid">
              {errors.token?.message}
            </Form.Control.Feedback>
          </Form.Group>
        )}

        <Form.Group className="mb-3" controlId="reset-password">
          <Form.Label>New Password</Form.Label>
          <InputGroup hasValidation>
            <Form.Control
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 chars with A-Z, a-z, 0-9"
              autoComplete="new-password"
              isInvalid={!!errors.password}
              isValid={touchedFields.password && !errors.password}
              onPaste={(e) => e.preventDefault()}
              {...register("password", {
                required: "Password is required",
                pattern: {
                  value: passwordPattern,
                  message: "Must be 8+ chars and include uppercase, lowercase, and a number",
                },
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

        <Form.Group className="mb-3" controlId="reset-confirm-password">
          <Form.Label>Confirm Password</Form.Label>
          <InputGroup hasValidation>
            <Form.Control
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirm new password"
              autoComplete="new-password"
              isInvalid={!!errors.password_confirmation}
              isValid={touchedFields.password_confirmation && !errors.password_confirmation}
              onPaste={(e) => e.preventDefault()}
              {...register("password_confirmation", {
                required: "Please confirm your password",
                validate: (value) => value === passwordValue || "Passwords do not match",
              })}
            />
            <Button
              type="button"
              variant="outline-secondary"
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              onClick={() => setShowConfirmPassword((prev) => !prev)}
            >
              <i className={showConfirmPassword ? "ri-eye-off-fill" : "ri-eye-fill"} />
            </Button>
            <Form.Control.Feedback type="invalid">
              {errors.password_confirmation?.message}
            </Form.Control.Feedback>
          </InputGroup>
        </Form.Group>

        <div className="d-grid mt-2">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="rounded-3 nack-btn-brand"
          >
            {isSubmitting && <span className="spinner-border spinner-border-sm me-2" />}
            Reset Password
          </Button>
        </div>
      </Form>

      <div className="text-center mt-4 pt-3 border-top small">
        <span className="text-muted">Remember your password? </span>
        <Link to={`${portalBase}/login`} className="nack-link">
          Sign In
        </Link>
      </div>
    </AuthLayout>
  );
};

export default ResetPassword;
