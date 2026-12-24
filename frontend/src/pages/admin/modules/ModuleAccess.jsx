import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Row, Col, Card, Form, Table, Button } from "react-bootstrap";
import toast from "react-hot-toast";
import Select from 'react-select'

import LayoutWrapper from "../components/LayoutWrapper";
import permissionService from "../../../services/permissionService";
import userService from "../../../services/userService";
import { isApiSuccess } from "../../../utils/apiResponse";

import { SkeletonDropdown, SkeletonTableList } from "../../../components/Skeleton";


const ModuleAccess = () => {
  const [users, setUsers] = useState([]);
  const [modules, setModules] = useState([]);
  const [userPermissions, setUserPermissions] = useState([]);

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingModules, setLoadingModules] = useState(false);

  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || 0;

  const [selectedUser, setSelectedUser] = useState("");
  const modulesControllerRef = useRef(null);

  /* -------------------------------------------------------------------------- */
  /*              Fetch Modules + Permissions For Selected User                 */
  /* -------------------------------------------------------------------------- */
  const fetchModules = useCallback(async (userUuid) => {
    modulesControllerRef.current?.abort();
    const controller = new AbortController();
    modulesControllerRef.current = controller;

    try {
      setLoadingModules(true);
      const response = await permissionService.getUserPermissionMatrix(userUuid, {
        signal: controller.signal,
      });
      const { data } = response;

      if (isApiSuccess(response)) {
        setModules(data?.data?.modules || []);
        setUserPermissions(data?.data?.userPermissions || []);
      }
    } catch (error) {
      if (error?.code === "ERR_CANCELED") return;
      toast.error("Failed to load modules");
    } finally {
      if (!controller.signal.aborted) {
        setLoadingModules(false);
      }
    }
  }, []);

  /* -------------------------------------------------------------------------- */
  /*                               Fetch Users List                             */
  /* -------------------------------------------------------------------------- */
  useEffect(() => {
    const controller = new AbortController();
    const fetchUsers = async () => {
      try {
        const response = await userService.getList({ signal: controller.signal });
        const { data } = response;

        if (isApiSuccess(response)) {
          const userList = data?.data?.users || data?.data || [];
          setUsers(Array.isArray(userList) ? userList : []);

          if (uuid && userList.some((u) => u.uuid === uuid)) {
            setSelectedUser(uuid);
            fetchModules(uuid);
          }
        }
      } catch (error) {
        if (error?.code === "ERR_CANCELED") return;
        toast.error("Failed to load users");
      }

      if (!controller.signal.aborted) {
        setLoadingUsers(false);
      }
    };

    fetchUsers();
    return () => {
      controller.abort();
      modulesControllerRef.current?.abort();
    };
  }, [uuid, fetchModules]);

  const handleUserChange = (value) => {
    const userUuid = value;
    setSelectedUser(userUuid);

    if (!userUuid) {
      modulesControllerRef.current?.abort();
      setModules([]);
      setUserPermissions([]);
      return;
    }

    fetchModules(userUuid);
  };

  const handlePermissionToggle = async (modulePermissionId, isChecked) => {
    if (!selectedUser) {
      toast.error("Please select a user first.");
      return;
    }

    setUserPermissions((prev) =>
      isChecked
        ? prev.includes(modulePermissionId)
          ? prev
          : [...prev, modulePermissionId]
        : prev.filter((id) => id !== modulePermissionId)
    );

    try {
      const response = await permissionService.toggleUserPermission({
        userId: selectedUser,
        modulePermissionId,
        isChecked,
      });

      if (isApiSuccess(response)) {
        toast.success("Permission updated!");
      } else {
        setUserPermissions((prev) =>
          isChecked
            ? prev.filter((id) => id !== modulePermissionId)
            : [...prev, modulePermissionId]
        );
        toast.error("Failed to update permission");
      }
    } catch {
      setUserPermissions((prev) =>
        isChecked
          ? prev.filter((id) => id !== modulePermissionId)
          : [...prev, modulePermissionId]
      );
      toast.error("Error updating permission");
    }
  };

  const permissionHeaders = useMemo(
    () => (modules.length > 0 ? modules[0].permissions : []),
    [modules]
  );

  const userOptions = useMemo(
    () => users.map((u) => ({ value: u.uuid, label: u.name })),
    [users]
  );
  /* -------------------------------------------------------------------------- */
  /*                                  Render                                    */
  /* -------------------------------------------------------------------------- */
  return (
    <LayoutWrapper>
      {/* Header */}
      <div className="row">
        <div className="col-12">
          <div className="page-title-box d-sm-flex align-items-center justify-content-between">
            <h4 className="mb-0">Module Access Permissions</h4>
            <div className="page-title-right">
              <ol className="breadcrumb m-0">
                <li className="breadcrumb-item">
                  <Link to="/admin/dashboard">Dashboard</Link>
                </li>
                <li className="breadcrumb-item active">Module Access Permissions</li>
              </ol>
            </div>
          </div>
        </div>
      </div>

      <Row>
        <Col>
          <Card className="shadow-sm">
            <Card.Header>
              <Col sm={3}>
                {loadingUsers ? (
                  <SkeletonDropdown />
                ) : (
                  <Select
                    options={[{ value: "", label: "Select User" }, ...userOptions]}
                    value={userOptions.find((opt) => opt.value === selectedUser) || null}
                    onChange={(option) => handleUserChange(option?.value)}
                    placeholder="Select User"
                    className="scip-react-select"
                    classNamePrefix="scip-rs"
                  />
                )}
              </Col>
            </Card.Header>

            <Card.Body>
              {/* TABLE LOADING SKELETON */}
              {loadingModules ? (
                <SkeletonTableList rows={6} columns={6} />
              ) : !selectedUser ? (
                <div className="text-muted">Please select a user to view permissions.</div>
              ) : (
                <Table bordered hover className="align-middle text-center">
                  <thead className="table-light">
                    <tr>
                      <th style={{ width: "20%" }}>Module</th>
                      {permissionHeaders.map((p, i) => (
                        <th key={i}>
                          {p.action.charAt(0).toUpperCase() + p.action.slice(1)}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {modules.length === 0 ? (
                      <tr>
                        <td colSpan={permissionHeaders.length + 1} className="text-muted py-4">
                          No modules found
                        </td>
                      </tr>
                    ) : (
                      modules.map((mod) => (
                        <tr key={mod.uuid || mod.id}>
                          <td className="text-start">{mod.displayName || mod.name}</td>

                          {mod.permissions.map((perm) => {
                            const checked = userPermissions.includes(
                              perm.modulePermissionId
                            );

                            return (
                              <td key={perm.modulePermissionId}>
                                <Form.Check
                                  type="checkbox"
                                  checked={checked}
                                  onChange={(e) =>
                                    handlePermissionToggle(
                                      perm.modulePermissionId,
                                      e.target.checked
                                    )
                                  }
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>

          {page > 0 && (
            <div className="text-end mb-4">
              <Button as={Link} to={`/admin/user?page=${page}`} variant="secondary">
                Back to List
              </Button>
            </div>
          )}
        </Col>
      </Row>
    </LayoutWrapper>
  );
};

export default ModuleAccess;
