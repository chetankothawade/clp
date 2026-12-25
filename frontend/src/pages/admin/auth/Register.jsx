import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import { Alert, Button, Col, Form, InputGroup, Modal, Row, Spinner } from "react-bootstrap";
import { useTranslation } from "react-i18next";

import AuthLayout from "./components/AuthLayout";
import authService from "../../../services/authService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";
import { emailPattern, passwordPattern } from "../../../utils/helpers";
import { getPortalBase, isAdminPath } from "../../../utils/portal";

const PHONE_REGEX = /^[0-9+\-() ]*$/;

const Register = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isAdminPortal = isAdminPath(pathname);
  const portalBase = getPortalBase(pathname);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, touchedFields },
    setError,
    clearErrors,
  } = useForm({
    mode: "onBlur",
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });

  const passwordValue = useWatch({ control, name: "password" });

  if (isAdminPortal) {
    return (
      <AuthLayout
        isAdminPortal
        heroTitle={t("auth.register.admin_restricted_hero_title")}
        heroSubtitle={t("auth.register.admin_restricted_hero_subtitle")}
        title={t("auth.register.admin_restricted_title")}
        subtitle={t("auth.register.admin_restricted_subtitle")}
      >
        <Alert variant="warning" className="mb-4">
          <div className="fw-semibold mb-1">{t("auth.register.admin_restricted_alert_title")}</div>
          <div className="small mb-0">
            {t("auth.register.admin_restricted_alert_body")}
          </div>
        </Alert>

        <div className="d-grid gap-2">
          <Button as={Link} to="/admin/login" size="lg" className="rounded-3 nack-btn-brand">
            {t("auth.register.go_admin_signin")}
          </Button>
          <Button as={Link} to="/register" variant="outline-secondary" className="rounded-3">
            {t("auth.register.join_customer")}
          </Button>
        </div>
      </AuthLayout>
    );
  }

  const onSubmit = async (data) => {
    clearErrors();

    try {
      const trimmedPhone = data.phone?.trim();
      const result = await authService.register({
        name: data.name.trim(),
        email: data.email.trim(),
        password: data.password,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      });

      if (isApiSuccess(result)) {
        toast.success(result.data.message);
        navigate(`${portalBase}/register-success`, {
          state: { name: data.name.trim(), email: data.email.trim() },
        });
      }
    } catch (error) {
      if (error?.response?.status === 409) {
        setError("email", {
          type: "server",
          message: error?.response?.data?.message || "An account with this email already exists",
        });
        return;
      }
      applyServerValidationErrors(error, setError);
    }
  };

  return (
    <>
      <AuthLayout
        heroTitle={t("auth.register.hero_title")}
        heroSubtitle={t("auth.register.hero_subtitle")}
        title={t("auth.register.title")}
        subtitle={t("auth.register.subtitle")}
        maxWidth="510px"
      >
        <Form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Row>
            <Col sm={12}>
              <Form.Group className="mb-3" controlId="register-name">
                <Form.Label>{t("auth.register.full_name")}</Form.Label>
                <Form.Control
                  type="text"
                  placeholder={t("placeholder.name")}
                  autoComplete="name"
                  isInvalid={!!errors.name}
                  isValid={touchedFields.name && !errors.name}
                  {...register("name", {
                    required: t("validation.name_required"),
                    minLength: {
                      value: 2,
                      message: "Name must be at least 2 characters",
                    },
                    maxLength: {
                      value: 100,
                      message: "Name must be under 100 characters",
                    },
                  })}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.name?.message}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>

            <Col sm={6}>
              <Form.Group className="mb-3" controlId="register-email">
                <Form.Label>{t("auth.register.email")}</Form.Label>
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
            </Col>

            <Col sm={6}>
              <Form.Group className="mb-3" controlId="register-phone">
                <Form.Label>
                  {t("auth.register.phone")} <span className="text-muted small">{t("auth.register.optional")}</span>
                </Form.Label>
                <Form.Control
                  type="tel"
                  placeholder="+91 98765 43210"
                  autoComplete="tel"
                  isInvalid={!!errors.phone}
                  isValid={touchedFields.phone && !errors.phone}
                  {...register("phone", {
                    maxLength: {
                      value: 20,
                      message: "Phone number must be at most 20 characters",
                    },
                    pattern: {
                      value: PHONE_REGEX,
                      message: "Use digits, spaces, +, -, or () only",
                    },
                  })}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.phone?.message}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3" controlId="register-password">
            <Form.Label>{t("auth.register.password")}</Form.Label>
            <InputGroup hasValidation>
              <Form.Control
                type={showPassword ? "text" : "password"}
                placeholder={t("validation.password_pattern")}
                autoComplete="new-password"
                isInvalid={!!errors.password}
                isValid={touchedFields.password && !errors.password}
                {...register("password", {
                  required: t("validation.password_required"),
                  pattern: {
                    value: passwordPattern,
                    message: t("validation.password_pattern"),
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

          <Form.Group className="mb-3" controlId="register-confirm-password">
            <Form.Label>{t("auth.register.confirm_password")}</Form.Label>
            <InputGroup hasValidation>
              <Form.Control
                type={showConfirmPassword ? "text" : "password"}
                placeholder={t("placeholder.confirm_password")}
                autoComplete="new-password"
                isInvalid={!!errors.confirmPassword}
                isValid={touchedFields.confirmPassword && !errors.confirmPassword}
                {...register("confirmPassword", {
                  required: t("validation.confirm_password_required"),
                  validate: (value) => value === passwordValue || t("validation.password_mismatch"),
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
                {errors.confirmPassword?.message}
              </Form.Control.Feedback>
            </InputGroup>
          </Form.Group>

          <Form.Group className="mb-3" controlId="register-terms">
            <Form.Check
              type="checkbox"
              isInvalid={!!errors.terms}
              label={
                <>
                  {t("auth.register.agree_prefix")}{" "}
                  <Button
                    type="button"
                    variant="link"
                    className="p-0 align-baseline nack-link"
                    onClick={() => setShowTermsModal(true)}
                  >
                    {t("auth.register.terms_link")}
                  </Button>
                </>
              }
              {...register("terms", { required: t("auth.register.terms_required") })}
            />
            {errors.terms && (
              <div className="invalid-feedback d-block">{errors.terms.message}</div>
            )}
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
              {t("auth.register.submit")}
            </Button>
          </div>
        </Form>

        <div className="text-center mt-4 pt-3 border-top small">
          <span className="text-muted">{t("auth.register.already_member")} </span>
          <Link to={`${portalBase}/login`} className="nack-link">
            {t("auth.register.signin_link")}
          </Link>
        </div>
      </AuthLayout>

      <Modal show={showTermsModal} onHide={() => setShowTermsModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fs-6 fw-bold">{t("auth.register.terms_modal_title")}</Modal.Title>
        </Modal.Header>
        <Modal.Body className="small text-muted">
          <p className="mb-2">{t("auth.register.terms_modal_intro")}</p>
          <ul className="mb-0 ps-3">
            <li className="mb-1">{t("auth.register.terms_item_1")}</li>
            <li className="mb-1">{t("auth.register.terms_item_2")}</li>
            <li>{t("auth.register.terms_item_3")}</li>
          </ul>
        </Modal.Body>
        <Modal.Footer>
          <Button size="sm" variant="primary" onClick={() => setShowTermsModal(false)}>
            {t("button.close")}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default Register;
