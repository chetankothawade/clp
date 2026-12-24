import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Row, Col, Card, Form, Button, Spinner } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import FormField from "../../../components/FormFields/FormField";
import { SkeletonLayout, SkeletonForm } from "../../../components/Skeleton";
import cmsService from "../../../services/cmsService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";

const CmsFormPage = ({ mode = "create" }) => {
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
      title: "",
      content: "",
    },
  });

  useEffect(() => {
    if (!isEditMode || !uuid) return undefined;

    const controller = new AbortController();

    cmsService
      .get(uuid, { signal: controller.signal })
      .then((res) => {
        if (!isApiSuccess(res)) {
          toast.error("CMS page not found");
          navigate("/admin/cms");
          return;
        }

        const cms = res.data?.data?.cms || res.data?.data;
        setValue("title", cms?.title || "");
        setValue("content", cms?.content || "");
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error("Failed to fetch CMS page");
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
      const payload = {
        title: formData.title.trim(),
        content: formData.content,
      };

      const response = isEditMode
        ? await cmsService.update(uuid, payload)
        : await cmsService.create(payload);

      if (isApiSuccess(response)) {
        toast.success(
          response?.data?.message ||
            (isEditMode ? "CMS page updated successfully" : "CMS page created successfully")
        );
        navigate(`/admin/cms?page=${page}`, { replace: true });
      }
    } catch (error) {
      applyServerValidationErrors(error, setError);
    }
  };

  const cancelPath = `/admin/cms?page=${page}`;

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout>
          <SkeletonForm fields={4} />
        </SkeletonLayout>
      ) : (
        <>
          <Row>
            <Col>
              <div className="page-title-box d-sm-flex align-items-center justify-content-between">
                <h4 className="mb-0">
                  {isEditMode ? t("cms.edit_title") : t("cms.create_title")}
                </h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={cancelPath}>{t("cms.title")}</Link>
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
                    <FormField
                      field={{
                        type: "text",
                        name: "title",
                        label: t("cms.page_title_label"),
                        placeholder: t("cms.page_title_label"),
                        rules: {
                          required: "Title is required",
                          minLength: {
                            value: 2,
                            message: "Title must be at least 2 characters",
                          },
                          maxLength: {
                            value: 50,
                            message: "Title must be at most 50 characters",
                          },
                        },
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    <FormField
                      field={{
                        type: "editor",
                        name: "content",
                        label: t("cms.content_label"),
                        rules: {
                          required: "Content is required",
                        },
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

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

export default CmsFormPage;
