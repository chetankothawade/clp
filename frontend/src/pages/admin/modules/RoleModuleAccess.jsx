import { useEffect, useState } from "react";
import { Row, Col, Card, Table, Form } from "react-bootstrap";
import toast from "react-hot-toast";

import LayoutWrapper from "../components/LayoutWrapper";
import PageHeader from "../../../components/PageHeader";
import permissionService from "../../../services/permissionService";
import { isApiSuccess } from "../../../utils/apiResponse";
import { SkeletonTableList } from "../../../components/Skeleton";

const RoleModuleAccess = () => {
  const [modules, setModules] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);

  /* -------------------------------------------------------------------------- */
  /*                              Fetch Matrix                                  */
  /* -------------------------------------------------------------------------- */
  useEffect(() => {
    const controller = new AbortController();

    permissionService
      .getRoleModuleMatrix({ signal: controller.signal })
      .then((response) => {
        const { data } = response;
        const payload = data?.data;

        if (isApiSuccess(response) && payload) {
          setRoles(payload.roles || []);
          setModules(payload.modules || []);
        } else {
          setRoles([]);
          setModules([]);
          toast.error(data?.message || "Failed to load permission matrix");
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error("Failed to load permission matrix");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  /* -------------------------------------------------------------------------- */
  /*                           Toggle Permission                                 */
  /* -------------------------------------------------------------------------- */
  const togglePermission = async (role, moduleId, enabled) => {
    setModules((prev) =>
      prev.map((m) =>
        m.id === moduleId
          ? {
            ...m,
            permissions: {
              ...m.permissions,
              [role]: enabled,
            },
          }
          : m
      )
    );

    try {
      await permissionService.toggleRoleModule({
        role,
        moduleId,
        enabled,
      });
    } catch {
      setModules((prev) =>
        prev.map((m) =>
          m.id === moduleId
            ? {
              ...m,
              permissions: {
                ...m.permissions,
                [role]: !enabled,
              },
            }
            : m
        )
      );
      toast.error("Failed to update permission");
    }
  };

  /* -------------------------------------------------------------------------- */
  /*                                  Render                                    */
  /* -------------------------------------------------------------------------- */
  return (
    <LayoutWrapper>
      {/* Header */}
      <PageHeader
        title="Role Module Access"
        breadcrumbs={[
          { label: "Dashboard", to: "/admin/dashboard" },
          { label: "Role Module Access", active: true },
        ]}
      />

      <Row>
        <Col>
          <Card className="shadow-sm">
            <Card.Body>
              {loading ? (
                <SkeletonTableList rows={4} columns={roles.length > 0 ? roles.length + 1 : 4} />
              ) : (
                <Table bordered hover responsive className="text-center">
                  <thead className="table-light">
                    <tr>
                      <th className="text-start">Module</th>
                      {roles.map((role) => (
                        <th key={role}>
                          {role.replace("_", " ").toUpperCase()}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {modules.map((module) => (
                      <tr key={module.id}>
                        <td className="text-start">{module.name}</td>

                        {roles.map((role) => (
                          <td key={role}>
                            <Form.Check
                              disabled={role === "super_admin" || module.name === "Dashboard"}
                              type="checkbox"
                              checked={Boolean(module?.permissions?.[role])}
                              onChange={(e) => togglePermission(role, module.id, e.target.checked)}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </LayoutWrapper>
  );
};

export default RoleModuleAccess;
