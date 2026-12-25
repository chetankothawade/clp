import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Badge, Button, Card, Col, Modal, Row, Spinner, Table } from "react-bootstrap";

import LayoutWrapper from "../admin/components/LayoutWrapper";
import Pagination from "../../components/Pagination";
import PageHeader from "../../components/PageHeader";
import ActionIconButton from "../../components/ActionIconButton";
import StatusBadge from "../../components/StatusBadge";
import { SkeletonLayout, SkeletonTable } from "../../components/Skeleton";
import redemptionService from "../../services/redemptionService";
import useTableQueryState from "../../hooks/useTableQueryState";
import { extractPagination, isApiSuccess } from "../../utils/apiResponse";
import { formatDisplayDate } from "../../utils/helpers";

const Redemptions = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [redemptions, setRedemptions] = useState([]);
  const [pagination, setPagination] = useState({
    perPage: 10,
    currentPage: 1,
    totalPages: 0,
  });
  const [selectedRedemption, setSelectedRedemption] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  const detailControllerRef = useRef(null);

  const {
    page,
    sortedField,
    sortedBy,
    handlePageClick,
    handleSortByColumn,
    renderSortingIcon,
  } = useTableQueryState({
    defaultSortField: "redeemedAt",
    defaultSortOrder: "desc",
  });

  useEffect(() => {
    const controller = new AbortController();

    redemptionService
      .list({ page, sortedField, sortedBy }, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response)) {
          const list = response.data?.data?.redemptions || [];
          setRedemptions(Array.isArray(list) ? list : []);
          setPagination(extractPagination(response.data));
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || "Failed to fetch redemption history");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, sortedField, sortedBy]);

  useEffect(() => {
    return () => detailControllerRef.current?.abort();
  }, []);

  const openDetails = async (uuid) => {
    detailControllerRef.current?.abort();
    const controller = new AbortController();
    detailControllerRef.current = controller;

    setModalLoading(true);
    setSelectedRedemption({ uuid });
    try {
      const response = await redemptionService.get(uuid, { signal: controller.signal });
      if (isApiSuccess(response)) {
        setSelectedRedemption(response.data?.data?.redemption || null);
      }
    } catch (error) {
      if (error?.code === "ERR_CANCELED") return;
      toast.error(error?.response?.data?.message || "Failed to load redemption details");
      setSelectedRedemption(null);
    } finally {
      if (!controller.signal.aborted) {
        setModalLoading(false);
      }
    }
  };

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout pageActionCount={1} showSubtitle>
          <SkeletonTable rows={8} columnCount={3} actionsCount={1} />
        </SkeletonLayout>
      ) : (
        <>
          <PageHeader
            title={t("redemptions.title")}
            subtitle={t("redemptions.subtitle")}
            className="mb-3"
            actions={
              <Button as={Link} to="/rewards" size="sm" className="nack-btn-brand">
                <i className="ri-gift-line me-1" aria-hidden="true" />
                {t("redemptions.browse_rewards")}
              </Button>
            }
          />

          <Row>
            <Col>
              <Card className="shadow-sm">
                <Card.Body>
                  <div className="table-responsive table-card">
                    <Table hover className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th style={{ width: "5%" }}>#</th>
                          <th>{t("rewards.title")}</th>
                          <th>{t("rewards.type_label")}</th>
                          <th className="sort" onClick={() => handleSortByColumn("pointsUsed")}>
                            {t("rewards.points_required_label")} {renderSortingIcon("pointsUsed")}
                          </th>
                          <th className="sort" onClick={() => handleSortByColumn("redeemedAt")}>
                            {t("table.created")} {renderSortingIcon("redeemedAt")}
                          </th>
                          <th className="sort" onClick={() => handleSortByColumn("status")}>
                            {t("table.status")} {renderSortingIcon("status")}
                          </th>
                          <th>{t("table.action")}</th>
                        </tr>
                      </thead>

                      <tbody>
                        {redemptions.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="text-center text-muted py-5">
                              {t("redemptions.empty")}
                            </td>
                          </tr>
                        ) : (
                          redemptions.map((item, index) => (
                            <tr key={item.uuid}>
                              <td>
                                {pagination.perPage * (pagination.currentPage - 1) + (index + 1)}
                              </td>
                              <td className="fw-medium">{item.reward?.name || "Reward"}</td>
                              <td>
                                <StatusBadge tone="info" label={item.reward?.rewardType || "-"} />
                              </td>
                              <td>
                                <Badge bg="warning" text="dark">
                                  -{item.pointsUsed ?? 0} pts
                                </Badge>
                              </td>
                              <td className="text-muted">
                                {formatDisplayDate(item.redeemedAt)}
                              </td>
                              <td>
                                <StatusBadge status={item.status} />
                              </td>
                              <td>
                                <ActionIconButton
                                  tooltip={t("tooltip.view")}
                                  variant="info"
                                  className="btn-soft-info"
                                  icon="ri-eye-fill"
                                  onClick={() => openDetails(item.uuid)}
                                />
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </Table>

                    <Pagination
                      totalPages={pagination.totalPages}
                      page={page}
                      handlePageClick={handlePageClick}
                    />
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          <Modal show={!!selectedRedemption} onHide={() => setSelectedRedemption(null)} centered>
            <Modal.Header closeButton>
              <Modal.Title className="fs-6 fw-bold">{t("redemptions.details_title")}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              {modalLoading ? (
                <div className="text-center py-4">
                  <Spinner animation="border" size="sm" />
                </div>
              ) : selectedRedemption ? (
                <Table bordered size="sm" className="mb-0">
                  <tbody>
                    <tr>
                      <th style={{ width: "38%" }}>Reward</th>
                      <td>{selectedRedemption.reward?.name || "-"}</td>
                    </tr>
                    <tr>
                      <th>Reward Type</th>
                      <td className="text-uppercase">
                        {selectedRedemption.reward?.rewardType || "-"}
                      </td>
                    </tr>
                    <tr>
                      <th>Points Used</th>
                      <td>
                        <Badge bg="warning" text="dark">
                          -{selectedRedemption.pointsUsed ?? 0} pts
                        </Badge>
                      </td>
                    </tr>
                    <tr>
                      <th>Redeemed At</th>
                      <td>{formatDisplayDate(selectedRedemption.redeemedAt)}</td>
                    </tr>
                    <tr>
                      <th>Expiry Date</th>
                      <td>
                        {selectedRedemption.reward?.expiryDate
                          ? formatDisplayDate(selectedRedemption.reward.expiryDate)
                          : "No expiry"}
                      </td>
                    </tr>
                    <tr>
                      <th>Status</th>
                      <td className="text-uppercase">{selectedRedemption.status || "-"}</td>
                    </tr>
                    <tr>
                      <th>Description</th>
                      <td>{selectedRedemption.reward?.description || "N/A"}</td>
                    </tr>
                  </tbody>
                </Table>
              ) : null}
            </Modal.Body>
            <Modal.Footer>
              <Button size="sm" variant="secondary" onClick={() => setSelectedRedemption(null)}>
                {t("button.close")}
              </Button>
            </Modal.Footer>
          </Modal>
        </>
      )}
    </LayoutWrapper>
  );
};

export default Redemptions;
