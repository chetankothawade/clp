// src/pages/users/Create.js
import { useForm, useWatch } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

import LayoutWrapper from "../components/LayoutWrapper";
import userService from "../../../services/userService";
import FormField from "../../../components/FormFields/FormField";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";

import {
  isValidPhone,
  emailPattern,
  passwordPattern,
} from "../../../utils/helpers";

import {
  Form,
  Button,
  Card,
  Row,
  Col,
  Spinner,
} from "react-bootstrap";

const Create = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting, touchedFields },
  } = useForm({ mode: "onChange" });

  const password = useWatch({ control, name: "password" });

  /* -----------------------------
     CREATE USER
  ----------------------------- */
  const createUser = async (formData) => {
    clearErrors();
    try {
      const payload = {
        name: formData.name?.trim(),
        email: formData.email?.trim(),
        phone: formData.phone?.trim(),
        password: formData.password,
        status: formData.status,
        role: formData.role,
      };
      const response = await userService.create(payload);
      if (isApiSuccess(response)) {
        toast.success(t("toast.user_created"));
        reset();
        navigate("/admin/user");
      }
    } catch (error) {
      applyServerValidationErrors(error, setError);
    }
  };



  return (
    <LayoutWrapper>
      <>
          {/* PAGE TITLE */}
          <Row>
            <Col>
              <div className="page-title-box d-sm-flex align-items-center justify-content-between">
                <h4 className="mb-0">{t("user.create_title")}</h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to="/admin/user">{t("breadcrumb.users")}</Link>
                    </li>
                    <li className="breadcrumb-item active">
                      {t("breadcrumb.create")}
                    </li>
                  </ol>
                </div>
              </div>
            </Col>
          </Row>

          {/* FORM */}
          <Form onSubmit={handleSubmit(createUser)} noValidate>
            <Row>
              <Col lg={12}>
                <Card className="shadow-sm">
                  <Card.Body>
                    {/* ===================== NAME ===================== */}
                    <FormField
                      field={{
                        type: "text",
                        name: "name",
                        label: t("form.name"),
                        placeholder: t("placeholder.name"),
                        rules: {
                          required: t("validation.name_required"),
                        },
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    {/* ===================== EMAIL ===================== */}
                    <FormField
                      field={{
                        type: "email",
                        name: "email",
                        label: t("form.email"),
                        placeholder: t("placeholder.email"),
                        rules: {
                          required: t("validation.email_required"),
                          pattern: {
                            value: emailPattern,
                            message: t("validation.email_invalid"),
                          },
                        },
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    {/* ===================== PHONE ===================== */}
                    <FormField
                      field={{
                        type: "phone",
                        name: "phone",
                        label: t("form.phone"),
                        placeholder: t("placeholder.phone"),
                        rules: {
                          required: t("validation.phone_required"),
                          validate: (v) => isValidPhone(v) || t("validation.phone_invalid"),
                        },
                       }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    {/* ===================== PASSWORD ===================== */}
                    <FormField
                      field={{
                        type: "password",
                        name: "password",
                        label: t("form.password"),
                        placeholder: t("placeholder.password"),
                        rules: {
                          required: t("validation.password_required"),
                          pattern: {
                            value: passwordPattern,
                            message: t("validation.password_pattern"),
                          },
                        },
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    {/* ===================== CONFIRM PASSWORD ===================== */}
                    <FormField
                      field={{
                        type: "password",
                        name: "confirmPassword",
                        label: t("form.confirm_password"),
                        placeholder: t("placeholder.confirm_password"),
                        rules: {
                          required: t("validation.confirm_password_required"),
                          validate: (v) => v === password || t("validation.password_mismatch"),
                        },
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    {/* ===================== STATUS ===================== */}
                    <FormField
                      field={{
                        type: "select",
                        name: "status",
                        label: t("form.status"),
                        rules: {
                          required: t("validation.status_required"),
                        },
                        options: [
                          { value: "active", label: t("status.active") },
                          { value: "inactive", label: t("status.inactive") },
                        ],
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    {/* ===================== ROLE ===================== */}
                    <FormField
                      field={{
                        type: "select",
                        name: "role",
                        label: t("form.role"),
                        rules: {
                          required: t("validation.role_required"),
                        },
                        options: [
                          { value: "user", label: t("role.user") },
                          { value: "admin", label: t("role.admin") },
                        ],
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

         
                    {/* ACTION BUTTONS */}
                    <div className="text-end pt-3 mt-2 border-top">
                      <Button
                        type="submit"
                        variant="success"
                        disabled={isSubmitting}
                        className="me-2"
                      >
                        {isSubmitting && (
                          <Spinner
                            as="span"
                            size="sm"
                            animation="border"
                            className="me-1"
                          />
                        )}
                        {isSubmitting
                          ? t("button.submitting")
                          : t("button.submit")}
                      </Button>

                      <Button as={Link} to="/admin/user" variant="secondary">
                        {t("button.cancel")}
                      </Button>
                    </div>
                  </Card.Body>
                </Card>


              </Col>
            </Row>
          </Form>
      </>
    </LayoutWrapper>
  );
};

export default Create;
