import React, { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { Button, Form, InputGroup, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";

import AuthLayout from "./components/AuthLayout";
import { useAuthHandlers } from "../../../redux/authHelpers";
import { fetchModules } from "../../../redux/modulesSlice";
import { emailPattern } from "../../../utils/helpers";
import authService from "../../../services/authService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";
import { getPortalBase, isAdminPath, isAdminRole } from "../../../utils/portal";

const Login = () => {
  const { t } = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const portalBase = getPortalBase(pathname);
  const rememberedEmailKey = isAdminPortal
    ? "remembered_admin_email"
    : "remembered_user_email";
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
    localStorage.removeItem("remembered_email");
    const rememberedEmail = localStorage.getItem(rememberedEmailKey);
    if (rememberedEmail && emailPattern.test(rememberedEmail.trim())) {
      setValue("email", rememberedEmail.trim());
      setValue("remember", true);
    } else {
      if (rememberedEmail) {
        localStorage.removeItem(rememberedEmailKey);
      }
      setValue("email", "");
      setValue("remember", false);
    }
  }, [rememberedEmailKey, setValue]);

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
          toast.error(t("auth.admin_access_required"));
          return;
        }

        if (!isAdminPortal && isAdminRole(user?.role)) {
          toast.error(t("auth.customer_access_required"));
          return;
        }

        toast.success(result.data.message);
        handleLogin(user, token, user.role);

        if (data.remember) {
          localStorage.setItem(rememberedEmailKey, data.email.trim());
        } else {
          localStorage.removeItem(rememberedEmailKey);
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
      heroTitle={isAdminPortal ? t("auth.login.admin_hero_title") : t("auth.login.user_hero_title")}
      heroSubtitle={
        isAdminPortal
          ? t("auth.login.admin_hero_subtitle")
          : t("auth.login.user_hero_subtitle")
      }
      title={isAdminPortal ? t("auth.login.admin_title") : t("auth.login.user_title")}
      subtitle={
        isAdminPortal
          ? t("auth.login.admin_subtitle")
          : t("auth.login.user_subtitle")
      }
    >
      <Form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Form.Group className="mb-3" controlId="login-email">
          <Form.Label>{t("auth.login.email_label")}</Form.Label>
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

        <Form.Group className="mb-3" controlId="login-password">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <Form.Label className="mb-0">{t("auth.login.password_label")}</Form.Label>
            <Link to={`${portalBase}/forgot-password`} className="nack-link small">
              {t("auth.login.forgot_link")}
            </Link>
          </div>

          <InputGroup hasValidation>
            <Form.Control
              type={showPassword ? "text" : "password"}
              placeholder={t("placeholder.password")}
              autoComplete="current-password"
              isInvalid={!!errors.password}
              isValid={touchedFields.password && !errors.password}
              {...register("password", {
                required: t("validation.password_required"),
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
          label={t("auth.login.remember_me")}
          className="mb-3"
        />

        <div className="d-grid">
          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting}
            className="rounded-3 nack-btn-brand"
          >
            {isSubmitting && (
              <Spinner as="span" size="sm" animation="border" className="me-2" aria-hidden="true" />
            )}
            {t("auth.login.submit")}
          </Button>
        </div>
      </Form>

      <div className="text-center mt-3 small text-muted d-flex align-items-center justify-content-center gap-1">
        <i className="ri-lock-2-line" />
        <span>{t("auth.protected_jwt")}</span>
      </div>

      <div className="text-center mt-4 pt-3 border-top small">
        {isAdminPortal ? (
          <>
            <div className="text-muted mb-1">
              {t("auth.login.admin_provisioned_note")}
            </div>
            <Link to="/login" className="nack-link">
              {t("auth.login.customer_portal_link")}
            </Link>
          </>
        ) : (
          <>
            <div className="mb-2">
              <span className="text-muted">{t("auth.login.new_to_rewards")} </span>
              <Link to="/register" className="nack-link">
                {t("auth.login.create_account_link")}
              </Link>
            </div>
            <Link to="/admin/login" className="text-muted text-decoration-none">
              {t("auth.login.admin_console_link")} <i className="ri-arrow-right-line align-middle" />
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
};

export default Login;
