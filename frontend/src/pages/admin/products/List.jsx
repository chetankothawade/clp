import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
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
import productService from "../../../services/productService";
import useTableQueryState from "../../../hooks/useTableQueryState";
import useAccess from "../../../hooks/useAccess";
import { extractPagination, isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const formatPrice = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? `₹${num.toFixed(2)}` : "-";
};

const ProductList = () => {
  const navigate = useNavigate();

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
      title: "Are you sure?",
      text: `Mark product as ${next}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes",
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
  }, []);

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout headerActions>
          <SkeletonTable rows={10} columnCount={8} />
        </SkeletonLayout>
      ) : (
        <>
          <Row>
            <Col>
              <div className="page-title-box d-flex align-items-center justify-content-between">
                <h4 className="mb-0">Products</h4>

                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">Dashboard</Link>
                    </li>
                    <li className="breadcrumb-item active">Products</li>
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
                          placeholder="Search by name or SKU..."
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
                        aria-label="Filter products by status"
                      >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </Form.Select>
                    </Col>

                    <Col sm="auto" className="ms-auto">
                      {canCreate && (
                        <Link to="/admin/products/create" className="btn btn-soft-success">
                          <i className="ri-add-line me-1 align-bottom" />
                          Add Product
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
                            { label: "Name", field: "name" },
                            { label: "SKU", field: "sku" },
                          ].map((col) => (
                            <th
                              key={col.field}
                              className="sort"
                              onClick={() => handleSortByColumn(col.field)}
                            >
                              {col.label} {renderSortingIcon(col.field)}
                            </th>
                          ))}
                          <th>Category</th>
                          {[
                            { label: "Price", field: "price" },
                            { label: "Points", field: "loyalty_points" },
                            { label: "Created", field: "createdAt" },
                            { label: "Status", field: "status" },
                          ].map((col) => (
                            <th
                              key={col.field}
                              className="sort"
                              onClick={() => handleSortByColumn(col.field)}
                            >
                              {col.label} {renderSortingIcon(col.field)}
                            </th>
                          ))}
                          <th>Action</th>
                        </tr>
                      </thead>

                      <tbody>
                        {products.length === 0 ? (
                          <tr>
                            <td colSpan={9} className="text-center text-muted py-5">
                              No products found.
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
                                  <span className="badge badge-soft-info">
                                    {product.category.name}
                                  </span>
                                ) : (
                                  <span className="text-muted">-</span>
                                )}
                              </td>
                              <td>{formatPrice(product.price)}</td>
                              <td>
                                <span className="badge badge-soft-warning">
                                  {product.loyalty_points ?? 0} pts
                                </span>
                              </td>
                              <td className="text-muted">
                                {formatDisplayDate(product.createdAt || product.created_at)}
                              </td>
                              <td>
                                <span
                                  className={`text-uppercase badge ${
                                    product.status === "active"
                                      ? "badge-soft-primary"
                                      : "badge-soft-secondary"
                                  }`}
                                >
                                  {product.status}
                                </span>
                              </td>
                              <td>
                                <div className="d-flex gap-2">
                                  {canStatus && (
                                    <OverlayTrigger
                                      placement="top"
                                      overlay={
                                        <Tooltip>
                                          {product.status === "active"
                                            ? "Deactivate Product"
                                            : "Activate Product"}
                                        </Tooltip>
                                      }
                                    >
                                      <Button
                                        size="sm"
                                        variant={product.status === "active" ? "soft-success" : "soft-secondary"}
                                        onClick={() => toggleStatus(product.uuid, product.status)}
                                      >
                                        <i
                                          className={
                                            product.status === "active"
                                              ? "ri-checkbox-circle-line"
                                              : "ri-close-circle-line"
                                          }
                                        />
                                      </Button>
                                    </OverlayTrigger>
                                  )}

                                  {canView && (
                                    <OverlayTrigger placement="top" overlay={<Tooltip>View Product</Tooltip>}>
                                      <Button
                                        size="sm"
                                        className="btn-soft-info"
                                        onClick={() =>
                                          navigate(`/admin/products/view/${product.uuid}?page=${page}`)
                                        }
                                      >
                                        <i className="ri-eye-fill" />
                                      </Button>
                                    </OverlayTrigger>
                                  )}

                                  {canEdit && (
                                    <OverlayTrigger placement="top" overlay={<Tooltip>Edit Product</Tooltip>}>
                                      <Button
                                        size="sm"
                                        className="btn-soft-warning"
                                        onClick={() =>
                                          navigate(`/admin/products/edit/${product.uuid}?page=${page}`)
                                        }
                                      >
                                        <i className="ri-pencil-fill" />
                                      </Button>
                                    </OverlayTrigger>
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
