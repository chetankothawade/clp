import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Row, Col, Card, Table, Button, Badge } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import { SkeletonLayout, SkeletonDetails } from "../../../components/Skeleton";
import rewardService from "../../../services/rewardService";
import { isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const ViewReward = () => {
  const { t } = useTranslation();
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
                <h4 className="mb-0">{t("rewards.view_title")}</h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">{t("breadcrumb.dashboard")}</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={backPath}>{t("rewards.title")}</Link>
                    </li>
                    <li className="breadcrumb-item active">{t("breadcrumb.view")}</li>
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
                          <th style={{ width: "25%" }}>{t("table.name")}</th>
                          <td>{reward.name || t("common.na")}</td>
                        </tr>
                        <tr>
                          <th>{t("rewards.type_label")}</th>
                          <td className="text-uppercase">{rewardType || t("common.na")}</td>
                        </tr>
                        <tr>
                          <th>{t("rewards.points_required_label")}</th>
                          <td>{pointsRequired}</td>
                        </tr>
                        <tr>
                          <th>{t("rewards.stock_label")}</th>
                          <td>{reward.stock ?? 0}</td>
                        </tr>
                        <tr>
                          <th>{t("rewards.expiry_col")}</th>
                          <td>{expiryDate ? formatDisplayDate(expiryDate) : t("rewards.no_expiry")}</td>
                        </tr>
                        <tr>
                          <th>{t("table.status")}</th>
                          <td>
                            <Badge bg={reward.status === "active" ? "success" : "secondary"}>
                              {reward.status}
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <th>{t("rewards.description_label")}</th>
                          <td>{reward.description || t("common.na")}</td>
                        </tr>
                        <tr>
                          <th>{t("table.created_at")}</th>
                          <td>{formatDisplayDate(reward.createdAt || reward.created_at)}</td>
                        </tr>
                      </tbody>
                    </Table>
                  ) : (
                    <div className="text-center text-muted py-4">{t("rewards.not_found")}</div>
                  )}

                  <div className="mt-4 d-flex justify-content-end">
                    <Button variant="secondary" onClick={() => navigate(backPath)}>
                      {t("button.back_to_list")}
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
