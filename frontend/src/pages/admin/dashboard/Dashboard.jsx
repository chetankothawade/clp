import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Col, Row, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import LayoutWrapper from "../components/LayoutWrapper";
import { DashboardSkeleton } from "../../../components/Skeleton";
import { MetricCard } from "../../../components/DashboardWidgets";
import { formatDisplayDate } from "../../../utils/helpers";
import dashboardService from "../../../services/dashboardService";
import { useAuthContext } from "../../../redux/hooks/useAuthContext";

const EMPTY_ADMIN_SUMMARY = {
  kpis: {
    totalUsers: 0,
    totalModules: 0,
    totalProducts: 0,
    totalRewards: 0,
  },
  recentUsers: [],
  recentRewards: [],
};

const Dashboard = () => {
  const { authUserName, authUserRole } = useAuthContext();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState(EMPTY_ADMIN_SUMMARY);

  const loadSummary = useCallback(async ({ silent = false, signal } = {}) => {
    try {
      const data = await dashboardService.getAdminSummary({ signal });
      setSummary(data);
    } catch (error) {
      if (error?.code === "ERR_CANCELED") return;
      toast.error(error?.response?.data?.message || "Failed to load admin overview");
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
      .getAdminSummary({ signal: controller.signal })
      .then((data) => {
        setSummary(data);
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || "Failed to load admin overview");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const kpiCards = useMemo(
    () => [
      {
        label: "Total Users",
        value: summary.kpis.totalUsers,
        hint: "Registered customer & admin accounts",
        variant: "primary",
        icon: "ri-team-line",
        to: "/admin/user",
      },
      {
        label: "Navigation Modules",
        value: summary.kpis.totalModules,
        hint: "Configured portal modules",
        variant: "info",
        icon: "ri-apps-2-line",
        to: "/admin/module",
      },
      {
        label: "Catalog Products",
        value: summary.kpis.totalProducts,
        hint: "Active & inactive loyalty products",
        variant: "success",
        icon: "ri-shopping-bag-3-line",
        to: "/admin/products",
      },
      {
        label: "Loyalty Rewards",
        value: summary.kpis.totalRewards,
        hint: "Configured redemption rewards",
        variant: "warning",
        icon: "ri-gift-line",
        to: "/admin/rewards",
      },
    ],
    [summary.kpis]
  );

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
              <h4 className="mb-1">Admin Dashboard</h4>
              <div className="text-muted small">
                Welcome back, {authUserName}. Customer Loyalty Program overview.
              </div>
            </div>

            <div className="d-flex align-items-center gap-2">
              {authUserRole === "super_admin" && (
                <Button as={Link} to="/admin/module/permission/role" size="sm" variant="outline-secondary">
                  Role Access
                </Button>
              )}
              <Button
                size="sm"
                variant="primary"
                disabled={refreshing}
                onClick={() => {
                  setRefreshing(true);
                  loadSummary({ silent: true });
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

      <Row className="g-3">
        <Col xl={7}>
          <Card className="shadow-sm h-100">
            <Card.Header className="d-flex align-items-center justify-content-between">
              <h5 className="mb-0">Recent Users</h5>
              <Button as={Link} to="/admin/user" size="sm" className="btn-soft-primary">
                View All
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recentUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-muted py-4">
                          No users found.
                        </td>
                      </tr>
                    ) : (
                      summary.recentUsers.map((user) => (
                        <tr key={user.uuid}>
                          <td className="fw-medium">
                            <Link
                              to={`/admin/user/view/${user.uuid}`}
                              className="text-decoration-none"
                            >
                              {user.name}
                            </Link>
                          </td>
                          <td className="text-muted">{user.email}</td>
                          <td className="text-uppercase small">{user.role}</td>
                          <td>
                            <Badge bg={user.status === "active" ? "success" : "secondary"}>
                              {user.status}
                            </Badge>
                          </td>
                          <td className="text-muted small">
                            {formatDisplayDate(user.createdAt || user.created_at)}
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
              <h5 className="mb-0">Rewards Catalog Snapshot</h5>
              <Button as={Link} to="/admin/rewards" size="sm" className="btn-soft-primary">
                View All
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Reward</th>
                      <th>Points</th>
                      <th>Stock</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recentRewards.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-4">
                          No rewards available.
                        </td>
                      </tr>
                    ) : (
                      summary.recentRewards.map((reward) => (
                        <tr key={reward.uuid}>
                          <td className="fw-medium">{reward.name}</td>
                          <td>{reward.pointsRequired ?? reward.points_required ?? 0}</td>
                          <td>{reward.stock ?? 0}</td>
                          <td>
                            <Badge bg={reward.status === "active" ? "success" : "secondary"}>
                              {reward.status}
                            </Badge>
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

export default Dashboard;
