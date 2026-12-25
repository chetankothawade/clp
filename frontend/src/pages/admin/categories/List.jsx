import React, { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Row, Col, Card, Button, Table } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import Pagination from "../../../components/Pagination";
import PageHeader from "../../../components/PageHeader";
import SearchInput from "../../../components/SearchInput";
import ActionIconButton from "../../../components/ActionIconButton";
import StatusBadge from "../../../components/StatusBadge";
import { SkeletonLayout, SkeletonTable } from "../../../components/Skeleton";
import categoryService from "../../../services/categoryService";
import useTableQueryState from "../../../hooks/useTableQueryState";
import useAccess from "../../../hooks/useAccess";
import { extractPagination, isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const CategoryList = () => {
  const { t } = useTranslation();
  const { parentId } = useParams();

  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [categories, setCategories] = useState([]);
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
    handlePageClick,
    handleSortByColumn,
    renderSortingIcon,
  } = useTableQueryState({
    defaultSortField: "id",
    defaultSortOrder: "desc",
    debounceMs: 800,
  });

  const canCreate = useAccess("Categories", "create");
  const canEdit = useAccess("Categories", "edit");
  const canDelete = useAccess("Categories", "delete");
  const canStatus = useAccess("Categories", "status");
  const canView = useAccess("Categories", "view");

  useEffect(() => {
    const controller = new AbortController();
    const params = {
      page,
      search: debouncedSearch,
      sortedField,
      sortedBy,
    };

    categoryService
      .list(parentId || null, params, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response)) {
          const list = response.data?.data?.categories || [];
          setCategories(Array.isArray(list) ? list : []);
          setPagination(extractPagination(response.data));
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || "Failed to fetch categories");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, debouncedSearch, sortedField, sortedBy, parentId, reloadKey]);

  const deleteCategory = useCallback(async (uuid) => {
    const confirm = await Swal.fire({
      title: t("swal.confirm_title"),
      text: t("swal.delete_text"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("swal.confirm_delete"),
    });

    if (!confirm.isConfirmed) return;

    try {
      const response = await categoryService.delete(uuid);
      if (isApiSuccess(response)) {
        toast.success(response?.data?.message || "Category deleted");
        setReloadKey((k) => k + 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete category");
    }
  }, [t]);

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
      const response = await categoryService.updateStatus(uuid, next);
      if (isApiSuccess(response)) {
        toast.success(`Category marked as ${next}`);
        setReloadKey((k) => k + 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
    }
  }, [t]);

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout headerActions>
          <SkeletonTable rows={10} columnCount={parentId ? 1 : 2} />
        </SkeletonLayout>
      ) : (
        <>
          <PageHeader
            title={parentId ? t("categories.sub_title") : t("categories.title")}
            breadcrumbs={[
              { label: t("breadcrumb.dashboard"), to: "/admin/dashboard" },
              ...(parentId ? [{ label: t("categories.title"), to: "/admin/categories" }] : []),
              { label: parentId ? t("categories.sub_title") : t("categories.title"), active: true },
            ]}
          />

          <Row>
            <Col>
              <Card className="shadow-sm">
                <Card.Header className="border-0">
                  <Row className="g-4 align-items-center">
                    <Col sm={4} md={3}>
                      <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={t("placeholder.search")}
                      />
                    </Col>

                    <Col sm="auto" className="ms-auto d-flex gap-2">
                      {canCreate && (
                        <Button
                          as={Link}
                          to={
                            parentId
                              ? `/admin/categories/create?parentId=${parentId}`
                              : "/admin/categories/create"
                          }
                          variant="outline-success"
                          className="btn-soft-success"
                        >
                          <i className="ri-add-line me-1 align-bottom" aria-hidden="true" />
                          {parentId ? t("categories.add_sub") : t("categories.add")}
                        </Button>
                      )}

                      {parentId && (
                        <Button as={Link} to="/admin/categories" variant="secondary">
                          <i className="ri-arrow-go-back-line me-1" aria-hidden="true" />
                          {t("button.back")}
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
                            { label: t("table.name"), field: "name", width: "30%" },
                            { label: t("table.created"), field: "createdAt", width: "20%" },
                          ].map((col) => (
                            <th
                              key={col.field}
                              className="sort"
                              style={{ width: col.width }}
                              onClick={() => handleSortByColumn(col.field)}
                            >
                              {col.label} {renderSortingIcon(col.field)}
                            </th>
                          ))}
                          {!parentId && <th>{t("categories.sub_count_header")}</th>}
                          <th>{t("table.status")}</th>
                          <th>{t("table.action")}</th>
                        </tr>
                      </thead>

                      <tbody>
                        {categories.length === 0 ? (
                          <tr>
                            <td colSpan={parentId ? 5 : 6} className="text-center text-muted py-5">
                              {t("categories.empty")}
                            </td>
                          </tr>
                        ) : (
                          categories.map((cat, i) => (
                            <tr key={cat.uuid}>
                              <td>
                                {pagination.perPage * (pagination.currentPage - 1) + (i + 1)}
                              </td>
                              <td className="fw-medium">{cat.name}</td>
                              <td className="text-muted">
                                {formatDisplayDate(cat.createdAt || cat.created_at)}
                              </td>
                              {!parentId && (
                                <td>
                                  <StatusBadge
                                    tone="info"
                                    uppercase={false}
                                    label={cat.subcategories?.length || 0}
                                  />
                                </td>
                              )}
                              <td>
                                <StatusBadge status={cat.status} />
                              </td>
                              <td>
                                <div className="d-flex gap-2">
                                  {canStatus && (
                                    <ActionIconButton
                                      tooltip={
                                        cat.status === "active"
                                          ? "Deactivate Category"
                                          : "Activate Category"
                                      }
                                      variant={cat.status === "active" ? "success" : "secondary"}
                                      className={
                                        cat.status === "active"
                                          ? "btn-soft-success"
                                          : "btn-soft-secondary"
                                      }
                                      icon={
                                        cat.status === "active"
                                          ? "ri-checkbox-circle-line"
                                          : "ri-close-circle-line"
                                      }
                                      onClick={() => toggleStatus(cat.uuid, cat.status)}
                                    />
                                  )}

                                  {canView && (
                                    <ActionIconButton
                                      tooltip="View Category"
                                      variant="info"
                                      className="btn-soft-info"
                                      icon="ri-eye-fill"
                                      to={`/admin/categories/view/${cat.uuid}?page=${page}`}
                                    />
                                  )}

                                  {canEdit && (
                                    <ActionIconButton
                                      tooltip="Edit Category"
                                      variant="warning"
                                      className="btn-soft-warning"
                                      icon="ri-pencil-fill"
                                      to={
                                        parentId
                                          ? `/admin/categories/edit/${cat.uuid}?page=${page}&parentId=${parentId}`
                                          : `/admin/categories/edit/${cat.uuid}?page=${page}`
                                      }
                                    />
                                  )}

                                  {canDelete && (
                                    <ActionIconButton
                                      tooltip="Delete Category"
                                      variant="danger"
                                      className="btn-soft-danger"
                                      icon="ri-delete-bin-fill"
                                      onClick={() => deleteCategory(cat.uuid)}
                                    />
                                  )}

                                  {!parentId && (
                                    <ActionIconButton
                                      tooltip="View Sub Categories"
                                      variant="primary"
                                      className="btn-soft-primary"
                                      icon="ri-file-list-2-line"
                                      to={`/admin/categories/${cat.id}`}
                                    />
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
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

export default CategoryList;
