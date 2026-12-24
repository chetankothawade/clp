import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import {
  Row,
  Col,
  Card,
  Form,
  Button,
  Table,
  OverlayTrigger,
  Tooltip,
} from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import Pagination from "../../../components/Pagination";
import { SkeletonLayout, SkeletonTable } from "../../../components/Skeleton";
import rewardService from "../../../services/rewardService";
import useTableQueryState from "../../../hooks/useTableQueryState";
import useAccess from "../../../hooks/useAccess";
import { extractPagination, isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const RewardList = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [rewards, setRewards] = useState([]);
  const [pagination, setPagination] = useState({
    perPage: 10,
    currentPage: 1,
    totalPages: 0,
  });

  const {
    page,
    search,
    setSearch,
    debouncedSearch,
    sortedField,
    sortedBy,
    setPage,
    handlePageClick,
    handleSortByColumn,
    renderSortingIcon,
  } = useTableQueryState({
    defaultSortField: "id",
    defaultSortOrder: "desc",
    debounceMs: 800,
  });

  const canCreate = useAccess("Rewards", "create");
  const canEdit = useAccess("Rewards", "edit");
  const canStatus = useAccess("Rewards", "status");
  const canView = useAccess("Rewards", "view");

  useEffect(() => {
    const controller = new AbortController();
    const params = {
      page,
      search: debouncedSearch,
      sortedField,
      sortedBy,
      ...(statusFilter ? { status: statusFilter } : {}),
    };

    rewardService
      .list(params, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response)) {
          const list = response.data?.data?.rewards || [];
          setRewards(Array.isArray(list) ? list : []);
          setPagination(extractPagination(response.data));
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || "Failed to fetch rewards");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, debouncedSearch, sortedField, sortedBy, statusFilter, reloadKey]);

  const toggleStatus = useCallback(async (uuid, status) => {
    const next = status === "active" ? "inactive" : "active";
    const confirm = await Swal.fire({
      title: t("swal.confirm_title"),
      text: t("swal.status_text", { status: next }),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("swal.confirm"),
    });

    if (!confirm.isConfirmed) return;

    try {
      const response = await rewardService.updateStatus(uuid, next);
      if (isApiSuccess(response)) {
        toast.success(`Reward marked as ${next}`);
        setReloadKey((k) => k + 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
    }
  }, [t]);

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout headerActions headerFilter>
          <SkeletonTable rows={10} columnCount={4} />
        </SkeletonLayout>
      ) : (
        <>
          <Row>
            <Col>
              <div className="page-title-box d-flex align-items-center justify-content-between">
                <h4 className="mb-0">{t("rewards.title")}</h4>

                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item active">{t("rewards.title")}</li>
                  </ol>
                </div>
              </div>
            </Col>
          </Row>

          <Row>
            <Col>
              <Card className="shadow-sm">
                <Card.Header className="border-0">
                  <Row className="g-3 align-items-center">
                    <Col sm={4} md={3}>
                      <div className="search-box">
                        <Form.Control
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder={t("rewards.search_placeholder")}
                        />
                        <i className="ri-search-line search-icon" />
                      </div>
                    </Col>

                    <Col sm={3} md={2}>
                      <Form.Select
                        value={statusFilter}
                        onChange={(e) => {
                          setStatusFilter(e.target.value);
                          setPage(1);
                        }}
                        aria-label="Filter rewards by status"
                      >
                        <option value="">{t("placeholder.all_statuses")}</option>
                        <option value="active">{t("status.active")}</option>
                        <option value="inactive">{t("status.inactive")}</option>
                      </Form.Select>
                    </Col>

                    <Col sm="auto" className="ms-auto">
                      {canCreate && (
                        <Link to="/admin/rewards/create" className="btn btn-soft-success">
                          <i className="ri-add-line me-1 align-bottom" />
                          {t("rewards.add")}
                        </Link>
                      )}
                    </Col>
                  </Row>
                </Card.Header>

                <Card.Body>
                  <div className="table-responsive table-card">
                    <Table hover className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th style={{ width: "5%" }}>#</th>
                          {[
                            { label: t("table.name"), field: "name" },
                            { label: t("rewards.type_label"), field: "rewardType" },
                            { label: t("rewards.points_required_label"), field: "pointsRequired" },
                            { label: t("rewards.stock_label"), field: "stock" },
                            { label: t("rewards.expiry_col"), field: "expiryDate" },
                            { label: t("table.status"), field: "status" },
                          ].map((col) => (
                            <th
                              key={col.field}
                              className="sort"
                              onClick={() => handleSortByColumn(col.field)}
                            >
                              {col.label} {renderSortingIcon(col.field)}
                            </th>
                          ))}
                          <th>{t("table.action")}</th>
                        </tr>
                      </thead>

                      <tbody>
                        {rewards.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="text-center text-muted py-5">
                              {t("rewards.empty")}
                            </td>
                          </tr>
                        ) : (
                          rewards.map((reward, i) => {
                            const rewardType = reward.rewardType ?? reward.reward_type;
                            const pointsRequired =
                              reward.pointsRequired ?? reward.points_required ?? 0;
                            const expiryDate = reward.expiryDate ?? reward.expiry_date;

                            return (
                              <tr key={reward.uuid}>
                                <td>
                                  {pagination.perPage * (pagination.currentPage - 1) + (i + 1)}
                                </td>
                                <td className="fw-medium">{reward.name}</td>
                                <td>
                                  <span className="badge badge-soft-info text-uppercase">
                                    {rewardType || "-"}
                                  </span>
                                </td>
                                <td>
                                  <span className="badge badge-soft-warning">
                                    {pointsRequired} pts
                                  </span>
                                </td>
                                <td>{reward.stock ?? 0}</td>
                                <td className="text-muted">
                                  {expiryDate ? formatDisplayDate(expiryDate) : t("rewards.no_expiry")}
                                </td>
                                <td>
                                  <span
                                    className={`text-uppercase badge ${
                                      reward.status === "active"
                                        ? "badge-soft-primary"
                                        : "badge-soft-secondary"
                                    }`}
                                  >
                                    {reward.status}
                                  </span>
                                </td>
                                <td>
                                  <div className="d-flex gap-2">
                                    {canStatus && (
                                      <OverlayTrigger
                                        placement="top"
                                        overlay={
                                          <Tooltip>
                                            {reward.status === "active"
                                              ? "Deactivate Reward"
                                              : "Activate Reward"}
                                          </Tooltip>
                                        }
                                      >
                                        <Button
                                          size="sm"
                                          variant={
                                            reward.status === "active"
                                              ? "soft-success"
                                              : "soft-secondary"
                                          }
                                          onClick={() => toggleStatus(reward.uuid, reward.status)}
                                        >
                                          <i
                                            className={
                                              reward.status === "active"
                                                ? "ri-checkbox-circle-line"
                                                : "ri-close-circle-line"
                                            }
                                          />
                                        </Button>
                                      </OverlayTrigger>
                                    )}

                                    {canView && (
                                      <OverlayTrigger
                                        placement="top"
                                        overlay={<Tooltip>View Reward</Tooltip>}
                                      >
                                        <Button
                                          size="sm"
                                          className="btn-soft-info"
                                          onClick={() =>
                                            navigate(`/admin/rewards/view/${reward.uuid}?page=${page}`)
                                          }
                                        >
                                          <i className="ri-eye-fill" />
                                        </Button>
                                      </OverlayTrigger>
                                    )}

                                    {canEdit && (
                                      <OverlayTrigger
                                        placement="top"
                                        overlay={<Tooltip>Edit Reward</Tooltip>}
                                      >
                                        <Button
                                          size="sm"
                                          className="btn-soft-warning"
                                          onClick={() =>
                                            navigate(`/admin/rewards/edit/${reward.uuid}?page=${page}`)
                                          }
                                        >
                                          <i className="ri-pencil-fill" />
                                        </Button>
                                      </OverlayTrigger>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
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
        </>
      )}
    </LayoutWrapper>
  );
};

export default RewardList;
