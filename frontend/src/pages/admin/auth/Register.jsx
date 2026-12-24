import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import { Alert, Button, Col, Form, InputGroup, Modal, Row } from "react-bootstrap";

import AuthLayout from "./components/AuthLayout";
import authService from "../../../services/authService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";
import { emailPattern, passwordPattern } from "../../../utils/helpers";
import { getPortalBase, isAdminPath } from "../../../utils/portal";

const PHONE_REGEX = /^[0-9+\-() ]*$/;

const Register = () => {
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
        heroTitle="Administrator Access"
        heroSubtitle="Administrator roles are managed centrally for catalog, rewards, and security governance."
        title="Admin Registration Restricted"
        subtitle="Self-registration is available only for Customer Loyalty members"
      >
        <Alert variant="warning" className="mb-4">
          <div className="fw-semibold mb-1">Administrator Provisioning Required</div>
          <div className="small mb-0">
            New admin accounts must be created by an existing Super Admin from the Users module.
          </div>
        </Alert>

        <div className="d-grid gap-2">
          <Button as={Link} to="/admin/login" size="lg" className="rounded-3 nack-btn-brand">
            Go to Admin Sign In
          </Button>
          <Button as={Link} to="/register" variant="outline-secondary" className="rounded-3">
            Join as Customer Member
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
        heroTitle="Join the NACK Loyalty Program"
        heroSubtitle="Create your member account to earn points on purchases and redeem rewards."
        title="Create Loyalty Account"
        subtitle="Start earning and tracking rewards in seconds"
        maxWidth="510px"
      >
        <Form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Row>
            <Col sm={12}>
              <Form.Group className="mb-3" controlId="register-name">
                <Form.Label>Full Name</Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Enter your full name"
                  autoComplete="name"
                  isInvalid={!!errors.name}
                  isValid={touchedFields.name && !errors.name}
                  {...register("name", {
                    required: "Full name is required",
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
                      message: "Invalid email address",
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
                  Phone Number <span className="text-muted small">(Optional)</span>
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
            <Form.Label>Password</Form.Label>
            <InputGroup hasValidation>
              <Form.Control
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 chars with A-Z, a-z, 0-9"
                autoComplete="new-password"
                isInvalid={!!errors.password}
                isValid={touchedFields.password && !errors.password}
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

          <Form.Group className="mb-3" controlId="register-confirm-password">
            <Form.Label>Confirm Password</Form.Label>
            <InputGroup hasValidation>
              <Form.Control
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                isInvalid={!!errors.confirmPassword}
                isValid={touchedFields.confirmPassword && !errors.confirmPassword}
                {...register("confirmPassword", {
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
                  I agree to the{" "}
                  <button
                    type="button"
                    className="btn btn-link p-0 align-baseline nack-link"
                    onClick={() => setShowTermsModal(true)}
                  >
                    Loyalty Program Terms
                  </button>
                </>
              }
              {...register("terms", { required: "You must accept the Loyalty Program Terms" })}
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
              {isSubmitting && <span className="spinner-border spinner-border-sm me-2" />}
              Create Account
            </Button>
          </div>
        </Form>

        <div className="text-center mt-4 pt-3 border-top small">
          <span className="text-muted">Already a loyalty member? </span>
          <Link to={`${portalBase}/login`} className="nack-link">
            Sign In
          </Link>
        </div>
      </AuthLayout>

      <Modal show={showTermsModal} onHide={() => setShowTermsModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fs-6 fw-bold">NACK Customer Loyalty Program Terms</Modal.Title>
        </Modal.Header>
        <Modal.Body className="small text-muted">
          <p className="mb-2">
            By creating a NACK Customer Loyalty account, you agree to the program guidelines:
          </p>
          <ul className="mb-0 ps-3">
            <li className="mb-1">
              Points are earned on qualifying product purchases recorded under your member account.
            </li>
            <li className="mb-1">
              Rewards may be redeemed using your available points balance while stock lasts and before reward expiry dates.
            </li>
            <li>
              Keep your password confidential and report any unauthorized account activity immediately.
            </li>
          </ul>
        </Modal.Body>
        <Modal.Footer>
          <Button size="sm" variant="primary" onClick={() => setShowTermsModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default Register;
