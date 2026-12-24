import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Row, Col, Card, Table, Button, Badge } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import { SkeletonLayout, SkeletonDetails } from "../../../components/Skeleton";
import rewardService from "../../../services/rewardService";
import { isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const ViewReward = () => {
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || "1";
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [reward, setReward] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    rewardService
      .get(uuid, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response) && response.data?.data) {
          setReward(response.data.data.reward || response.data.data);
        } else {
          toast.error(response?.data?.message || "Reward not found");
          navigate("/admin/rewards");
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || "Failed to fetch reward");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [uuid, navigate]);

  const backPath = `/admin/rewards?page=${page}`;
  const rewardType = reward?.rewardType ?? reward?.reward_type;
  const pointsRequired = reward?.pointsRequired ?? reward?.points_required ?? 0;
  const expiryDate = reward?.expiryDate ?? reward?.expiry_date;

  return (
    <LayoutWrapper>
      {loading ? (
        <SkeletonLayout>
          <SkeletonDetails fields={7} />
        </SkeletonLayout>
      ) : (
        <>
          <Row className="mb-3">
            <Col>
              <div className="page-title-box d-flex align-items-center justify-content-between">
                <h4 className="mb-0">View Reward</h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">Dashboard</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={backPath}>Rewards</Link>
                    </li>
                    <li className="breadcrumb-item active">View</li>
                  </ol>
                </div>
              </div>
            </Col>
          </Row>

          <Row>
            <Col lg={12}>
              <Card className="shadow-sm">
                <Card.Body>
                  {reward ? (
                    <Table bordered responsive className="mb-0">
                      <tbody>
                        <tr>
                          <th style={{ width: "25%" }}>Name</th>
                          <td>{reward.name || "N/A"}</td>
                        </tr>
                        <tr>
                          <th>Reward Type</th>
                          <td className="text-uppercase">{rewardType || "N/A"}</td>
                        </tr>
                        <tr>
                          <th>Points Required</th>
                          <td>{pointsRequired}</td>
                        </tr>
                        <tr>
                          <th>Stock</th>
                          <td>{reward.stock ?? 0}</td>
                        </tr>
                        <tr>
                          <th>Expiry Date</th>
                          <td>{expiryDate ? formatDisplayDate(expiryDate) : "No expiry"}</td>
                        </tr>
                        <tr>
                          <th>Status</th>
                          <td>
                            <Badge bg={reward.status === "active" ? "success" : "secondary"}>
                              {reward.status}
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <th>Description</th>
                          <td>{reward.description || "N/A"}</td>
                        </tr>
                        <tr>
                          <th>Created At</th>
                          <td>{formatDisplayDate(reward.createdAt || reward.created_at)}</td>
                        </tr>
                      </tbody>
                    </Table>
                  ) : (
                    <div className="text-center text-muted py-4">Reward not found.</div>
                  )}

                  <div className="mt-4 d-flex justify-content-end">
                    <Button variant="secondary" onClick={() => navigate(backPath)}>
                      Back to List
                    </Button>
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

export default ViewReward;
