import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Row, Col, Card, Form, Button, Table } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import Pagination from "../../../components/Pagination";
import PageHeader from "../../../components/PageHeader";
import SearchInput from "../../../components/SearchInput";
import ActionIconButton from "../../../components/ActionIconButton";
import StatusBadge from "../../../components/StatusBadge";
import { SkeletonLayout, SkeletonTable } from "../../../components/Skeleton";
import rewardService from "../../../services/rewardService";
import useTableQueryState from "../../../hooks/useTableQueryState";
import useAccess from "../../../hooks/useAccess";
import { extractPagination, isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const RewardList = () => {
  const { t } = useTranslation();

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
          <PageHeader
            title={t("rewards.title")}
            breadcrumbs={[
              { label: t("breadcrumb.dashboard"), to: "/admin/dashboard" },
              { label: t("rewards.title"), active: true },
            ]}
          />

          <Row>
            <Col>
              <Card className="shadow-sm">
                <Card.Header className="border-0">
                  <Row className="g-3 align-items-center">
                    <Col sm={4} md={3}>
                      <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t("rewards.search_placeholder")}
                      />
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
                        <Button
                          as={Link}
                          to="/admin/rewards/create"
                          variant="outline-success"
                          className="btn-soft-success"
                        >
                          <i className="ri-add-line me-1 align-bottom" aria-hidden="true" />
                          {t("rewards.add")}
                        </Button>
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
                                  <StatusBadge tone="info" label={rewardType || "-"} />
                                </td>
                                <td>
                                  <StatusBadge
                                    tone="warning"
                                    uppercase={false}
                                    label={`${pointsRequired} pts`}
                                  />
                                </td>
                                <td>{reward.stock ?? 0}</td>
                                <td className="text-muted">
                                  {expiryDate ? formatDisplayDate(expiryDate) : t("rewards.no_expiry")}
                                </td>
                                <td>
                                  <StatusBadge status={reward.status} />
                                </td>
                                <td>
                                  <div className="d-flex gap-2">
                                    {canStatus && (
                                      <ActionIconButton
                                        tooltip={
                                          reward.status === "active"
                                            ? "Deactivate Reward"
                                            : "Activate Reward"
                                        }
                                        variant={
                                          reward.status === "active" ? "success" : "secondary"
                                        }
                                        className={
                                          reward.status === "active"
                                            ? "btn-soft-success"
                                            : "btn-soft-secondary"
                                        }
                                        icon={
                                          reward.status === "active"
                                            ? "ri-checkbox-circle-line"
                                            : "ri-close-circle-line"
                                        }
                                        onClick={() => toggleStatus(reward.uuid, reward.status)}
                                      />
                                    )}

                                    {canView && (
                                      <ActionIconButton
                                        tooltip="View Reward"
                                        variant="info"
                                        className="btn-soft-info"
                                        icon="ri-eye-fill"
                                        to={`/admin/rewards/view/${reward.uuid}?page=${page}`}
                                      />
                                    )}

                                    {canEdit && (
                                      <ActionIconButton
                                        tooltip="Edit Reward"
                                        variant="warning"
                                        className="btn-soft-warning"
                                        icon="ri-pencil-fill"
                                        to={`/admin/rewards/edit/${reward.uuid}?page=${page}`}
                                      />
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
