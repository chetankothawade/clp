import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Col, Row, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

import LayoutWrapper from "../admin/components/LayoutWrapper";
import { DashboardSkeleton } from "../../components/Skeleton";
import { MetricCard } from "../../components/DashboardWidgets";
import { formatCurrency, formatDisplayDate } from "../../utils/helpers";
import dashboardService from "../../services/dashboardService";
import { useAuthContext } from "../../redux/hooks/useAuthContext";

const EMPTY_CUSTOMER_DASHBOARD = {
  summary: {
    totalPurchases: 0,
    totalAmountSpent: 0,
    totalPointsEarned: 0,
    totalRewardsRedeemed: 0,
    totalPointsRedeemed: 0,
    availablePoints: 0,
  },
  pointsByItemType: [],
  redemptionsByType: [],
  recentPurchases: [],
  recentRedemptions: [],
  availableRewards: 0,
};

const UserDashboard = () => {
  const { t } = useTranslation();
  const { authUserName } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dashboard, setDashboard] = useState(EMPTY_CUSTOMER_DASHBOARD);

  const loadDashboard = useCallback(async ({ silent = false, signal } = {}) => {
    try {
      const response = await dashboardService.getCustomerSummary({ signal });
      setDashboard(response?.data?.data || EMPTY_CUSTOMER_DASHBOARD);
    } catch (error) {
      if (error?.code === "ERR_CANCELED") return;
      toast.error(error?.response?.data?.message || t("dashboard.user.load_failed"));
    } finally {
      if (!signal?.aborted) {
        if (silent) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    }
  }, [t]);

  useEffect(() => {
    const controller = new AbortController();
    dashboardService
      .getCustomerSummary({ signal: controller.signal })
      .then((response) => {
        setDashboard(response?.data?.data || EMPTY_CUSTOMER_DASHBOARD);
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || t("dashboard.user.load_failed"));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [t]);

  const kpiCards = useMemo(() => {
    const s = dashboard.summary || EMPTY_CUSTOMER_DASHBOARD.summary;
    return [
      {
        label: t("dashboard.user.available_points"),
        value: s.availablePoints,
        hint: t("dashboard.user.available_points_hint", {
          earned: s.totalPointsEarned,
          redeemed: s.totalPointsRedeemed,
        }),
        variant: "success",
        icon: "ri-coin-line",
        to: "/rewards",
      },
      {
        label: t("dashboard.user.total_purchases"),
        value: s.totalPurchases,
        hint: t("dashboard.user.total_spent_hint", {
          amount: formatCurrency(s.totalAmountSpent),
        }),
        variant: "primary",
        icon: "ri-shopping-bag-3-line",
        to: "/purchases",
      },
      {
        label: t("dashboard.user.rewards_redeemed"),
        value: s.totalRewardsRedeemed,
        hint: t("dashboard.user.points_used_hint", { points: s.totalPointsRedeemed }),
        variant: "info",
        icon: "ri-award-line",
        to: "/redemptions",
      },
      {
        label: t("dashboard.user.available_rewards"),
        value: dashboard.availableRewards,
        hint: t("dashboard.user.ready_to_redeem"),
        variant: "warning",
        icon: "ri-gift-line",
        to: "/rewards",
      },
    ];
  }, [dashboard.availableRewards, dashboard.summary, t]);

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="mt-3">
          <DashboardSkeleton variant="customer" />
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
              <h4 className="mb-1">{t("dashboard.user.title")}</h4>
              <div className="text-muted small">
                {t("dashboard.user.welcome", { name: authUserName })}
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <Button as={Link} to="/purchases" size="sm" variant="outline-primary">
                <i className="ri-add-line me-1" />
                {t("dashboard.user.earn_points")}
              </Button>
              <Button as={Link} to="/rewards" size="sm" className="nack-btn-brand">
                <i className="ri-gift-line me-1" />
                {t("dashboard.user.redeem_rewards")}
              </Button>
              <Button
                size="sm"
                variant="outline-secondary"
                disabled={refreshing}
                onClick={() => {
                  setRefreshing(true);
                  loadDashboard({ silent: true });
                }}
              >
                {refreshing ? t("button.refreshing") : t("button.refresh")}
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      <Row className="g-3 mb-4">
        {kpiCards.map((card) => (
          <Col key={card.label} xs={12} sm={6} xl={3}>
            <MetricCard {...card} />
          </Col>
        ))}
      </Row>

      <Row className="g-3 mb-4">
        <Col xl={7}>
          <Card className="shadow-sm h-100">
            <Card.Header className="d-flex align-items-center justify-content-between">
              <h5 className="mb-0">{t("dashboard.user.recent_purchases")}</h5>
              <Button as={Link} to="/purchases" size="sm" className="btn-soft-primary">
                {t("button.view_all")}
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>{t("purchases.product_label")}</th>
                      <th>{t("products.category_label")}</th>
                      <th>{t("purchases.quantity_label")}</th>
                      <th>{t("purchases.estimated_total")}</th>
                      <th>{t("purchases.points_earned")}</th>
                      <th>{t("table.created")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.recentPurchases.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center text-muted py-4">
                          {t("dashboard.user.no_purchases")}
                        </td>
                      </tr>
                    ) : (
                      dashboard.recentPurchases.map((item) => (
                        <tr key={item.purchaseUuid}>
                          <td className="fw-medium">{item.productName}</td>
                          <td>{item.itemType}</td>
                          <td>{item.quantity}</td>
                          <td>{formatCurrency(item.amount)}</td>
                          <td>
                            <Badge bg="success">+{item.pointsEarned}</Badge>
                          </td>
                          <td className="text-muted small">
                            {formatDisplayDate(item.purchaseDate)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col xl={5}>
          <Card className="shadow-sm h-100">
            <Card.Header className="d-flex align-items-center justify-content-between">
              <h5 className="mb-0">{t("dashboard.user.recent_redemptions")}</h5>
              <Button as={Link} to="/redemptions" size="sm" className="btn-soft-primary">
                {t("button.view_all")}
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>{t("rewards.title")}</th>
                      <th>{t("rewards.type_label")}</th>
                      <th>{t("rewards.points_required_label")}</th>
                      <th>{t("table.created")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.recentRedemptions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-4">
                          {t("dashboard.user.no_redemptions")}
                        </td>
                      </tr>
                    ) : (
                      dashboard.recentRedemptions.map((item) => (
                        <tr key={item.redemptionUuid}>
                          <td className="fw-medium">{item.rewardName || "-"}</td>
                          <td className="text-capitalize">{item.rewardType || "-"}</td>
                          <td>
                            <Badge bg="warning" text="dark">
                              -{item.pointsUsed}
                            </Badge>
                          </td>
                          <td className="text-muted small">
                            {formatDisplayDate(item.redeemedAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row className="g-3">
        <Col lg={6}>
          <Card className="shadow-sm h-100">
            <Card.Header>
              <h5 className="mb-0">{t("dashboard.user.points_by_category")}</h5>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>{t("products.category_label")}</th>
                      <th>{t("dashboard.user.total_purchases")}</th>
                      <th>{t("purchases.estimated_total")}</th>
                      <th>{t("purchases.points_earned")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.pointsByItemType.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-4">
                          {t("dashboard.user.no_category_activity")}
                        </td>
                      </tr>
                    ) : (
                      dashboard.pointsByItemType.map((row) => (
                        <tr key={row.itemType}>
                          <td className="fw-medium">{row.itemType}</td>
                          <td>{row.purchaseCount}</td>
                          <td>{formatCurrency(row.totalAmountSpent)}</td>
                          <td>
                            <span className="badge badge-soft-success">
                              +{row.totalPointsEarned} pts
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="shadow-sm h-100">
            <Card.Header>
              <h5 className="mb-0">{t("dashboard.user.redemptions_by_type")}</h5>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>{t("rewards.type_label")}</th>
                      <th>{t("dashboard.user.rewards_redeemed")}</th>
                      <th>{t("rewards.points_required_label")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.redemptionsByType.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="text-center text-muted py-4">
                          {t("dashboard.user.no_redemption_activity")}
                        </td>
                      </tr>
                    ) : (
                      dashboard.redemptionsByType.map((row) => (
                        <tr key={row.rewardType}>
                          <td className="fw-medium text-uppercase">{row.rewardType}</td>
                          <td>{row.redemptionCount}</td>
                          <td>
                            <span className="badge badge-soft-warning">
                              -{row.totalPointsUsed} pts
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </LayoutWrapper>
  );
};

export default UserDashboard;
