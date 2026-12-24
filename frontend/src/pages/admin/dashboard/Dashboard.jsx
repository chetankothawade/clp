import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Col, Row, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";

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
  const { t } = useTranslation();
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
      toast.error(error?.response?.data?.message || t("dashboard.admin.load_failed"));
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
      .getAdminSummary({ signal: controller.signal })
      .then((data) => {
        setSummary(data);
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || t("dashboard.admin.load_failed"));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [t]);

  const kpiCards = useMemo(
    () => [
      {
        label: t("dashboard.admin.total_users"),
        value: summary.kpis.totalUsers,
        hint: t("dashboard.admin.total_users_hint"),
        variant: "primary",
        icon: "ri-team-line",
        to: "/admin/user",
      },
      {
        label: t("dashboard.admin.navigation_modules"),
        value: summary.kpis.totalModules,
        hint: t("dashboard.admin.navigation_modules_hint"),
        variant: "info",
        icon: "ri-apps-2-line",
        to: "/admin/module",
      },
      {
        label: t("dashboard.admin.catalog_products"),
        value: summary.kpis.totalProducts,
        hint: t("dashboard.admin.catalog_products_hint"),
        variant: "success",
        icon: "ri-shopping-bag-3-line",
        to: "/admin/products",
      },
      {
        label: t("dashboard.admin.loyalty_rewards"),
        value: summary.kpis.totalRewards,
        hint: t("dashboard.admin.loyalty_rewards_hint"),
        variant: "warning",
        icon: "ri-gift-line",
        to: "/admin/rewards",
      },
    ],
    [summary.kpis, t]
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
              <h4 className="mb-1">{t("dashboard.admin.title")}</h4>
              <div className="text-muted small">
                {t("dashboard.admin.welcome", { name: authUserName })}
              </div>
            </div>

            <div className="d-flex align-items-center gap-2">
              {authUserRole === "super_admin" && (
                <Button as={Link} to="/admin/module/permission/role" size="sm" variant="outline-secondary">
                  {t("dashboard.admin.role_access")}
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

      <Row className="g-3">
        <Col xl={7}>
          <Card className="shadow-sm h-100">
            <Card.Header className="d-flex align-items-center justify-content-between">
              <h5 className="mb-0">{t("dashboard.admin.recent_users")}</h5>
              <Button as={Link} to="/admin/user" size="sm" className="btn-soft-primary">
                {t("button.view_all")}
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>{t("table.name")}</th>
                      <th>{t("table.email")}</th>
                      <th>{t("table.role")}</th>
                      <th>{t("table.status")}</th>
                      <th>{t("table.created")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recentUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="text-center text-muted py-4">
                          {t("dashboard.admin.no_users")}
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
              <h5 className="mb-0">{t("dashboard.admin.rewards_snapshot")}</h5>
              <Button as={Link} to="/admin/rewards" size="sm" className="btn-soft-primary">
                {t("button.view_all")}
              </Button>
            </Card.Header>
            <Card.Body className="p-0">
              <div className="table-responsive">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>{t("rewards.title")}</th>
                      <th>{t("rewards.points_required_label")}</th>
                      <th>{t("rewards.stock_label")}</th>
                      <th>{t("table.status")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recentRewards.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-4">
                          {t("dashboard.admin.no_rewards")}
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
