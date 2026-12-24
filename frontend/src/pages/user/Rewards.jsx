import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Badge, Button, Card, Col, Form, Row, Spinner } from "react-bootstrap";

import LayoutWrapper from "../admin/components/LayoutWrapper";
import Pagination from "../../components/Pagination";
import { RewardsCatalogSkeleton } from "../../components/Skeleton";
import rewardService from "../../services/rewardService";
import redemptionService from "../../services/redemptionService";
import dashboardService from "../../services/dashboardService";
import useTableQueryState from "../../hooks/useTableQueryState";
import { extractPagination, isApiSuccess } from "../../utils/apiResponse";
import { formatDisplayDate } from "../../utils/helpers";

const Rewards = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [redeemingUuid, setRedeemingUuid] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [availablePoints, setAvailablePoints] = useState(0);
  const [pagination, setPagination] = useState({
    perPage: 12,
    currentPage: 1,
    totalPages: 0,
  });

  const {
    page,
    search,
    setSearch,
    debouncedSearch,
    handlePageClick,
  } = useTableQueryState({
    defaultSortField: "pointsRequired",
    defaultSortOrder: "asc",
    debounceMs: 600,
  });

  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      rewardService.list(
        { page, limit: 12, search: debouncedSearch, sortedField: "pointsRequired", sortedBy: "asc" },
        { signal: controller.signal }
      ),
      dashboardService.getCustomerSummary({ signal: controller.signal }),
    ])
      .then(([rewardsRes, summaryRes]) => {
        if (controller.signal.aborted) return;

        if (rewardsRes.status === "fulfilled" && isApiSuccess(rewardsRes.value)) {
          const list = rewardsRes.value.data?.data?.rewards || [];
          setRewards(Array.isArray(list) ? list : []);
          setPagination(extractPagination(rewardsRes.value.data));
        }

        if (summaryRes.status === "fulfilled" && isApiSuccess(summaryRes.value)) {
          const pts = summaryRes.value.data?.data?.summary?.availablePoints ?? 0;
          setAvailablePoints(Number(pts) || 0);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, debouncedSearch, reloadKey]);

  const handleRedeem = useCallback(
    async (reward) => {
      const pointsRequired = reward.pointsRequired ?? reward.points_required ?? 0;
      const confirm = await Swal.fire({
        title: t("rewards.confirm_redeem_title"),
        text: t("rewards.confirm_redeem_text", { name: reward.name, points: pointsRequired }),
        icon: "question",
        showCancelButton: true,
        confirmButtonText: t("rewards.confirm_redeem_button"),
      });

      if (!confirm.isConfirmed) return;

      setRedeemingUuid(reward.uuid);
      try {
        const response = await redemptionService.create({ reward_uuid: reward.uuid });
        if (isApiSuccess(response)) {
          toast.success(t("rewards.redeem_success", { name: reward.name }));
          setReloadKey((k) => k + 1);
        }
      } catch (error) {
        toast.error(error?.response?.data?.message || "Failed to redeem reward");
      } finally {
        setRedeemingUuid(null);
      }
    },
    [t]
  );

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="mt-3">
          <RewardsCatalogSkeleton />
        </div>
      </LayoutWrapper>
    );
  }

  return (
    <LayoutWrapper>
      <Row className="mb-3">
        <Col>
          <div className="page-title-box d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <h4 className="mb-1">{t("rewards.catalog_title")}</h4>
              <div className="text-muted small">
                {t("rewards.catalog_subtitle")}
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="badge badge-soft-success fs-6 px-3 py-2">
                <i className="ri-coin-line me-1" />
                {t("purchases.available_badge", { points: availablePoints })}
              </span>
              <Button as={Link} to="/redemptions" size="sm" variant="outline-primary">
                {t("nav.my_redemptions")}
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col sm={6} md={4}>
          <div className="search-box">
            <Form.Control
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("rewards.search_placeholder")}
            />
            <i className="ri-search-line search-icon" />
          </div>
        </Col>
      </Row>

      {rewards.length === 0 ? (
        <Card className="shadow-sm">
          <Card.Body className="text-center text-muted py-5">
            {t("rewards.catalog_empty")}
          </Card.Body>
        </Card>
      ) : (
        <Row className="g-3">
          {rewards.map((reward) => {
            const rewardType = reward.rewardType ?? reward.reward_type;
            const pointsRequired = reward.pointsRequired ?? reward.points_required ?? 0;
            const expiryDate = reward.expiryDate ?? reward.expiry_date;
            const canAfford = availablePoints >= pointsRequired;
            const deficit = pointsRequired - availablePoints;
            const isRedeeming = redeemingUuid === reward.uuid;

            return (
              <Col key={reward.uuid} xs={12} md={6} xl={4}>
                <Card className="shadow-sm h-100 d-flex flex-column">
                  <Card.Body className="d-flex flex-column">
                    <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <span className="badge badge-soft-info text-uppercase">
                        {rewardType || "Reward"}
                      </span>
                      <Badge bg="warning" text="dark">
                        {pointsRequired} pts
                      </Badge>
                    </div>

                    <h5 className="fw-semibold mb-2">{reward.name}</h5>
                    <p className="text-muted small flex-grow-1 mb-3">
                      {reward.description || "Redeem this reward with your loyalty points."}
                    </p>

                    <div className="d-flex justify-content-between text-muted small mb-3 pt-2 border-top">
                      <span>
                        <i className="ri-stack-line me-1" />
                        {t("rewards.stock_label")}: {reward.stock ?? 0}
                      </span>
                      <span>
                        <i className="ri-calendar-line me-1" />
                        {expiryDate ? formatDisplayDate(expiryDate) : t("rewards.no_expiry")}
                      </span>
                    </div>

                    <div className="d-grid">
                      <Button
                        disabled={!canAfford || isRedeeming}
                        variant={canAfford ? "primary" : "outline-secondary"}
                        className={canAfford ? "nack-btn-brand" : ""}
                        onClick={() => handleRedeem(reward)}
                      >
                        {isRedeeming ? (
                          <>
                            <Spinner animation="border" size="sm" className="me-2" />
                            {t("rewards.redeeming")}
                          </>
                        ) : canAfford ? (
                          <>
                            <i className="ri-gift-line me-1" />
                            {t("rewards.redeem_button")}
                          </>
                        ) : (
                          t("rewards.need_more_points", { count: deficit })
                        )}
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-3">
          <Pagination
            totalPages={pagination.totalPages}
            page={page}
            handlePageClick={handlePageClick}
          />
        </div>
      )}
    </LayoutWrapper>
  );
};

export default Rewards;
