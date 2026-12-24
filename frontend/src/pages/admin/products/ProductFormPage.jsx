import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Row, Col, Card, Form, Button, Spinner } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import FormField from "../../../components/FormFields/FormField";
import { SkeletonLayout, SkeletonForm } from "../../../components/Skeleton";
import productService from "../../../services/productService";
import categoryService from "../../../services/categoryService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";

const ProductFormPage = ({ mode = "create" }) => {
  const { t } = useTranslation();
  const isEditMode = mode === "edit";
  const navigate = useNavigate();
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || "1";

  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);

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
      sku: "",
      category_id: "",
      price: "",
      loyalty_points: "",
      description: "",
    },
  });

  useEffect(() => {
    const controller = new AbortController();

    const categoryRequest = categoryService
      .getList({ signal: controller.signal })
      .then((res) => {
        if (isApiSuccess(res)) {
          const list = res.data?.data?.category || [];
          setCategories(Array.isArray(list) ? list : []);
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error("Failed to load categories");
      });

    const productRequest =
      isEditMode && uuid
        ? productService
            .get(uuid, { signal: controller.signal })
            .then((res) => {
              if (!isApiSuccess(res)) {
                toast.error("Product not found");
                navigate("/admin/products");
                return;
              }

              const product = res.data?.data?.product || res.data?.data;
              setValue("name", product?.name || "");
              setValue("sku", product?.sku || "");
              setValue(
                "category_id",
                product?.category_id ? String(product.category_id) : ""
              );
              setValue("price", product?.price != null ? String(product.price) : "");
              setValue(
                "loyalty_points",
                product?.loyalty_points != null ? String(product.loyalty_points) : ""
              );
              setValue("description", product?.description || "");
            })
            .catch((error) => {
              if (error?.code === "ERR_CANCELED") return;
              toast.error("Failed to fetch product");
            })
        : Promise.resolve();

    Promise.all([categoryRequest, productRequest]).finally(() => {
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
        sku: formData.sku.trim(),
        category_id: Number(formData.category_id),
        price: Number(formData.price),
        loyalty_points: Number(formData.loyalty_points),
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
      };

      const response = isEditMode
        ? await productService.update(uuid, payload)
        : await productService.create(payload);

      if (isApiSuccess(response)) {
        toast.success(
          response?.data?.message ||
            (isEditMode ? "Product updated successfully" : "Product created successfully")
        );
        navigate(`/admin/products?page=${page}`, { replace: true });
      }
    } catch (error) {
      if (error?.response?.status === 409) {
        setError("sku", {
          type: "server",
          message: error?.response?.data?.message || "SKU already exists",
        });
        return;
      }
      applyServerValidationErrors(error, setError);
    }
  };

  const categoryOptions = categories.map((item) => ({
    value: String(item.id),
    label: item.name,
  }));

  const cancelPath = `/admin/products?page=${page}`;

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
                  {isEditMode ? t("products.edit_title") : t("products.create_title")}
                </h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={cancelPath}>{t("products.title")}</Link>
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
                          label: t("products.name_label"),
                          placeholder: t("placeholder.name"),
                          col: { md: 6 },
                          rules: {
                            required: t("validation.name_required"),
                            minLength: {
                              value: 2,
                              message: "Product name must be at least 2 characters",
                            },
                            maxLength: {
                              value: 255,
                              message: "Product name must be under 255 characters",
                            },
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "text",
                          name: "sku",
                          label: t("products.sku_label"),
                          placeholder: "e.g. LOYALTY-COFFEE-01",
                          col: { md: 6 },
                          rules: {
                            required: "SKU is required",
                            maxLength: {
                              value: 255,
                              message: "SKU must be under 255 characters",
                            },
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "select",
                          name: "category_id",
                          label: t("products.category_label"),
                          placeholder: t("placeholder.select"),
                          col: { md: 4 },
                          options: categoryOptions,
                          rules: {
                            required: "Category is required",
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "number",
                          name: "price",
                          label: t("products.price_label"),
                          placeholder: "0.00",
                          step: "0.01",
                          min: "0.01",
                          max: "99999999.99",
                          col: { md: 4 },
                          rules: {
                            required: "Price is required",
                            validate: (val) => {
                              const num = Number(val);
                              if (!Number.isFinite(num) || num <= 0) {
                                return "Price must be greater than 0";
                              }
                              if (num > 99999999.99) {
                                return "Price cannot exceed 99,999,999.99";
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
                          name: "loyalty_points",
                          label: t("products.points_label"),
                          placeholder: "0",
                          step: "1",
                          min: "0",
                          max: "1000000",
                          col: { md: 4 },
                          rules: {
                            required: "Loyalty points are required",
                            validate: (val) => {
                              const num = Number(val);
                              if (!Number.isInteger(num) || num < 0) {
                                return "Loyalty points must be 0 or a positive integer";
                              }
                              if (num > 1000000) {
                                return "Loyalty points cannot exceed 1,000,000";
                              }
                              return true;
                            },
                          },
                        }}
                        {...{ control, register, errors, touchedFields }}
                      />

                      <FormField
                        field={{
                          type: "textarea",
                          name: "description",
                          label: t("products.description_label"),
                          placeholder: t("products.description_label"),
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

export default ProductFormPage;
