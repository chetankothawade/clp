import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Col, Row, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import LayoutWrapper from "../admin/components/LayoutWrapper";
import { DashboardSkeleton } from "../../components/Skeleton";
import { MetricCard } from "../../components/DashboardWidgets";
import { formatDisplayDate } from "../../utils/helpers";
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

const formatCurrency = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? `₹${num.toFixed(2)}` : "₹0.00";
};

const UserDashboard = () => {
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
      toast.error(error?.response?.data?.message || "Failed to load loyalty overview");
    } finally {
      if (!signal?.aborted) {
        if (silent) {
          setRefreshing(false);
        } else {
          setLoading(false);
        }
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    dashboardService
      .getCustomerSummary({ signal: controller.signal })
      .then((response) => {
        setDashboard(response?.data?.data || EMPTY_CUSTOMER_DASHBOARD);
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || "Failed to load loyalty overview");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const kpiCards = useMemo(() => {
    const s = dashboard.summary || EMPTY_CUSTOMER_DASHBOARD.summary;
    return [
      {
        label: "Available Points",
        value: s.availablePoints,
        hint: `${s.totalPointsEarned} earned / ${s.totalPointsRedeemed} redeemed`,
        variant: "success",
        icon: "ri-coin-line",
        to: "/rewards",
      },
      {
        label: "Total Purchases",
        value: s.totalPurchases,
        hint: `Total spent ${formatCurrency(s.totalAmountSpent)}`,
        variant: "primary",
        icon: "ri-shopping-bag-3-line",
        to: "/purchases",
      },
      {
        label: "Rewards Redeemed",
        value: s.totalRewardsRedeemed,
        hint: `${s.totalPointsRedeemed} points used`,
        variant: "info",
        icon: "ri-award-line",
        to: "/redemptions",
      },
      {
        label: "Available Rewards",
        value: dashboard.availableRewards,
        hint: "Rewards ready to redeem",
        variant: "warning",
        icon: "ri-gift-line",
        to: "/rewards",
      },
    ];
  }, [dashboard.availableRewards, dashboard.summary]);

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="mt-3">
          <DashboardSkeleton />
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
              <h4 className="mb-1">Loyalty Dashboard</h4>
              <div className="text-muted small">
                Welcome back, {authUserName}. Track your points, purchases, and rewards.
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              <Button as={Link} to="/purchases" size="sm" variant="outline-primary">
                <i className="ri-add-line me-1" />
                Earn Points
              </Button>
              <Button as={Link} to="/rewards" size="sm" className="nack-btn-brand">
                <i className="ri-gift-line me-1" />
                Redeem Rewards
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
                {refreshing ? "Refreshing..." : "Refresh"}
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
              <h5 className="mb-0">Recent Purchases</h5>
              <Button as={Link} to="/purchases" size="sm" className="btn-soft-primary">
                View All
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Qty</th>
                      <th>Amount</th>
                      <th>Points</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.recentPurchases.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center text-muted py-4">
                          No purchases yet. Record a purchase to start earning points!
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
              <h5 className="mb-0">Recent Redemptions</h5>
              <Button as={Link} to="/redemptions" size="sm" className="btn-soft-primary">
                View All
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Reward</th>
                      <th>Type</th>
                      <th>Points Used</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.recentRedemptions.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-4">
                          No redemptions yet.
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
              <h5 className="mb-0">Points Earned by Category</h5>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Item Classification</th>
                      <th>Purchases</th>
                      <th>Spent</th>
                      <th>Points Earned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.pointsByItemType.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-4">
                          No category activity yet.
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
              <h5 className="mb-0">Redemption Summary by Reward Type</h5>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Reward Type</th>
                      <th>Redemptions</th>
                      <th>Points Used</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.redemptionsByType.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="text-center text-muted py-4">
                          No reward redemptions yet.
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
