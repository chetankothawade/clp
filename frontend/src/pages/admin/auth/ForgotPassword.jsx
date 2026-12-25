import React from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Button, Form, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";

import AuthLayout from "./components/AuthLayout";
import authService from "../../../services/authService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";
import { emailPattern } from "../../../utils/helpers";
import { getPortalBase, isAdminPath } from "../../../utils/portal";

const ForgotPassword = () => {
  const { t } = useTranslation();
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
      heroTitle={t("auth.forgot.hero_title")}
      heroSubtitle={t("auth.forgot.hero_subtitle")}
      title={t("auth.forgot.title")}
      subtitle={t("auth.forgot.subtitle")}
    >
      <Form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Form.Group className="mb-3" controlId="forgot-email">
          <Form.Label>{t("auth.forgot.email")}</Form.Label>
          <Form.Control
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            isInvalid={!!errors.email}
            isValid={touchedFields.email && !errors.email}
            {...register("email", {
              required: t("validation.email_required"),
              pattern: {
                value: emailPattern,
                message: t("validation.email_invalid_address"),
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
            {isSubmitting && (
              <Spinner as="span" size="sm" animation="border" className="me-2" aria-hidden="true" />
            )}
            {t("auth.forgot.submit")}
          </Button>
        </div>
      </Form>

      <div className="text-center mt-4 pt-3 border-top small">
        <span className="text-muted">{t("auth.forgot.remember_password")} </span>
        <Link to={`${portalBase}/login`} className="nack-link">
          {t("auth.forgot.signin_link")}
        </Link>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
