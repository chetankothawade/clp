import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Row, Col, Card, Table, Button, Badge } from "react-bootstrap";

import LayoutWrapper from "../components/LayoutWrapper";
import { SkeletonLayout, SkeletonDetails } from "../../../components/Skeleton";
import productService from "../../../services/productService";
import { isApiSuccess } from "../../../utils/apiResponse";
import { formatDisplayDate } from "../../../utils/helpers";

const ViewProduct = () => {
  const { uuid } = useParams();
  const [searchParams] = useSearchParams();
  const page = searchParams.get("page") || "1";
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    productService
      .get(uuid, { signal: controller.signal })
      .then((response) => {
        if (isApiSuccess(response) && response.data?.data) {
          setProduct(response.data.data.product || response.data.data);
        } else {
          toast.error(response?.data?.message || "Product not found");
          navigate("/admin/products");
        }
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        toast.error(error.response?.data?.message || "Failed to fetch product");
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [uuid, navigate]);

  const backPath = `/admin/products?page=${page}`;
  const formattedPrice =
    product?.price != null && Number.isFinite(Number(product.price))
      ? `₹${Number(product.price).toFixed(2)}`
      : "N/A";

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
                <h4 className="mb-0">View Product</h4>
                <div className="page-title-right">
                  <ol className="breadcrumb m-0">
                    <li className="breadcrumb-item">
                      <Link to="/admin/dashboard">Dashboard</Link>
                    </li>
                    <li className="breadcrumb-item">
                      <Link to={backPath}>Products</Link>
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
                  {product ? (
                    <Table bordered responsive className="mb-0">
                      <tbody>
                        <tr>
                          <th style={{ width: "25%" }}>Name</th>
                          <td>{product.name || "N/A"}</td>
                        </tr>
                        <tr>
                          <th>SKU</th>
                          <td>
                            <code>{product.sku || "N/A"}</code>
                          </td>
                        </tr>
                        <tr>
                          <th>Category</th>
                          <td>{product.category?.name || "N/A"}</td>
                        </tr>
                        <tr>
                          <th>Price</th>
                          <td>{formattedPrice}</td>
                        </tr>
                        <tr>
                          <th>Loyalty Points</th>
                          <td>{product.loyalty_points ?? 0}</td>
                        </tr>
                        <tr>
                          <th>Status</th>
                          <td>
                            <Badge bg={product.status === "active" ? "success" : "secondary"}>
                              {product.status}
                            </Badge>
                          </td>
                        </tr>
                        <tr>
                          <th>Description</th>
                          <td>{product.description || "N/A"}</td>
                        </tr>
                        <tr>
                          <th>Created At</th>
                          <td>{formatDisplayDate(product.createdAt || product.created_at)}</td>
                        </tr>
                      </tbody>
                    </Table>
                  ) : (
                    <div className="text-center text-muted py-4">Product not found.</div>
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

export default ViewProduct;
