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
import productService from "../../../services/productService";
import useTableQueryState from "../../../hooks/useTableQueryState";
import useAccess from "../../../hooks/useAccess";
import { extractPagination, isApiSuccess } from "../../../utils/apiResponse";
import { formatCurrency, formatDisplayDate } from "../../../utils/helpers";

const ProductList = () => {
  const { t } = useTranslation();

  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [products, setProducts] = useState([]);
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

  const canCreate = useAccess("Products", "create");
  const canEdit = useAccess("Products", "edit");
  const canStatus = useAccess("Products", "status");
  const canView = useAccess("Products", "view");

  useEffect(() => {
    const controller = new AbortController();
    const params = {
      page,
      search: debouncedSearch,
      sortedField,
      sortedBy,
      ...(statusFilter ? { status: statusFilter } : {}),
    };

    productService
      .list(params, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response)) {
          const list = response.data?.data?.products || [];
          setProducts(Array.isArray(list) ? list : []);
          setPagination(extractPagination(response.data));
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || "Failed to fetch products");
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
      const response = await productService.updateStatus(uuid, next);
      if (isApiSuccess(response)) {
        toast.success(`Product marked as ${next}`);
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
          <SkeletonTable rows={10} columnCount={5} />
        </SkeletonLayout>
      ) : (
        <>
          <PageHeader
            title={t("products.title")}
            breadcrumbs={[
              { label: t("breadcrumb.dashboard"), to: "/admin/dashboard" },
              { label: t("products.title"), active: true },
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
                        placeholder={t("products.search_placeholder")}
                      />
                    </Col>

                    <Col sm={3} md={2}>
                      <Form.Select
                        value={statusFilter}
                        onChange={(e) => {
                          setStatusFilter(e.target.value);
                          setPage(1);
                        }}
                        aria-label="Filter products by status"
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
                          to="/admin/products/create"
                          variant="outline-success"
                          className="btn-soft-success"
                        >
                          <i className="ri-add-line me-1 align-bottom" aria-hidden="true" />
                          {t("products.add")}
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
                            { label: t("products.sku_label"), field: "sku" },
                          ].map((col) => (
                            <th
                              key={col.field}
                              className="sort"
                              onClick={() => handleSortByColumn(col.field)}
                            >
                              {col.label} {renderSortingIcon(col.field)}
                            </th>
                          ))}
                          <th>{t("products.category_label")}</th>
                          {[
                            { label: t("products.price_label"), field: "price" },
                            { label: t("products.points_label"), field: "loyalty_points" },
                            { label: t("table.created"), field: "createdAt" },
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
                        {products.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="text-center text-muted py-5">
                              {t("products.empty")}
                            </td>
                          </tr>
                        ) : (
                          products.map((product, i) => (
                            <tr key={product.uuid}>
                              <td>
                                {pagination.perPage * (pagination.currentPage - 1) + (i + 1)}
                              </td>
                              <td className="fw-medium">{product.name}</td>
                              <td>
                                <code>{product.sku}</code>
                              </td>
                              <td>
                                {product.category?.name ? (
                                  <StatusBadge
                                    tone="info"
                                    uppercase={false}
                                    label={product.category.name}
                                  />
                                ) : (
                                  <span className="text-muted">-</span>
                                )}
                              </td>
                              <td>{formatCurrency(product.price)}</td>
                              <td>
                                <StatusBadge
                                  tone="warning"
                                  uppercase={false}
                                  label={`${product.loyalty_points ?? 0} pts`}
                                />
                              </td>
                              <td className="text-muted">
                                {formatDisplayDate(product.createdAt || product.created_at)}
                              </td>
                              <td>
                                <StatusBadge status={product.status} />
                              </td>
                              <td>
                                <div className="d-flex gap-2">
                                  {canStatus && (
                                    <ActionIconButton
                                      tooltip={
                                        product.status === "active"
                                          ? "Deactivate Product"
                                          : "Activate Product"
                                      }
                                      variant={product.status === "active" ? "success" : "secondary"}
                                      className={
                                        product.status === "active"
                                          ? "btn-soft-success"
                                          : "btn-soft-secondary"
                                      }
                                      icon={
                                        product.status === "active"
                                          ? "ri-checkbox-circle-line"
                                          : "ri-close-circle-line"
                                      }
                                      onClick={() => toggleStatus(product.uuid, product.status)}
                                    />
                                  )}

                                  {canView && (
                                    <ActionIconButton
                                      tooltip="View Product"
                                      variant="info"
                                      className="btn-soft-info"
                                      icon="ri-eye-fill"
                                      to={`/admin/products/view/${product.uuid}?page=${page}`}
                                    />
                                  )}

                                  {canEdit && (
                                    <ActionIconButton
                                      tooltip="Edit Product"
                                      variant="warning"
                                      className="btn-soft-warning"
                                      icon="ri-pencil-fill"
                                      to={`/admin/products/edit/${product.uuid}?page=${page}`}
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

export default ProductList;
