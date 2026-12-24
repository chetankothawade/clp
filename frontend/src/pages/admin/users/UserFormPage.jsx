import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

import LayoutWrapper from "../components/LayoutWrapper";
import userService from "../../../services/userService";
import { useAuthContext } from "../../../redux/hooks/useAuthContext";
import { useAuthHandlers } from "../../../redux/authHelpers";
import FormField from "../../../components/FormFields/FormField";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";
import { getPortalBase } from "../../../utils/portal";

import { Form, Button, Card, Row, Col, Spinner } from "react-bootstrap";
import { SkeletonLayout, SkeletonForm } from "../../../components/Skeleton";

import {
  isValidPhone,
  emailPattern,
  passwordPattern,
} from "../../../utils/helpers";

const UserFormPage = ({ mode = "edit" }) => {
  const isProfileMode = mode === "profile";
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || "1";
  const portalBase = getPortalBase(pathname);
  const dashboardPath = `${portalBase}/dashboard`;
  const userListPath = `/admin/user?page=${page}`;

  const { authUuid } = useAuthContext();
  const isOwnProfile = String(authUuid) === String(uuid);
  const { handleLoginAuth } = useAuthHandlers();

  const [loading, setLoading] = useState(true);
  const [showPasswordFields, setShowPasswordFields] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, touchedFields },
    setValue,
    setError,
    clearErrors,
    getValues,
  } = useForm({
    mode: "onChange",
  });

  const fetchUser = useCallback(
    async (signal) => {
      try {
        const response = isProfileMode
          ? await userService.getMe({ signal })
          : await userService.get(uuid, { signal });

        if (isApiSuccess(response)) {
          const user = response.data?.data?.user || response.data?.data;
          ["name", "email", "phone", "role", "status"].forEach((field) =>
            setValue(field, user?.[field] ?? "")
          );
        } else {
          toast.error(t("toast.user_not_found"));
        }
      } catch (error) {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(
          error.response?.data?.message ||
            error.message ||
            t("toast.fetch_failed")
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [isProfileMode, uuid, setValue, t]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchUser(controller.signal);
    return () => controller.abort();
  }, [fetchUser]);

  const updateUser = async (formData) => {
    clearErrors();
    try {
      const adminPayload = {
        name: formData.name?.trim(),
        email: formData.email?.trim(),
        ...(formData.phone?.trim() ? { phone: formData.phone.trim() } : {}),
        ...(formData.role ? { role: formData.role } : {}),
        ...(showPasswordFields && formData.password
          ? { password: formData.password }
          : {}),
      };

      const response = isProfileMode
        ? await userService.updateMe({
            name: formData.name?.trim(),
            email: formData.email?.trim(),
            ...(formData.phone?.trim() ? { phone: formData.phone.trim() } : {}),
            ...(showPasswordFields && formData.password
              ? { password: formData.password }
              : {}),
          })
        : await userService.update(uuid, adminPayload);

      if (isApiSuccess(response)) {
        const updatedUser = response.data?.data?.user || response.data?.data;
        if ((isProfileMode || isOwnProfile) && updatedUser) {
          handleLoginAuth(updatedUser, null, updatedUser.role);
        }

        toast.success(t("toast.user_updated"));
        navigate(isProfileMode ? dashboardPath : `/admin/user?page=${page}`);
      }
    } catch (error) {
      if (error?.response?.status === 409) {
        setError("email", {
          type: "server",
          message: error?.response?.data?.message || t("validation.email_invalid"),
        });
        return;
      }
      applyServerValidationErrors(error, setError);
    }
  };

  const pageTitle = isProfileMode ? t("user.profile_title") : t("user.edit_title");

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout>
          <SkeletonForm fields={6} />
        </SkeletonLayout>
      ) : (
        <>
          <Row>
            <Col>
              <div className="page-title-box d-sm-flex align-items-center justify-content-between">
                <h4 className="mb-0">{pageTitle}</h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to={dashboardPath}>{t("breadcrumb.dashboard")}</Link>
                    </li>
                    {!isProfileMode && (
                      <li className="breadcrumb-item">
                        <Link to={userListPath}>{t("breadcrumb.users")}</Link>
                      </li>
                    )}
                    <li className="breadcrumb-item active">
                      {isProfileMode ? t("user.profile_title") : t("breadcrumb.edit")}
                    </li>
                  </ol>
                </div>
              </div>
            </Col>
          </Row>

          <Form onSubmit={handleSubmit(updateUser)} noValidate>
            <Row>
              <Col lg={12}>
                <Card className="shadow-sm">
                  <Card.Body>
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

                    <FormField
                      field={{
                        type: "phone",
                        name: "phone",
                        label: t("form.phone"),
                        placeholder: t("placeholder.phone"),
                        rules: isProfileMode
                          ? {
                              validate: (v) =>
                                !v || isValidPhone(v) || t("validation.phone_invalid"),
                            }
                          : {
                              required: t("validation.phone_required"),
                              validate: (v) =>
                                isValidPhone(v) || t("validation.phone_invalid"),
                            },
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    <div className="mb-3">
                      <Button
                        variant="link"
                        type="button"
                        className="px-0"
                        onClick={() => setShowPasswordFields((prev) => !prev)}
                      >
                        {showPasswordFields
                          ? t("button.cancel_password_change")
                          : t("button.change_password")}
                      </Button>
                    </div>

                    {showPasswordFields && (
                      <>
                        <FormField
                          field={{
                            type: "password",
                            name: "password",
                            label: t("form.new_password"),
                            placeholder: t("placeholder.new_password"),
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

                        <FormField
                          field={{
                            type: "password",
                            name: "confirmPassword",
                            label: t("form.confirm_password"),
                            placeholder: t("placeholder.confirm_password"),
                            rules: {
                              required: t("validation.confirm_password_required"),
                              validate: (v) =>
                                v === getValues("password") ||
                                t("validation.password_mismatch"),
                            },
                          }}
                          {...{ control, register, errors, touchedFields }}
                        />
                      </>
                    )}

                    {!isProfileMode && (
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
                    )}

                    <div className="text-end py-2">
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
                        {t("button.save_changes")}
                      </Button>

                      <Button
                        as={Link}
                        to={isProfileMode ? dashboardPath : userListPath}
                        variant="secondary"
                      >
                        {t("button.cancel")}
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </Form>
        </>
      )}
    </LayoutWrapper>
  );
};

export default UserFormPage;
