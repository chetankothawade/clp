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
import cmsService from "../../../services/cmsService";
import useTableQueryState from "../../../hooks/useTableQueryState";
import useAccess from "../../../hooks/useAccess";
import { extractPagination, isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const CmsList = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [cmsPages, setCmsPages] = useState([]);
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

  const canCreate = useAccess("CMS", "create");
  const canEdit = useAccess("CMS", "edit");
  const canDelete = useAccess("CMS", "delete");
  const canStatus = useAccess("CMS", "status");
  const canView = useAccess("CMS", "view");

  useEffect(() => {
    const controller = new AbortController();
    const params = {
      page,
      search: debouncedSearch,
      sortedField,
      sortedBy,
    };

    cmsService
      .list(params, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response)) {
          const list = response.data?.data?.cms || [];
          setCmsPages(Array.isArray(list) ? list : []);
          setPagination(extractPagination(response.data));
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || "Failed to fetch CMS pages");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [page, debouncedSearch, sortedField, sortedBy, reloadKey]);

  const deleteCms = useCallback(async (uuid) => {
    const confirm = await Swal.fire({
      title: t("swal.confirm_title"),
      text: t("swal.delete_text"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("swal.confirm_delete"),
    });

    if (!confirm.isConfirmed) return;

    try {
      const response = await cmsService.delete(uuid);
      if (isApiSuccess(response)) {
        toast.success(response?.data?.message || "CMS page deleted");
        setReloadKey((k) => k + 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete CMS page");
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
      const response = await cmsService.updateStatus(uuid, next);
      if (isApiSuccess(response)) {
        toast.success(`CMS page marked as ${next}`);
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
          <SkeletonTable rows={10} columnCount={1} />
        </SkeletonLayout>
      ) : (
        <>
          <Row>
            <Col>
              <div className="page-title-box d-flex align-items-center justify-content-between">
                <h4 className="mb-0">{t("cms.title")}</h4>

                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item active">{t("cms.title")}</li>
                  </ol>
                </div>
              </div>
            </Col>
          </Row>

          <Row>
            <Col>
              <Card className="shadow-sm">
                <Card.Header className="border-0">
                  <Row className="g-4 align-items-center">
                    <Col sm={4} md={3}>
                      <div className="search-box">
                        <Form.Control
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                          placeholder={t("placeholder.search")}
                        />
                        <i className="ri-search-line search-icon" />
                      </div>
                    </Col>

                    <Col sm="auto" className="ms-auto">
                      {canCreate && (
                        <Link to="/admin/cms/create" className="btn btn-soft-success">
                          <i className="ri-add-line me-1 align-bottom" />
                          {t("cms.add")}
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
                            { label: t("cms.page_title_label"), field: "title", width: "35%" },
                            { label: t("table.created"), field: "createdAt", width: "20%" },
                            { label: t("table.status"), field: "status", width: "15%" },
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
                          <th>{t("table.action")}</th>
                        </tr>
                      </thead>

                      <tbody>
                        {cmsPages.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center text-muted py-5">
                              {t("cms.empty")}
                            </td>
                          </tr>
                        ) : (
                          cmsPages.map((cms, i) => (
                            <tr key={cms.uuid}>
                              <td>
                                {pagination.perPage * (pagination.currentPage - 1) + (i + 1)}
                              </td>
                              <td className="fw-medium">{cms.title}</td>
                              <td className="text-muted">
                                {formatDisplayDate(cms.createdAt || cms.created_at)}
                              </td>
                              <td>
                                <span
                                  className={`text-uppercase badge ${
                                    cms.status === "active"
                                      ? "badge-soft-primary"
                                      : "badge-soft-secondary"
                                  }`}
                                >
                                  {cms.status}
                                </span>
                              </td>
                              <td>
                                <div className="d-flex gap-2">
                                  {canStatus && (
                                    <OverlayTrigger
                                      placement="top"
                                      overlay={
                                        <Tooltip>
                                          {cms.status === "active"
                                            ? "Deactivate Page"
                                            : "Activate Page"}
                                        </Tooltip>
                                      }
                                    >
                                      <Button
                                        size="sm"
                                        variant={cms.status === "active" ? "soft-success" : "soft-secondary"}
                                        onClick={() => toggleStatus(cms.uuid, cms.status)}
                                      >
                                        <i
                                          className={
                                            cms.status === "active"
                                              ? "ri-checkbox-circle-line"
                                              : "ri-close-circle-line"
                                          }
                                        />
                                      </Button>
                                    </OverlayTrigger>
                                  )}

                                  {canView && (
                                    <OverlayTrigger placement="top" overlay={<Tooltip>View Page</Tooltip>}>
                                      <Button
                                        size="sm"
                                        className="btn-soft-info"
                                        onClick={() =>
                                          navigate(`/admin/cms/view/${cms.uuid}?page=${page}`)
                                        }
                                      >
                                        <i className="ri-eye-fill" />
                                      </Button>
                                    </OverlayTrigger>
                                  )}

                                  {canEdit && (
                                    <OverlayTrigger placement="top" overlay={<Tooltip>Edit Page</Tooltip>}>
                                      <Button
                                        size="sm"
                                        className="btn-soft-warning"
                                        onClick={() =>
                                          navigate(`/admin/cms/edit/${cms.uuid}?page=${page}`)
                                        }
                                      >
                                        <i className="ri-pencil-fill" />
                                      </Button>
                                    </OverlayTrigger>
                                  )}

                                  {canDelete && (
                                    <OverlayTrigger placement="top" overlay={<Tooltip>Delete Page</Tooltip>}>
                                      <Button
                                        size="sm"
                                        className="btn-soft-danger"
                                        onClick={() => deleteCms(cms.uuid)}
                                      >
                                        <i className="ri-delete-bin-fill" />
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

export default CmsList;
