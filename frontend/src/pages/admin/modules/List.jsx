import React, { useEffect, useState, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { Row, Col, Card, Button, Table } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import Pagination from "../../../components/Pagination";
import PageHeader from "../../../components/PageHeader";
import SearchInput from "../../../components/SearchInput";
import ActionIconButton from "../../../components/ActionIconButton";
import StatusBadge from "../../../components/StatusBadge";
import { SkeletonLayout, SkeletonTable } from "../../../components/Skeleton";

// Services
import moduleService, { normalizeModule } from "../../../services/moduleService";
import { extractPagination, isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

// Hooks
import useTableQueryState from "../../../hooks/useTableQueryState";
import useAccess from "../../../hooks/useAccess";

const ModuleList = () => {

    const { uuid: parentId } = useParams(); // parent module id for sub-modules

    /* ----------------- Local State ----------------- */
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [modules, setModules] = useState([]);
    const [pagination, setPagination] = useState({
        perPage: 10,
        currentPage: 1,
        totalPages: 0,
    });

    /* ----------------- Hooks ----------------- */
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
    const canCreate = useAccess("Modules", "create");
    const canEdit = useAccess("Modules", "edit");
    const canDelete = useAccess("Modules", "delete");
    const canStatus = useAccess("Modules", "status");
    const canView = useAccess("Modules", "view");


    /* ---------------------------------------------------------
       FETCH MODULES  (SERVICE)
    --------------------------------------------------------- */
    useEffect(() => {
        const controller = new AbortController();
        const params = {
            page,
            search: debouncedSearch,
            sortedField,
            sortedBy,
        };

        moduleService
            .list(parentId, params, { signal: controller.signal })
            .then((response) => {
                if (isApiSuccess(response)) {
                    const rawList = response.data?.data || [];
                    setModules(Array.isArray(rawList) ? rawList.map(normalizeModule) : []);
                    setPagination(extractPagination(response.data));
                }
            })
            .catch((error) => {
                if (error?.code === "ERR_CANCELED") return;
                toast.error(error.response?.data?.message || "Failed to fetch modules");
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [page, debouncedSearch, sortedField, sortedBy, parentId, reloadKey]);

    /* ---------------------------------------------------------
       DELETE MODULE (SERVICE)
    --------------------------------------------------------- */
    const deleteModule = useCallback(
        async (id) => {
            const confirm = await Swal.fire({
                title: "Are you sure?",
                text: "This action cannot be undone!",
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Yes, delete!",
            });

            if (!confirm.isConfirmed) return;

            try {
                const response = await moduleService.delete(id);

                if (isApiSuccess(response)) {
                    toast.success("Module deleted");
                    setReloadKey((k) => k + 1);
                }

            } catch (error) {
                toast.error(error.response?.data?.message || "Failed to delete module");
            }
        },
        []
    );

    /* ---------------------------------------------------------
       TOGGLE STATUS (SERVICE)
    --------------------------------------------------------- */
    const toggleStatus = useCallback(
        async (id, status) => {
            const next = status === "active" ? "inactive" : "active";

            const confirm = await Swal.fire({
                title: "Are you sure?",
                text: `Mark module as ${next}?`,
                icon: "warning",
                showCancelButton: true,
                confirmButtonText: "Yes",
            });

            if (!confirm.isConfirmed) return;

            try {
                const response = await moduleService.updateStatus(id, next);

                if (isApiSuccess(response)) {
                    toast.success(`Module marked as ${next}`);
                    setReloadKey((k) => k + 1);
                }

            } catch (error) {
                toast.error(error.message || "Failed to update status");
            }
        },
        []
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
                        title={parentId ? "Sub Modules" : "Modules"}
                        breadcrumbs={[
                            { label: "Dashboard", to: "/admin/dashboard" },
                            { label: parentId ? "Sub Modules" : "Modules", active: true },
                        ]}
                    />

                    {/* Search + Add */}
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

                                        <Col sm="auto" className="ms-auto d-flex gap-2">

                                            {canCreate && (
                                                <Button
                                                    as={Link}
                                                    to={
                                                        parentId
                                                            ? `/admin/module/create?parentId=${parentId}`
                                                            : "/admin/module/create"
                                                    }
                                                    variant="outline-success"
                                                    className="btn-soft-success"
                                                >
                                                    <i className="ri-add-line me-1 align-bottom" aria-hidden="true" />
                                                    {parentId ? "Add Sub Module" : "Add Module"}
                                                </Button>
                                            )}

                                            {parentId && (
                                                <Button
                                                    as={Link}
                                                    to="/admin/module"
                                                    variant="secondary"
                                                >
                                                    <i className="ri-arrow-go-back-line me-1" aria-hidden="true" />
                                                    Back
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
                                                        { label: "Name", field: "name", width: "20%" },
                                                        { label: "Route", field: "url", width: "20%" },
                                                        { label: "Icon", field: "icon", width: "12%" },
                                                        { label: "Sequence", field: "seqNo", width: "10%" },
                                                        { label: "Created", field: "createdAt", width: "15%" },
                                                    ].map((col) => (
                                                        <th
                                                            key={col.field}
                                                            className="sort"
                                                            onClick={() => handleSortByColumn(col.field)}
                                                        >
                                                            {col.label} {renderSortingIcon(col.field)}
                                                        </th>
                                                    ))}

                                                    <th>Status</th>
                                                    <th>Action</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {modules.length === 0 ? (
                                                    <tr>
                                                        <td colSpan={8} className="text-center text-muted py-5">
                                                            No modules found.
                                                        </td>
                                                    </tr>
                                                ) : (
                                                    modules.map((m, i) => (
                                                        <tr key={m.uuid}>
                                                            <td>
                                                                {pagination.perPage * (pagination.currentPage - 1) +
                                                                    (i + 1)}
                                                            </td>

                                                            <td>{m.name}</td>
                                                            <td>{m.url}</td>
                                                            <td>{m.icon}</td>
                                                            <td>{m.seq_no}</td>
                                                            <td>{formatDisplayDate(m.createdAt || m.created_at)}</td>

                                                            <td>
                                                                <StatusBadge status={m.status} />
                                                            </td>

                                                            <td>
                                                                <div className="d-flex gap-2">
                                                                    {/* STATUS */}
                                                                    {canStatus && (
                                                                        <ActionIconButton
                                                                            tooltip={m.status === "active" ? "Deactivate Module" : "Activate Module"}
                                                                            variant={m.status === "active" ? "success" : "secondary"}
                                                                            className={m.status === "active" ? "btn-soft-success" : "btn-soft-secondary"}
                                                                            icon={m.status === "active" ? "ri-checkbox-circle-line" : "ri-close-circle-line"}
                                                                            onClick={() => toggleStatus(m.uuid, m.status)}
                                                                        />
                                                                    )}

                                                                    {/* VIEW */}
                                                                    {canView && (
                                                                        <ActionIconButton
                                                                            tooltip="View Module"
                                                                            variant="info"
                                                                            className="btn-soft-info"
                                                                            icon="ri-eye-fill"
                                                                            to={`/admin/module/view/${m.uuid}?page=${page}`}
                                                                        />
                                                                    )}

                                                                    {/* EDIT */}
                                                                    {canEdit && (
                                                                        <ActionIconButton
                                                                            tooltip="Edit Module"
                                                                            variant="warning"
                                                                            className="btn-soft-warning"
                                                                            icon="ri-pencil-fill"
                                                                            to={
                                                                                parentId
                                                                                    ? `/admin/module/edit/${m.uuid}?page=${page}&parentId=${parentId}`
                                                                                    : `/admin/module/edit/${m.uuid}?page=${page}`
                                                                            }
                                                                        />
                                                                    )}

                                                                    {/* DELETE */}
                                                                    {canDelete && (
                                                                        <ActionIconButton
                                                                            tooltip="Delete Module"
                                                                            variant="danger"
                                                                            className="btn-soft-danger"
                                                                            icon="ri-delete-bin-fill"
                                                                            onClick={() => deleteModule(m.uuid)}
                                                                        />
                                                                    )}

                                                                    {/* SUB-MODULE LIST */}
                                                                    {!parentId && m.is_sub_module === "N" && (
                                                                        <ActionIconButton
                                                                            tooltip="View Sub-Modules"
                                                                            variant="primary"
                                                                            className="btn-soft-primary"
                                                                            icon="ri-file-list-2-line"
                                                                            to={`/admin/module/${m.id}`}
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

export default ModuleList;
