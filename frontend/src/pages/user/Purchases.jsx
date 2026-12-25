import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  Card,
  Col,
  Form,
  Modal,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";

import LayoutWrapper from "../admin/components/LayoutWrapper";
import Pagination from "../../components/Pagination";
import PageHeader from "../../components/PageHeader";
import ActionIconButton from "../../components/ActionIconButton";
import StatusBadge from "../../components/StatusBadge";
import { PurchasesSkeleton } from "../../components/Skeleton";
import productService from "../../services/productService";
import purchaseService, { createIdempotencyKey } from "../../services/purchaseService";
import dashboardService from "../../services/dashboardService";
import useTableQueryState from "../../hooks/useTableQueryState";
import {
  applyServerValidationErrors,
  extractPagination,
  isApiSuccess,
} from "../../utils/apiResponse";
import { formatCurrency, formatDisplayDate } from "../../utils/helpers";

const Purchases = () => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [products, setProducts] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [availablePoints, setAvailablePoints] = useState(0);
  const [pagination, setPagination] = useState({
    perPage: 10,
    currentPage: 1,
    totalPages: 0,
  });
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);

  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const detailControllerRef = useRef(null);

  const {
    page,
    sortedField,
    sortedBy,
    setPage,
    handlePageClick,
    handleSortByColumn,
    renderSortingIcon,
  } = useTableQueryState({
    defaultSortField: "purchaseDate",
    defaultSortOrder: "desc",
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm({
    mode: "onChange",
    defaultValues: {
      product_uuid: "",
      quantity: 1,
    },
  });

  const selectedProductUuid = useWatch({ control, name: "product_uuid" });
  const selectedQuantity = useWatch({ control, name: "quantity" });

  useEffect(() => {
    // Fetch catalog products, paginated history, and current point balance in parallel with abort cleanup.
    const controller = new AbortController();

    Promise.allSettled([
      productService.list({ limit: 100 }, { signal: controller.signal }),
      purchaseService.list({ page, sortedField, sortedBy }, { signal: controller.signal }),
      dashboardService.getCustomerSummary({ signal: controller.signal }),
    ])
      .then(([productsRes, purchasesRes, summaryRes]) => {
        if (controller.signal.aborted) return;

        if (productsRes.status === "fulfilled" && isApiSuccess(productsRes.value)) {
          const list = productsRes.value.data?.data?.products || [];
          setProducts(Array.isArray(list) ? list : []);
        }

        if (purchasesRes.status === "fulfilled" && isApiSuccess(purchasesRes.value)) {
          const list = purchasesRes.value.data?.data?.purchases || [];
          setPurchases(Array.isArray(list) ? list : []);
          setPagination(extractPagination(purchasesRes.value.data));
        }

        if (summaryRes.status === "fulfilled" && isApiSuccess(summaryRes.value)) {
          const pts = summaryRes.value.data?.data?.summary?.availablePoints ?? 0;
          setAvailablePoints(Number(pts) || 0);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, sortedField, sortedBy, reloadKey]);

  useEffect(() => {
    return () => detailControllerRef.current?.abort();
  }, []);

  const selectedProduct = useMemo(
    () => products.find((item) => item.uuid === selectedProductUuid) || null,
    [products, selectedProductUuid]
  );

  const preview = useMemo(() => {
    // Estimate points and currency total client-side; authoritative pricing is calculated server-side on submit.
    const qty = Number(selectedQuantity);
    if (!selectedProduct || !Number.isInteger(qty) || qty <= 0) {
      return { totalAmount: 0, pointsEarned: 0 };
    }
    return {
      totalAmount: Number(selectedProduct.price || 0) * qty,
      pointsEarned: Number(selectedProduct.loyalty_points || 0) * qty,
    };
  }, [selectedProduct, selectedQuantity]);

  const onSubmit = async (formData) => {
    clearErrors();
    try {
      const payload = {
        product_uuid: formData.product_uuid,
        quantity: Number(formData.quantity),
      };

      const response = await purchaseService.create(payload, idempotencyKey);
      if (isApiSuccess(response)) {
        const created = response?.data?.data?.purchase;
        toast.success(
          created?.pointsEarned
            ? `Purchase recorded! +${created.pointsEarned} loyalty points earned.`
            : response?.data?.message || "Purchase recorded successfully"
        );
        // Mint a fresh key after success so subsequent purchases are not deduplicated as retries.
        setIdempotencyKey(createIdempotencyKey());
        reset({ product_uuid: "", quantity: 1 });
        setPage(1);
        setReloadKey((k) => k + 1);
      }
    } catch (error) {
      if (error?.response?.status === 403) {
        toast.error(error?.response?.data?.message || "Manual purchase entry is currently disabled.");
        return;
      }
      if (!applyServerValidationErrors(error, setError)) {
        toast.error(error?.response?.data?.message || "Failed to record purchase");
      }
    }
  };

  const openReceipt = async (uuid) => {
    detailControllerRef.current?.abort();
    const controller = new AbortController();
    detailControllerRef.current = controller;

    setModalLoading(true);
    setSelectedPurchase({ uuid });
    try {
      const response = await purchaseService.get(uuid, { signal: controller.signal });
      if (isApiSuccess(response)) {
        setSelectedPurchase(response.data?.data?.purchase || null);
      }
    } catch (error) {
      if (error?.code === "ERR_CANCELED") return;
      toast.error(error?.response?.data?.message || "Failed to load purchase details");
      setSelectedPurchase(null);
    } finally {
      if (!controller.signal.aborted) {
        setModalLoading(false);
      }
    }
  };

  if (loading) {
    return (
      <LayoutWrapper>
        <div className="mt-3">
          <PurchasesSkeleton />
        </div>
      </LayoutWrapper>
    );
  }

  return (
    <LayoutWrapper>
      <PageHeader
        title={t("purchases.title")}
        subtitle={t("purchases.subtitle")}
        className="mb-3"
        actions={
          <>
            <StatusBadge
              tone="success"
              uppercase={false}
              className="fs-6 px-3 py-2"
              label={
                <>
                  <i className="ri-coin-line me-1" aria-hidden="true" />
                  {t("purchases.available_badge", { points: availablePoints })}
                </>
              }
            />
            <Button as={Link} to="/rewards" size="sm" className="nack-btn-brand">
              {t("purchases.browse_rewards")}
            </Button>
          </>
        }
      />

      <Row className="g-3 mb-4">
        <Col lg={12}>
          <Card className="shadow-sm">
            <Card.Header>
              <h5 className="mb-0">{t("purchases.record_heading")}</h5>
            </Card.Header>
            <Card.Body>
              <Form onSubmit={handleSubmit(onSubmit)} noValidate>
                <Row className="g-3 align-items-end">
                  <Col md={5}>
                    <Form.Group controlId="purchase-product">
                      <Form.Label>
                        {t("purchases.product_label")} <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Select
                        isInvalid={!!errors.product_uuid}
                        {...register("product_uuid", {
                          required: "Please select a product",
                          onChange: () => setIdempotencyKey(createIdempotencyKey()),
                        })}
                      >
                        <option value="">{t("purchases.select_product")}</option>
                        {products.map((item) => (
                          <option key={item.uuid} value={item.uuid}>
                            {item.name} ({item.sku}) — {formatCurrency(item.price)} (+
                            {item.loyalty_points} pts)
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {errors.product_uuid?.message}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={2}>
                    <Form.Group controlId="purchase-quantity">
                      <Form.Label>
                        {t("purchases.quantity_label")} <span className="text-danger">*</span>
                      </Form.Label>
                      <Form.Control
                        type="number"
                        min={1}
                        max={1000}
                        step={1}
                        isInvalid={!!errors.quantity}
                        {...register("quantity", {
                          required: "Quantity is required",
                          onChange: () => setIdempotencyKey(createIdempotencyKey()),
                          validate: (val) => {
                            const num = Number(val);
                            if (!Number.isInteger(num) || num < 1 || num > 1000) {
                              return "Enter an integer between 1 and 1000";
                            }
                            return true;
                          },
                        })}
                      />
                      <Form.Control.Feedback type="invalid">
                        {errors.quantity?.message}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </Col>

                  <Col md={3}>
                    <div className="p-2 px-3 rounded-3 bg-light border d-flex justify-content-between align-items-center">
                      <div>
                        <div className="text-muted small">{t("purchases.estimated_total")}</div>
                        <div className="fw-bold">{formatCurrency(preview.totalAmount)}</div>
                      </div>
                      <div className="text-end">
                        <div className="text-muted small">{t("purchases.points_earned")}</div>
                        <div className="fw-bold text-success">+{preview.pointsEarned} pts</div>
                      </div>
                    </div>
                  </Col>

                  <Col md={2} className="d-grid">
                    <Button
                      type="submit"
                      disabled={isSubmitting || products.length === 0}
                      className="nack-btn-brand"
                    >
                      {isSubmitting ? (
                        <>
                          <Spinner animation="border" size="sm" className="me-1" />
                          {t("purchases.saving")}
                        </>
                      ) : (
                        <>
                          <i className="ri-add-circle-line me-1" />
                          {t("purchases.record_button")}
                        </>
                      )}
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Row>
        <Col>
          <Card className="shadow-sm">
            <Card.Header>
              <h5 className="mb-0">{t("purchases.history_heading")}</h5>
            </Card.Header>
            <Card.Body>
              <div className="table-responsive table-card">
                <Table hover className="align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: "5%" }}>#</th>
                      <th>{t("purchases.product_label")}</th>
                      <th>{t("products.category_label")}</th>
                      <th>{t("purchases.quantity_label")}</th>
                      <th className="sort" onClick={() => handleSortByColumn("totalAmount")}>
                        {t("purchases.estimated_total")} {renderSortingIcon("totalAmount")}
                      </th>
                      <th className="sort" onClick={() => handleSortByColumn("pointsEarned")}>
                        {t("purchases.points_earned")} {renderSortingIcon("pointsEarned")}
                      </th>
                      <th className="sort" onClick={() => handleSortByColumn("purchaseDate")}>
                        {t("table.created")} {renderSortingIcon("purchaseDate")}
                      </th>
                      <th className="sort" onClick={() => handleSortByColumn("status")}>
                        {t("table.status")} {renderSortingIcon("status")}
                      </th>
                      <th>{t("table.action")}</th>
                    </tr>
                  </thead>

                  <tbody>
                    {purchases.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="text-center text-muted py-5">
                          {t("purchases.empty")}
                        </td>
                      </tr>
                    ) : (
                      purchases.map((item, index) => (
                        <tr key={item.uuid}>
                          <td>
                            {pagination.perPage * (pagination.currentPage - 1) + (index + 1)}
                          </td>
                          <td>
                            <div className="fw-medium">{item.productName}</div>
                            <small className="text-muted">{item.productSku}</small>
                          </td>
                          <td>
                            <StatusBadge tone="info" uppercase={false} label={item.itemType || "General"} />
                          </td>
                          <td>{item.quantity}</td>
                          <td>{formatCurrency(item.totalAmount)}</td>
                          <td>
                            <Badge bg="success">+{item.pointsEarned} pts</Badge>
                          </td>
                          <td className="text-muted">
                            {formatDisplayDate(item.purchaseDate)}
                          </td>
                          <td>
                            <StatusBadge status={item.status} />
                          </td>
                          <td>
                            <ActionIconButton
                              tooltip={t("tooltip.view")}
                              variant="info"
                              className="btn-soft-info"
                              icon="ri-eye-fill"
                              onClick={() => openReceipt(item.uuid)}
                            />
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

      <Modal show={!!selectedPurchase} onHide={() => setSelectedPurchase(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fs-6 fw-bold">{t("purchases.details_title")}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {modalLoading ? (
            <div className="text-center py-4">
              <Spinner animation="border" size="sm" />
            </div>
          ) : selectedPurchase ? (
            <Table bordered size="sm" className="mb-0">
              <tbody>
                <tr>
                  <th style={{ width: "38%" }}>Product</th>
                  <td>{selectedPurchase.productName || "-"}</td>
                </tr>
                <tr>
                  <th>SKU</th>
                  <td>
                    <code>{selectedPurchase.productSku || "-"}</code>
                  </td>
                </tr>
                <tr>
                  <th>Classification</th>
                  <td>{selectedPurchase.itemType || "General"}</td>
                </tr>
                <tr>
                  <th>Quantity</th>
                  <td>{selectedPurchase.quantity ?? 0}</td>
                </tr>
                <tr>
                  <th>Unit Price</th>
                  <td>{formatCurrency(selectedPurchase.unitPrice)}</td>
                </tr>
                <tr>
                  <th>Total Amount</th>
                  <td className="fw-bold">{formatCurrency(selectedPurchase.totalAmount)}</td>
                </tr>
                <tr>
                  <th>Points Earned</th>
                  <td>
                    <Badge bg="success">+{selectedPurchase.pointsEarned ?? 0} pts</Badge>
                  </td>
                </tr>
                <tr>
                  <th>Date</th>
                  <td>{formatDisplayDate(selectedPurchase.purchaseDate)}</td>
                </tr>
                <tr>
                  <th>Status</th>
                  <td className="text-uppercase">{selectedPurchase.status || "-"}</td>
                </tr>
              </tbody>
            </Table>
          ) : null}
        </Modal.Body>
        <Modal.Footer>
          <Button size="sm" variant="secondary" onClick={() => setSelectedPurchase(null)}>
            {t("button.close")}
          </Button>
        </Modal.Footer>
      </Modal>
    </LayoutWrapper>
  );
};

export default Purchases;
