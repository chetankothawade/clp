import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Row, Col, Card, Table, Button, Badge } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import { SkeletonLayout, SkeletonDetails } from "../../../components/Skeleton";
import categoryService from "../../../services/categoryService";
import { isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const ViewCategory = () => {
  const { t } = useTranslation();
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || "1";
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    categoryService
      .get(uuid, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response) && response.data?.data) {
          setCategory(response.data.data.category || response.data.data);
        } else {
          toast.error(response?.data?.message || "Category not found");
          navigate("/admin/categories");
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || "Failed to fetch category");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [uuid, navigate]);

  const backPath = category?.parentId
    ? `/admin/categories/${category.parentId}`
    : `/admin/categories?page=${page}`;

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout>
          <SkeletonDetails fields={6} />
        </SkeletonLayout>
      ) : (
        <>
          <Row className="mb-3">
            <Col>
              <div className="page-title-box d-flex align-items-center justify-content-between">
                <h4 className="mb-0">{t("categories.view_title")}</h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={backPath}>{t("categories.title")}</Link>
                    </li>
                    <li className="breadcrumb-item active">{t("breadcrumb.view")}</li>
                  </ol>
                </div>
              </div>
            </Col>
          </Row>

          <Row>
            <Col lg={12}>
              <Card className="shadow-sm">
                <Card.Body>
                  {category ? (
                    <Table bordered responsive className="mb-0">
                      <tbody>
                        <tr>
                          <th style={{ width: "25%" }}>{t("table.name")}</th>
                          <td>{category.name || t("common.na")}</td>
                        </tr>
                        <tr>
                          <th>Type</th>
                          <td>{category.parentId ? t("categories.sub_category") : t("categories.top_level")}</td>
                        </tr>
                        <tr>
                          <th>{t("table.status")}</th>
                          <td>
                            <Badge bg={category.status === "active" ? "success" : "secondary"}>
                              {category.status}
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <th>{t("table.created")}</th>
                          <td>{formatDisplayDate(category.createdAt || category.created_at)}</td>
                        </tr>
                        {!category.parentId && (
                          <tr>
                            <th>{t("categories.sub_count_header")}</th>
                            <td>
                              {category.subcategories?.length ? (
                                <div className="d-flex flex-wrap gap-2">
                                  {category.subcategories.map((sub) => (
                                    <Badge key={sub.uuid} bg="info">
                                      {sub.name}
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                t("common.na")
                              )}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
                  ) : (
                    <p className="text-center text-muted mb-0">{t("categories.not_found")}</p>
                  )}
                </Card.Body>
              </Card>

              <div className="text-end mt-3 mb-4">
                <Button as={Link} to={backPath} variant="secondary">
                  {t("button.back_to_list")}
                </Button>
              </div>
            </Col>
          </Row>
        </>
      )}
    </LayoutWrapper>
  );
};

export default ViewCategory;
