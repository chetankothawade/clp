import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Row, Col, Card, Form, Button, Spinner } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import FormField from "../../../components/FormFields/FormField";
import { SkeletonLayout, SkeletonForm } from "../../../components/Skeleton";
import rewardService from "../../../services/rewardService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";

const toDateString = (value) => {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const RewardFormPage = ({ mode = "create" }) => {
  const { t } = useTranslation();
  const isEditMode = mode === "edit";
  const navigate = useNavigate();
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || "1";

  const [loading, setLoading] = useState(isEditMode);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, touchedFields, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      name: "",
      reward_type: "",
      points_required: "",
      stock: "",
      expiry_date: "",
      description: "",
    },
  });

  useEffect(() => {
    if (!isEditMode || !uuid) return undefined;

    const controller = new AbortController();

    rewardService
      .get(uuid, { signal: controller.signal })
      .then((res) => {
        if (!isApiSuccess(res)) {
          toast.error("Reward not found");
          navigate("/admin/rewards");
          return;
        }

        const reward = res.data?.data?.reward || res.data?.data;
        setValue("name", reward?.name || "");
        setValue("reward_type", reward?.rewardType ?? reward?.reward_type ?? "");
        const pts = reward?.pointsRequired ?? reward?.points_required;
        setValue("points_required", pts != null ? String(pts) : "");
        setValue("stock", reward?.stock != null ? String(reward.stock) : "");
        setValue("expiry_date", toDateString(reward?.expiryDate ?? reward?.expiry_date));
        setValue("description", reward?.description || "");
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error("Failed to fetch reward");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [isEditMode, uuid, navigate, setValue]);

  const onSubmit = async (formData) => {
    clearErrors();
    try {
      const trimmedDescription = formData.description?.trim();
      const payload = {
        name: formData.name.trim(),
        reward_type: formData.reward_type.trim(),
        points_required: Number(formData.points_required),
        stock: Number(formData.stock),
        ...(formData.expiry_date ? { expiry_date: formData.expiry_date } : {}),
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
      };

      const response = isEditMode
        ? await rewardService.update(uuid, payload)
        : await rewardService.create(payload);

      if (isApiSuccess(response)) {
        toast.success(
          response?.data?.message ||
            (isEditMode ? "Reward updated successfully" : "Reward created successfully")
        );
        navigate(`/admin/rewards?page=${page}`, { replace: true });
      }
    } catch (error) {
      applyServerValidationErrors(error, setError);
    }
  };

  const cancelPath = `/admin/rewards?page=${page}`;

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
                <h4 className="mb-0">
                  {isEditMode ? t("rewards.edit_title") : t("rewards.create_title")}
                </h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={cancelPath}>{t("rewards.title")}</Link>
                    </li>
                    <li className="breadcrumb-item active">
                      {isEditMode ? t("breadcrumb.edit") : t("breadcrumb.create")}
                    </li>
                  </ol>
                </div>
              </div>
            </Col>
          </Row>

          <Form onSubmit={handleSubmit(onSubmit)} noValidate>
            <Row>
              <Col lg={12}>
                <Card className="shadow-sm">
                  <Card.Body>
                    <Row>
                      <FormField
                        field={{
                          type: "text",
                          name: "name",
                          label: t("rewards.name_label"),
                          placeholder: t("placeholder.name"),
                          col: { md: 6 },
                          rules: {
                            required: t("validation.name_required"),
                            minLength: {
                              value: 2,
                              message: "Reward name must be at least 2 characters",
                            },
                            maxLength: {
                              value: 255,
                              message: "Reward name must be under 255 characters",
                            },
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "text",
                          name: "reward_type",
                          label: t("rewards.type_label"),
                          placeholder: "e.g. voucher, gift, discount, cashback",
                          col: { md: 6 },
                          rules: {
                            required: "Reward type is required",
                            maxLength: {
                              value: 100,
                              message: "Reward type must be under 100 characters",
                            },
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "number",
                          name: "points_required",
                          label: t("rewards.points_required_label"),
                          placeholder: "100",
                          step: "1",
                          min: "1",
                          max: "10000000",
                          col: { md: 4 },
                          rules: {
                            required: "Points required is required",
                            validate: (val) => {
                              const num = Number(val);
                              if (!Number.isInteger(num) || num <= 0) {
                                return "Points required must be a positive integer";
                              }
                              if (num > 10000000) {
                                return "Points required cannot exceed 10,000,000";
                              }
                              return true;
                            },
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "number",
                          name: "stock",
                          label: t("rewards.stock_label"),
                          placeholder: "0",
                          step: "1",
                          min: "0",
                          max: "10000000",
                          col: { md: 4 },
                          rules: {
                            required: "Stock is required",
                            validate: (val) => {
                              const num = Number(val);
                              if (!Number.isInteger(num) || num < 0) {
                                return "Stock must be 0 or a positive integer";
                              }
                              if (num > 10000000) {
                                return "Stock cannot exceed 10,000,000";
                              }
                              return true;
                            },
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "date",
                          name: "expiry_date",
                          label: t("rewards.expiry_label"),
                          placeholder: t("rewards.expiry_col"),
                          col: { md: 4 },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "textarea",
                          name: "description",
                          label: t("rewards.description_label"),
                          placeholder: t("rewards.description_label"),
                          col: 12,
                          rules: {
                            maxLength: {
                              value: 10000,
                              message: "Description must be under 10,000 characters",
                            },
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />
                    </Row>

                    <div className="text-end py-2">
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        variant="success"
                        className="me-2"
                      >
                        {isSubmitting ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            {isEditMode ? t("button.updating") : t("button.creating")}
                          </>
                        ) : isEditMode ? (
                          t("button.update")
                        ) : (
                          t("button.create")
                        )}
                      </Button>

                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => navigate(cancelPath)}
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

export default RewardFormPage;
