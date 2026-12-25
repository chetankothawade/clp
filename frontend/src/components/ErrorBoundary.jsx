import React from "react";
import { Alert, Button, Container } from "react-bootstrap";
import i18n from "../i18n";
import { isAdminPath } from "../utils/portal";

/**
 * Top-level error boundary resetting safely to the active portal dashboard while masking details in prod.
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage:
        import.meta.env.DEV && error?.message
          ? error.message
          : i18n.t("errors.generic"),
    };
  }

  handleReload = () => {
    this.setState({ hasError: false, errorMessage: "" });
    window.location.assign(
      isAdminPath(window.location.pathname) ? "/admin/dashboard" : "/dashboard"
    );
  };

  render() {
    if (this.state.hasError) {
      return (
        <Container className="py-5">
          <Alert variant="danger" className="shadow-sm">
            <Alert.Heading>{i18n.t("errors.generic")}</Alert.Heading>
            {import.meta.env.DEV && this.state.errorMessage && (
              <p className="mb-3">{this.state.errorMessage}</p>
            )}
            <Button variant="primary" size="sm" onClick={this.handleReload}>
              {i18n.t("errors.return_dashboard")}
            </Button>
          </Alert>
        </Container>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
