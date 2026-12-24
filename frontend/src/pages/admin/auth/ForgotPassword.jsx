import React from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Button, Form } from "react-bootstrap";

import AuthLayout from "./components/AuthLayout";
import authService from "../../../services/authService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";
import { emailPattern } from "../../../utils/helpers";
import { getPortalBase, isAdminPath } from "../../../utils/portal";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const portalBase = getPortalBase(pathname);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, touchedFields },
    setError,
    clearErrors,
  } = useForm({
    mode: "onBlur",
    defaultValues: { email: "" },
  });

  const onSubmit = async (data) => {
    clearErrors();

    try {
      const response = await authService.forgotPassword({ email: data.email.trim() });

      if (isApiSuccess(response)) {
        toast.success(response?.data?.message);
        navigate(`${portalBase}/login`);
      }
    } catch (error) {
      applyServerValidationErrors(error, setError);
    }
  };

  return (
    <AuthLayout
      isAdminPortal={isAdminPortal}
      heroTitle="Recover Your Account"
      heroSubtitle="Enter your registered email and we will send a time-limited password reset link."
      title="Forgot Password"
      subtitle="Reset links remain valid for 15 minutes"
    >
      <Form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Form.Group className="mb-3" controlId="forgot-email">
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

        <div className="d-grid mt-2">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="rounded-3 nack-btn-brand"
          >
            {isSubmitting && <span className="spinner-border spinner-border-sm me-2" />}
            Send Reset Link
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

export default ForgotPassword;
