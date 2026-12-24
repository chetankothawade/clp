import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Card, Col, ListGroup, Row, Spinner } from "react-bootstrap";

import LayoutWrapper from "../admin/components/LayoutWrapper";
import { SkeletonLayout, SkeletonDetails } from "../../components/Skeleton";
import cmsService from "../../services/cmsService";
import { isApiSuccess } from "../../utils/apiResponse";
import { formatDisplayDate, sanitizeHtmlContent } from "../../utils/helpers";

const Guides = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [pages, setPages] = useState([]);
  const [selectedUuid, setSelectedUuid] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activePage, setActivePage] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    cmsService
      .list({ limit: 50, sortedField: "title", sortedBy: "asc" }, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response)) {
          const all = response.data?.data?.cms || [];
          const activeOnly = Array.isArray(all)
            ? all.filter((item) => item.status === "active")
            : [];
          setPages(activeOnly);
          if (activeOnly.length > 0) {
            setSelectedUuid(activeOnly[0].uuid);
          }
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || "Failed to load program information");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedUuid) return undefined;

    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        setDetailLoading(true);
      }
    });

    cmsService
      .get(selectedUuid, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response)) {
          setActivePage(response.data?.data?.cms || null);
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || "Failed to load page content");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setDetailLoading(false);
        }
      });

    return () => controller.abort();
  }, [selectedUuid]);

  const safeHtml = activePage?.content ? sanitizeHtmlContent(activePage.content) : "";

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
              <div className="page-title-box">
                <h4 className="mb-1">{t("guides.title")}</h4>
                <div className="text-muted small">
                  {t("guides.subtitle")}
                </div>
              </div>
            </Col>
          </Row>

          {pages.length === 0 ? (
            <Card className="shadow-sm">
              <Card.Body className="text-center text-muted py-5">
                {t("guides.empty")}
              </Card.Body>
            </Card>
          ) : (
            <Row className="g-3">
              <Col md={4} lg={3}>
                <Card className="shadow-sm">
                  <Card.Header>
                    <h6 className="mb-0">{t("guides.topics")}</h6>
                  </Card.Header>
                  <ListGroup variant="flush">
                    {pages.map((item) => (
                      <ListGroup.Item
                        key={item.uuid}
                        action
                        active={item.uuid === selectedUuid}
                        onClick={() => setSelectedUuid(item.uuid)}
                      >
                        {item.title}
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                </Card>
              </Col>

              <Col md={8} lg={9}>
                <Card className="shadow-sm h-100">
                  <Card.Body>
                    {detailLoading ? (
                      <div className="text-center py-5">
                        <Spinner animation="border" size="sm" />
                      </div>
                    ) : activePage ? (
                      <>
                        <div className="d-flex justify-content-between align-items-center pb-2 mb-3 border-bottom">
                          <h5 className="mb-0">{activePage.title}</h5>
                          <small className="text-muted">
                            Updated {formatDisplayDate(activePage.createdAt || activePage.created_at)}
                          </small>
                        </div>
                        {safeHtml ? (
                          <div
                            className="cms-content-preview"
                            dangerouslySetInnerHTML={{ __html: safeHtml }}
                          />
                        ) : (
                          <p className="text-muted mb-0">{t("cms.no_content")}</p>
                        )}
                      </>
                    ) : (
                      <p className="text-muted mb-0">{t("guides.select_topic")}</p>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          )}
        </>
      )}
    </LayoutWrapper>
  );
};

export default Guides;
