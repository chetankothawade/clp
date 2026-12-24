import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Row, Col, Card, Table, Button, Badge } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import { SkeletonLayout, SkeletonDetails } from "../../../components/Skeleton";
import cmsService from "../../../services/cmsService";
import { isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate, sanitizeHtmlContent } from "../../../utils/helpers";

const ViewCms = () => {
  const { t } = useTranslation();
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || "1";
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [cms, setCms] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    cmsService
      .get(uuid, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response) && response.data?.data) {
          setCms(response.data.data.cms || response.data.data);
        } else {
          toast.error(response?.data?.message || "CMS page not found");
          navigate("/admin/cms");
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || "Failed to fetch CMS page");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [uuid, navigate]);

  const backPath = `/admin/cms?page=${page}`;
  const safeHtml = cms?.content ? sanitizeHtmlContent(cms.content) : "";

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout>
          <SkeletonDetails fields={5} />
        </SkeletonLayout>
      ) : (
        <>
          <Row className="mb-3">
            <Col>
              <div className="page-title-box d-flex align-items-center justify-content-between">
                <h4 className="mb-0">{t("cms.view_title")}</h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={backPath}>{t("cms.title")}</Link>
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
                  {cms ? (
                    <Table bordered responsive className="mb-0">
                      <tbody>
                        <tr>
                          <th style={{ width: "20%" }}>{t("cms.page_title_label")}</th>
                          <td>{cms.title || t("common.na")}</td>
                        </tr>
                        <tr>
                          <th>{t("table.status")}</th>
                          <td>
                            <Badge bg={cms.status === "active" ? "success" : "secondary"}>
                              {cms.status}
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <th>{t("table.created_at")}</th>
                          <td>{formatDisplayDate(cms.createdAt || cms.created_at)}</td>
                        </tr>
                        <tr>
                          <th>{t("cms.content_label")}</th>
                          <td>
                            {safeHtml ? (
                              <div
                                className="cms-content-preview"
                                dangerouslySetInnerHTML={{ __html: safeHtml }}
                              />
                            ) : (
                              <span className="text-muted">{t("cms.no_content")}</span>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </Table>
                  ) : (
                    <div className="text-center text-muted py-4">{t("cms.not_found")}</div>
                  )}

                  <div className="mt-4 d-flex justify-content-end">
                    <Button variant="secondary" onClick={() => navigate(backPath)}>
                      {t("button.back_to_list")}
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </LayoutWrapper>
  );
};

export default ViewCms;
