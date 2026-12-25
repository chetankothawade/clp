import React, { useEffect, useState, useCallback } from "react";
import {
  Row,
  Col,
  Card,
  Button,
  Table,
} from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import Pagination from "../../../components/Pagination";
import PageHeader from "../../../components/PageHeader";
import SearchInput from "../../../components/SearchInput";
import ActionIconButton from "../../../components/ActionIconButton";
import StatusBadge from "../../../components/StatusBadge";
import { SkeletonLayout, SkeletonTable } from "../../../components/Skeleton";

// Services
import userService from "../../../services/userService";

// Hooks
import useTableQueryState from "../../../hooks/useTableQueryState";
import useAccess from "../../../hooks/useAccess";
import { useAuthContext } from "../../../redux/hooks/useAuthContext";
import { Link } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { extractPagination, isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const List = () => {
  const { t } = useTranslation();
  const { authUserRole: userRole } = useAuthContext();

  /* ----------------- Local State ----------------- */
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({
    perPage: 10,
    currentPage: 1,
    totalPages: 0,
  });

  /* ----------------- Custom Hooks ----------------- */
  const {
    page,
    search,
    setSearch,
    debouncedSearch,
    sortedField,
    sortedBy,
    handlePageClick,
    handleSortByColumn,
    renderSortingIcon,
  } = useTableQueryState({
    defaultSortField: "id",
    defaultSortOrder: "desc",
    debounceMs: 800,
  });

  /* ----------------- Permissions ----------------- */
  const canCreate = useAccess("users", "create");
  const canEdit = useAccess("users", "edit");
  const canDelete = useAccess("users", "delete");
  const canApprove = useAccess("users", "status");
  const canView = useAccess("users", "view");

  /* ---------------------------------------------------------
     FETCH USERS
     --------------------------------------------------------- */
  useEffect(() => {
    const controller = new AbortController();
    const params = {
      page,
      search: debouncedSearch,
      sortedField,
      sortedBy,
    };

    userService
      .list(params, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response)) {
          const list = response.data?.data?.users || response.data?.data || [];
          setUsers(Array.isArray(list) ? list : []);
          setPagination(extractPagination(response.data));
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || t("toast.fetch_failed"));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, debouncedSearch, sortedField, sortedBy, reloadKey, t]);

  /* ---------------------------------------------------------
     DELETE USER
     --------------------------------------------------------- */
  const deleteUser = useCallback(
    async (uuid) => {
      const confirm = await Swal.fire({
        title: t("swal.confirm_title"),
        text: t("swal.delete_text"),
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: t("swal.confirm_delete"),
      });

      if (!confirm.isConfirmed) return;

      try {
        const response = await userService.delete(uuid);

        if (isApiSuccess(response)) {
          toast.success(
            response?.data?.message || t("toast.user_deleted")
          );
          setReloadKey((k) => k + 1);
        }
      } catch (error) {
        toast.error(
          error.response?.data?.message || t("toast.delete_failed")
        );
      }
    },
    [t]
  );

  /* ---------------------------------------------------------
     TOGGLE USER STATUS
     --------------------------------------------------------- */
  const toggleUserStatus = useCallback(
    async (uuid, status) => {
      const next = status === "active" ? "inactive" : "active";

      const confirm = await Swal.fire({
        title: t("swal.confirm_title"),
        text: t("swal.status_text", { status: t(`status.${next}`) }),
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: t("swal.confirm"),
      });

      if (!confirm.isConfirmed) return;

      try {
        const response = await userService.updateStatus(uuid, next);

        if (isApiSuccess(response)) {
          toast.success(
            t("toast.status_updated", { status: t(`status.${next}`) })
          );
          setReloadKey((k) => k + 1);
        }
      } catch (error) {
        toast.error(
          error.response?.data?.message || t("toast.status_failed")
        );
      }
    },
    [t]
  );

  /* =========================================================
     RENDER UI
     ========================================================= */
  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout headerActions>
          <SkeletonTable rows={10} columnCount={4} />
        </SkeletonLayout>
      ) : (
        <>
          {/* Page Header */}
          <PageHeader
            title={t("user.list_title")}
            breadcrumbs={[
              { label: t("breadcrumb.dashboard"), to: "/admin/dashboard" },
              { label: t("breadcrumb.users"), active: true },
            ]}
          />

          {/* Search + Buttons */}
          <Row>
            <Col>
              <Card className="shadow-sm">
                <Card.Header className="border-0">
                  <Row className="g-4 align-items-center">
                    <Col sm={4} md={3}>
                      <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search..."
                      />
                    </Col>

                    <Col sm="auto" className="ms-auto d-flex justify-content-end gap-2">
                      {canCreate && (
                        <Button
                          as={Link}
                          to="/admin/user/create"
                          variant="outline-success"
                          className="btn-soft-success"
                        >
                          <i className="ri-add-line me-1 align-bottom" aria-hidden="true" />
                          {t("button.add_user")}
                        </Button>
                      )}
                    </Col>
                  </Row>
                </Card.Header>

                {/* Table */}
                <Card.Body>
                  <div className="table-responsive table-card">
                    <Table hover className="align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th style={{ width: "3%" }}>#</th>

                          {[
                            { label: t("table.name"), field: "name", width: "15%" },
                            { label: t("table.email"), field: "email", width: "20%" },
                            { label: t("table.phone"), field: "phone", width: "12%" },
                            { label: t("table.role"), field: "role", width: "10%" },
                            { label: t("table.created_at"), field: "createdAt", width: "15%" },
                          ].map((col) => (
                            <th
                              key={col.field}
                              className="sort"
                              style={{ cursor: "pointer", width: col.width }}
                              onClick={() => handleSortByColumn(col.field)}
                            >
                              {col.label} {renderSortingIcon(col.field)}
                            </th>
                          ))}

                          <th style={{ width: "10%" }}>
                            {t("table.status")}
                          </th>
                          <th style={{ width: "15%" }}>
                            {t("table.action")}
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {users.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="text-center text-muted py-5">
                              <i className="ri-user-line fs-2 mb-2" />
                              <h5>{t("common.no_data")}</h5>
                            </td>
                          </tr>
                        ) : (
                          users.map((u, index) => (
                            <tr key={u.uuid}>
                              <td>
                                {pagination.perPage *
                                  (pagination.currentPage - 1) +
                                  (index + 1)}
                              </td>

                              <td className="fw-medium">{u.name}</td>
                              <td className="text-muted">{u.email}</td>
                              <td className="text-muted">{u.phone}</td>
                              <td className="text-muted text-uppercase">{u.role}</td>
                              <td className="text-muted">{formatDisplayDate(u.createdAt || u.created_at)}</td>

                              <td>
                                <StatusBadge
                                  status={u.status}
                                  label={t(`status.${u.status}`)}
                                />
                              </td>

                              <td>
                                <div className="d-flex gap-2">
                                  {/* STATUS TOGGLE */}
                                  {canApprove && (
                                    <ActionIconButton
                                      tooltip={
                                        u.status === "active"
                                          ? t("tooltip.deactivate")
                                          : t("tooltip.activate")
                                      }
                                      variant={u.status === "active" ? "success" : "secondary"}
                                      className={
                                        u.status === "active"
                                          ? "btn-soft-success"
                                          : "btn-soft-secondary"
                                      }
                                      icon={
                                        u.status === "active"
                                          ? "ri-checkbox-circle-line"
                                          : "ri-close-circle-line"
                                      }
                                      onClick={() => toggleUserStatus(u.uuid, u.status)}
                                    />
                                  )}

                                  {/* VIEW */}
                                  {canView && (
                                    <ActionIconButton
                                      tooltip={t("tooltip.view")}
                                      variant="info"
                                      className="btn-soft-info"
                                      icon="ri-eye-fill"
                                      to={`/admin/user/view/${u.uuid}?page=${page}`}
                                    />
                                  )}

                                  {/* EDIT */}
                                  {canEdit && (
                                    <ActionIconButton
                                      tooltip={t("tooltip.edit")}
                                      variant="warning"
                                      className="btn-soft-warning"
                                      icon="ri-pencil-fill"
                                      to={`/admin/user/edit/${u.uuid}?page=${page}`}
                                    />
                                  )}

                                  {/* DELETE */}
                                  {canDelete && (
                                    <ActionIconButton
                                      tooltip={t("tooltip.delete")}
                                      variant="danger"
                                      className="btn-soft-danger"
                                      icon="ri-delete-bin-fill"
                                      onClick={() => deleteUser(u.uuid)}
                                    />
                                  )}

                                  {/* MODULE PERMISSIONS */}
                                  {userRole === "super_admin" && (
                                    <ActionIconButton
                                      tooltip={t("tooltip.module_permission")}
                                      variant="primary"
                                      className="btn-soft-primary"
                                      icon="ri-settings-2-line"
                                      to={`/admin/module/permission/${u.uuid}?page=${page}`}
                                    />
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </Table>

                    {/* Pagination */}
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

export default List;
