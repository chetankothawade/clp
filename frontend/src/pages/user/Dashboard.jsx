import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Col, Row, Table } from "react-bootstrap";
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
      },
      {
        label: "Total Purchases",
        value: s.totalPurchases,
        hint: `Total spent ${s.totalAmountSpent}`,
        variant: "primary",
        icon: "ri-shopping-bag-3-line",
      },
      {
        label: "Rewards Redeemed",
        value: s.totalRewardsRedeemed,
        hint: `${s.totalPointsRedeemed} points used`,
        variant: "info",
        icon: "ri-award-line",
      },
      {
        label: "Available Rewards",
        value: dashboard.availableRewards,
        hint: "Rewards ready to redeem",
        variant: "warning",
        icon: "ri-gift-line",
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
            <Button
              size="sm"
              variant="primary"
              disabled={refreshing}
              onClick={() => {
                setRefreshing(true);
                loadDashboard({ silent: true });
              }}
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </Button>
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

      <Row className="g-3">
        <Col xl={7}>
          <Card className="shadow-sm h-100">
            <Card.Header>
              <h5 className="mb-0">Recent Purchases</h5>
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
                          No purchases yet.
                        </td>
                      </tr>
                    ) : (
                      dashboard.recentPurchases.map((item) => (
                        <tr key={item.purchaseUuid}>
                          <td className="fw-medium">{item.productName}</td>
                          <td>{item.itemType}</td>
                          <td>{item.quantity}</td>
                          <td>{item.amount}</td>
                          <td>
                            <Badge bg="success">+{item.pointsEarned}</Badge>
                          </td>
                          <td className="text-muted small">{formatDisplayDate(item.purchaseDate)}</td>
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
            <Card.Header>
              <h5 className="mb-0">Recent Redemptions</h5>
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
                          <td className="text-muted small">{formatDisplayDate(item.redeemedAt)}</td>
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
