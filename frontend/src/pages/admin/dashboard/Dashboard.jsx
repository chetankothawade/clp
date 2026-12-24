import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Form,
  ListGroup,
  ProgressBar,
  Row,
  Table,
} from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import SimpleBar from "simplebar-react";
import CountUp from "react-countup";

import LayoutWrapper from "../components/LayoutWrapper";
import { DashboardSkeleton } from "../../../components/Skeleton";
import dashboardService from "../../../services/dashboardService";


const StatCount = React.memo(({ value }) => (
  <CountUp start={0} end={Number(value)} duration={1.2} />
));


const STATUS_BADGE = {
  draft: "secondary",
  configured: "warning",
  sent: "info",
  completed: "success",
  expired: "danger",
  pending: "secondary",
  viewed: "warning",
  signed: "success",
};

const PRIORITY_BADGE = {
  low: "secondary",
  medium: "warning",
  high: "danger",
};

const ACTIVITY_BADGE = {
  document_created: "secondary",
  document_sent: "info",
  document_completed: "success",
  signer_viewed: "warning",
  viewer_viewed: "primary",
  signer_signed: "success",
  mail_sent: "primary",
  mail_failed: "danger",
};

const EMPTY_DASHBOARD = {
  meta: {
    window_days: 30,
    generated_at: null,
    scope: "owned_documents",
  },
  kpis: {
    total_documents: 0,
    draft_documents: 0,
    sent_documents: 0,
    completed_documents: 0,
    expired_documents: 0,
    total_recipients: 0,
    total_signers: 0,
    total_viewers: 0,
    pending_recipients: 0,
    pending_signers: 0,
    pending_viewers: 0,
    reviewed_viewers: 0,
    average_signing_time_hours: 0,
  },
  status_breakdown: [],
  mail_activity: {
    window_sent: 0,
    window_pending: 0,
    invitation_sent: 0,
    otp_sent: 0,
    access_code_sent: 0,
    failed: 0,
    activity_events: 0,
  },
  auth_performance: [],
  recent_activity: [],
  attention_required: [],
  recent_documents: [],
};

const formatDateTime = (value) => {
  if (!value) return "-";

  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
};

const formatRelative = (value) => {
  if (!value) return "-";

  const diffMs = new Date(value).getTime() - Date.now();
  const diffMinutes = Math.round(diffMs / 60000);
  const absMinutes = Math.abs(diffMinutes);

  if (absMinutes < 1) return "just now";
  if (absMinutes < 60) return diffMinutes > 0 ? `in ${absMinutes} min` : `${absMinutes} min ago`;

  const hours = Math.round(absMinutes / 60);
  if (hours < 24) return diffMinutes > 0 ? `in ${hours} hr` : `${hours} hr ago`;

  const days = Math.round(hours / 24);
  return diffMinutes > 0 ? `in ${days} day${days > 1 ? "s" : ""}` : `${days} day${days > 1 ? "s" : ""} ago`;
};

const MetricCard = ({ label, value, hint, variant = "primary", icon }) => (
  <Card className="shadow-sm card-animate mb-0">
    <Card.Body>
      <div className="d-flex justify-content-between align-items-start">
        <div>
          <Card.Title className="text-uppercase fw-medium text-muted mb-0">
            {label}
          </Card.Title>
          <h3 className="mb-1 mt-2"><StatCount value={value} /></h3>
          <div className="small text-muted">{hint}</div>
        </div>

        <div className="avatar-sm flex-shrink-0">
          <span className="avatar-title bg-light rounded fs-3">
            <i className={`${icon} text-${variant}`} />
          </span>
        </div>

      </div>
    </Card.Body>
  </Card>
);


const Dashboard = () => {
  const navigate = useNavigate();
  // Core dashboard state for loading, refresh, filters, and API payload.
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [days, setDays] = useState(30);
  const [summary, setSummary] = useState(EMPTY_DASHBOARD);

  // Shared dashboard fetch used by initial load, manual refresh, and polling.
  const loadDashboard = useCallback(
    async ({ silent = false, signal } = {}) => {
      try {
        const response = await dashboardService.getSummary({ days }, { signal });
        setSummary(response?.data?.data || EMPTY_DASHBOARD);
      } catch (error) {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || "Failed to load dashboard summary");
      } finally {
        if (!signal?.aborted) {
          if (silent) {
            setRefreshing(false);
          } else {
            setLoading(false);
          }
        }
      }
    },
    [days]
  );

  useEffect(() => {
    const controller = new AbortController();
    dashboardService
      .getSummary({ days }, { signal: controller.signal })
      .then((response) => {
        setSummary(response?.data?.data || EMPTY_DASHBOARD);
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error?.response?.data?.message || "Failed to load dashboard summary");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [days]);

  // Light polling keeps the admin view current without a full page reload.
  useEffect(() => {
    let controller = null;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      controller?.abort();
      controller = new AbortController();
      loadDashboard({ silent: true, signal: controller.signal });
    }, 30000);

    return () => {
      window.clearInterval(timer);
      controller?.abort();
    };
  }, [loadDashboard]);

  const kpiCards = useMemo(
    () => [
      {
        label: "Total Documents",
        value: summary.kpis.total_documents,
        hint: "Current tracked documents",
        variant: "primary",
        icon: "ri-file-list-3-line",
      },
      {
        label: "Drafts",
        value: summary.kpis.draft_documents,
        hint: "Not sent yet",
        variant: "secondary",
        icon: "ri-draft-line",
      },
      {
        label: "Sent",
        value: summary.kpis.sent_documents,
        hint: "Out for recipient action",
        variant: "info",
        icon: "ri-mail-send-line",
      },
      {
        label: "Completed",
        value: summary.kpis.completed_documents,
        hint: "All signer steps completed",
        variant: "success",
        icon: "ri-checkbox-circle-line",
      },
      {
        label: "Expired",
        value: summary.kpis.expired_documents,
        hint: "Need follow-up or resend",
        variant: "danger",
        icon: "ri-error-warning-line",
      },
      {
        label: "Pending Recipients",
        value: summary.kpis.pending_recipients,
        hint: `${summary.kpis.pending_signers} signers, ${summary.kpis.pending_viewers} viewers`,
        variant: "warning",
        icon: "ri-user-follow-line",
      },
      {
        label: "Recipient Mix",
        value: summary.kpis.total_recipients,
        hint: `${summary.kpis.total_signers} signers, ${summary.kpis.total_viewers} viewers`,
        variant: "primary",
        icon: "ri-team-line",
      },
      {
        label: "Viewer Reviews",
        value: summary.kpis.reviewed_viewers,
        hint: `Avg sign time ${summary.kpis.average_signing_time_hours} hrs`,
        variant: "primary",
        icon: "ri-eye-line",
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
      {/* Dashboard header and time-range controls */}
      <Row>
        <Col>
          <div className="page-title-box d-flex align-items-center justify-content-between">
            <div>
              <h4 className="mb-1">Dashboard</h4>
              <div className="text-muted small">
                Real-time admin overview for documents, signer progress, viewer reviews, and delivery activity.
              </div>
            </div>
            <div className="d-flex align-items-center gap-2">
              <Form.Select
                size="sm"
                value={days}
                onChange={(event) => setDays(Number(event.target.value))}
                style={{ width: 140 }}
              >
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </Form.Select>
              <Button
                variant="soft-primary"
                className="btn btn-soft-primary"
                size="sm"
                onClick={() => loadDashboard({ silent: true })}
                disabled={refreshing}
              >
                <i className={`ri-refresh-line me-1 ${refreshing ? "spin" : ""}`} />
                Refresh
              </Button>
            </div>
          </div>
        </Col>
      </Row>

      {/* KPI summary cards */}
      <Row className="g-3 mb-3">
        {kpiCards.map((card) => (
          <Col xl={3} md={6} key={card.label}>
            <MetricCard {...card} />
          </Col>
        ))}
      </Row>

      {/* Status distribution, auth performance, and mail delivery summary */}
      <Row className="g-3 mb-3">
        <Col xl={5}>
          <Card className="shadow-sm h-100">
            <Card.Body>
              {/* Document status breakdown */}
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div>
                  <h5 className="mb-1">Document Status</h5>
                  <div className="small text-muted">Current distribution across all tracked documents</div>
                </div>
                <Badge bg="light" text="dark">
                  {summary.kpis.total_documents} total
                </Badge>
              </div>

              <div className="d-flex flex-column gap-3">
                {summary.status_breakdown.map((item) => (
                  <div key={item.key}>
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <div className="d-flex align-items-center gap-2">
                        <span className={`badge bg-${item.color}`} style={{ width: 10, height: 10, padding: 0 }} />
                        <span>{item.label}</span>
                      </div>
                      <div className="small text-muted">
                        {item.count} documents · {item.percentage}%
                      </div>
                    </div>
                    <ProgressBar className="animated-progress custom-progress" now={item.percentage} variant={item.color} />
                  </div>
                ))}
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col xl={4}>
          <Card className="shadow-sm h-100">
            <Card.Body>
              {/* Authentication performance by verification method */}
              <div className="mb-2">
                <h5 className="mb-1">Authentication Performance</h5>
                  <div className="small text-muted">Signer-only pending vs signed by verification method</div>
              </div>
                <SimpleBar
                  autoHide={false}
                  style={{ maxHeight: 350 }}
                  scrollableNodeProps={{ className: "pe-3" }}
                >
                  <div className="table-responsive">
                    <Table hover className="align-middle mb-0" style={{ minWidth: 520 }}>
                      <thead className="table-light">
                        <tr>
                          <th>Method</th>
                          <th>Total</th>
                          <th>Signed</th>
                          <th>Pending</th>
                          <th>Rate</th>
                        </tr>
                      </thead>
                      <tbody>
                        {summary.auth_performance.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center text-muted py-4">
                              No signer authentication data available.
                            </td>
                          </tr>
                        ) : (
                          summary.auth_performance.map((item) => (
                            <tr key={item.key}>
                              <td>{item.label}</td>
                              <td>{item.count}</td>
                              <td className="text-success fw-semibold">{item.signed}</td>
                              <td className="text-warning fw-semibold">{item.pending}</td>
                              <td style={{ minWidth: 130 }}>
                                <div className="small fw-semibold mb-1">{item.completion_rate}%</div>
                                <ProgressBar now={item.completion_rate} variant="success" style={{ height: 6 }} />
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </Table>
                  </div>
                </SimpleBar>
            </Card.Body>
          </Card>
        </Col>

        <Col xl={3}>
          <Card className="shadow-sm h-100">
            <Card.Body>
              {/* Mail activity counts for the selected window */}
              <div className="mb-2">
                <h5 className="mb-1">Mail Delivery Activity</h5>
                <div className="small text-muted">Tracked over the last {summary.meta.window_days} days</div>
              </div>

              <div className="d-flex flex-column gap-3">
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted">Sent</span>
                  <Badge bg="success">{summary.mail_activity.window_sent}</Badge>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted">Queued / Pending</span>
                  <Badge bg="warning">{summary.mail_activity.window_pending}</Badge>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted">Invitations</span>
                  <span className="fw-semibold">{summary.mail_activity.invitation_sent}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted">OTP mails</span>
                  <span className="fw-semibold">{summary.mail_activity.otp_sent}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted">Access code mails</span>
                  <span className="fw-semibold">{summary.mail_activity.access_code_sent}</span>
                </div>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="text-muted">Failed attempts</span>
                  <Badge bg={summary.mail_activity.failed > 0 ? "danger" : "light"} text={summary.mail_activity.failed > 0 ? undefined : "dark"}>
                    {summary.mail_activity.failed}
                  </Badge>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Activity feed and documents needing follow-up */}
      <Row className="g-3 mb-3">
        <Col xl={4}>
          <Card className="shadow-sm h-100">
            <Card.Body>
              {/* Recent timeline of document, signer, and mail events */}
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div>
                  <h5 className="mb-1">Recent Activity</h5>
                  <div className="small text-muted">Latest document, signer, viewer, and mail events</div>
                </div>
                <Badge bg="light" text="dark">
                  Auto-refresh 30s
                </Badge>
              </div>

              {summary.recent_activity.length === 0 ? (
                <div className="text-center text-muted py-4">
                  <i className="ri-inbox-line fs-3"></i>
                  <div>No activity</div>
                </div>

              ) : (
                <SimpleBar style={{ maxHeight: 420 }}>
                  <ListGroup variant="flush">
                    {summary.recent_activity.map((item, index) => (
                      <ListGroup.Item key={`${item.type}-${item.at}-${index}`} className="px-0">
                        <div className="d-flex justify-content-between align-items-start gap-3">
                          <div>
                            <div className="d-flex align-items-center gap-2 mb-1">
                              <Badge bg={ACTIVITY_BADGE[item.type] || "secondary"}>{item.title}</Badge>
                              {item.document_uuid && (
                                <Link to={`/document/view/${item.document_uuid}`} className="small text-decoration-none">
                                  View
                                </Link>
                              )}
                            </div>
                            <div className="small">{item.description}</div>
                          </div>
                          <div className="small text-muted text-nowrap">{formatRelative(item.at)}</div>
                        </div>
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                </SimpleBar>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col xl={8}>
          <Card className="shadow-sm h-100">
            <Card.Body>
              {/* Action queue for recipients and documents needing attention */} 
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div>
                  <h5 className="mb-1">Attention Required</h5>
                  <div className="small text-muted">Recipients or documents likely to need follow-up now</div>
                </div>
                <Button as={Link} to="/document" size="sm" className="btn btn-soft-primary">
                  View documents
                </Button>
              </div>

              <SimpleBar autoHide={false} style={{ maxHeight: 420 }}>
                <div className="table-responsive">
                  <Table hover className="align-middle mb-0" >
                    <thead className="table-light">
                      <tr>
                        <th>Document</th>
                        <th>Recipient</th>
                        <th>Role</th>
                        <th>Issue</th>
                        <th>Status</th>
                        <th>Expires</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.attention_required.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center text-muted py-4">
                            No urgent items right now.
                          </td>
                        </tr>
                      ) : (
                        summary.attention_required.map((item, index) => (
                          <tr key={`${item.document_uuid}-${item.signer_email}-${index}`}>
                            <td>
                              <Link to={`/document/view/${item.document_uuid}`} className="fw-semibold text-decoration-none">
                                {item.document_title}
                              </Link>
                            </td>
                            <td>
                              <div>{item.signer_name}</div>
                              <div className="small text-muted">{item.signer_email}</div>
                            </td>
                            <td>
                              <Badge className="text-capitalize" bg={item.recipient_role === "viewer" ? "primary" : "warning"}>
                                {item.recipient_role || "signer"}
                              </Badge>
                            </td>
                            <td>
                              <div className="d-flex align-items-center gap-2">
                                <Badge className="text-capitalize" bg={PRIORITY_BADGE[item.priority] || "secondary"}>{item.priority}</Badge>
                              </div>
                               <span className="small mt-1">{item.issue}</span>
                              <div className="small text-muted mt-1">{item.auth_type}</div>
                            </td>
                            <td>
                              <Badge className="text-capitalize" bg={STATUS_BADGE[item.document_status] || "secondary"}>
                                {item.document_status}
                              </Badge>
                            </td>
                            <td className="small text-muted">
                              {item.expiry_at ? `${formatDateTime(item.expiry_at)} (${formatRelative(item.expiry_at)})` : "-"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </Table>
                </div>
              </SimpleBar>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Latest document progress table */}
      <Row className="g-3">
        <Col xl={12}>
          <Card className="shadow-sm">
            <Card.Body>
              {/* Snapshot of recent documents and signer progress */}
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div>
                  <h5 className="mb-1">Recent Documents</h5>
                  <div className="small text-muted mb-3">Latest documents with signer and viewer progress</div>
                </div>
                <div className="small text-muted">
                  Updated {formatRelative(summary.meta.generated_at)}
                </div>
              </div>

              <div className="table-responsive table-card">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Document</th>
                      <th>Status</th>
                      <th>Recipients</th>
                      <th>Signers</th>
                      <th>Viewers</th>
                      <th>Pending Signers</th>
                      <th>Signed</th>
                      <th>Reviewed</th>
                      <th>Last Activity</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.recent_documents.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="text-center text-muted py-4">
                          No documents found.
                        </td>
                      </tr>
                    ) : (
                      summary.recent_documents.map((item) => (
                        <tr key={item.uuid}>
                          <td>
                            <Link to={`/document/view/${item.uuid}`} className="fw-semibold text-decoration-none">
                              {item.document_title}
                            </Link>
                          </td>
                          <td>
                            <Badge className="text-capitalize" bg={STATUS_BADGE[item.status] || "secondary"}>{item.status}</Badge>
                          </td>
                          <td>{item.recipients_count}</td>
                          <td>{item.signers_count}</td>
                          <td>{item.viewers_count}</td>
                          <td className="text-warning fw-semibold">{item.pending_signers_count}</td>
                          <td className="text-success fw-semibold">{item.signed_signers_count}</td>
                          <td className="text-primary fw-semibold">{item.reviewed_viewers_count}</td>
                          <td className="small text-muted">{formatDateTime(item.last_activity_at)}</td>
                          <td>
                            <div className="d-flex gap-2">
                              <Button
                                as={Link}
                                to={`/document/view/${item.uuid}`}
                                size="sm"
                                className="btn btn-soft-success"
                              >
                                <i className="ri-eye-2-fill" />
                              </Button>
                              {item.can_edit && (
                                <Button
                                  size="sm"
                                  className="btn btn-soft-warning"
                                  onClick={() => navigate(`/document/edit/${item.uuid}`)}
                                >
                                  <i className="ri-pencil-line" />
                                </Button>
                              )}
                            </div>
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
