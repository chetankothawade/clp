import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import toast from "react-hot-toast";
import { Row, Col, Card, Form, Button, Spinner } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import FormField from "../../../components/FormFields/FormField";
import { SkeletonLayout, SkeletonForm } from "../../../components/Skeleton";
import categoryService from "../../../services/categoryService";
import { applyServerValidationErrors, isApiSuccess } from "../../../utils/apiResponse";

const CategoryFormPage = ({ mode = "create" }) => {
  const isEditMode = mode === "edit";
  const navigate = useNavigate();
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || "1";
  const parentIdFromUrl = Number(searchParams.get("parentId") || 0);

  const [loading, setLoading] = useState(isEditMode);
  const [parentCategories, setParentCategories] = useState([]);
  const [currentCategoryId, setCurrentCategoryId] = useState(null);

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
      parentId: parentIdFromUrl ? String(parentIdFromUrl) : "",
    },
  });

  useEffect(() => {
    const controller = new AbortController();

    categoryService
      .getList({ signal: controller.signal })
      .then((res) => {
        if (isApiSuccess(res)) {
          const list = res.data?.data?.category || [];
          setParentCategories(Array.isArray(list) ? list : []);
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error("Failed to load parent categories");
      });

    if (isEditMode && uuid) {
      categoryService
        .get(uuid, { signal: controller.signal })
        .then((res) => {
          if (!isApiSuccess(res)) {
            toast.error("Category not found");
            navigate("/admin/categories");
            return;
          }

          const category = res.data?.data?.category || res.data?.data;
          setCurrentCategoryId(category?.id ?? null);
          setValue("name", category?.name || "");
          const resolvedParent = category?.parentId ?? category?.parent_id ?? "";
          setValue("parentId", resolvedParent ? String(resolvedParent) : "");
        })
        .catch((error) => {
          if (error?.code === "ERR_CANCELED") return;
          toast.error("Failed to fetch category");
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoading(false);
          }
        });
    }

    return () => controller.abort();
  }, [isEditMode, uuid, navigate, setValue]);

  const onSubmit = async (formData) => {
    clearErrors();
    try {
      const payload = {
        name: formData.name,
        parentId: formData.parentId ? Number(formData.parentId) : null,
      };

      const response = isEditMode
        ? await categoryService.update(uuid, payload)
        : await categoryService.create(payload);

      if (isApiSuccess(response)) {
        toast.success(
          response?.data?.message ||
            (isEditMode ? "Category updated successfully" : "Category created successfully")
        );

        const targetUrl = payload.parentId
          ? `/admin/categories/${payload.parentId}`
          : `/admin/categories?page=${page}`;
        navigate(targetUrl, { replace: true });
      }
    } catch (error) {
      applyServerValidationErrors(error, setError);
    }
  };

  const parentOptions = parentCategories
    .filter((item) => item.id !== currentCategoryId)
    .map((item) => ({
      value: String(item.id),
      label: item.name,
    }));

  const cancelPath = parentIdFromUrl
    ? `/admin/categories/${parentIdFromUrl}`
    : `/admin/categories?page=${page}`;

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout>
          <SkeletonForm fields={3} />
        </SkeletonLayout>
      ) : (
        <>
          <Row>
            <Col>
              <div className="page-title-box d-sm-flex align-items-center justify-content-between">
                <h4 className="mb-0">
                  {isEditMode ? "Edit Category" : "Create Category"}
                </h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">Dashboard</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={cancelPath}>Categories</Link>
                    </li>
                    <li className="breadcrumb-item active">
                      {isEditMode ? "Edit" : "Create"}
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
                        name: "name",
                        label: "Category Name",
                        placeholder: "Enter category name",
                        rules: {
                          required: "Category name is required",
                          minLength: {
                            value: 2,
                            message: "Category name must be at least 2 characters",
                          },
                          maxLength: {
                            value: 255,
                            message: "Category name must be under 255 characters",
                          },
                        },
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    <FormField
                      field={{
                        type: "select",
                        name: "parentId",
                        label: "Parent Category (Optional)",
                        placeholder: "None (Top-Level Category)",
                        disabled: !isEditMode && parentIdFromUrl > 0,
                        options: parentOptions,
                      }}
                      {...{ control, register, errors, touchedFields }}
                    />

                    <div className="text-end py-2">
                      <Button
                        type="submit"
                        variant="success"
                        disabled={isSubmitting}
                        className="me-2"
                      >
                        {isSubmitting && (
                          <Spinner as="span" size="sm" animation="border" className="me-1" />
                        )}
                        {isEditMode ? "Save Changes" : "Submit"}
                      </Button>

                      <Button as={Link} to={cancelPath} variant="secondary">
                        Cancel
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

export default CategoryFormPage;
