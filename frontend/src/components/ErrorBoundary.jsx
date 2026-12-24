import React from "react";
import { Alert, Button, Container } from "react-bootstrap";
import { isAdminPath } from "../utils/portal";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected application error.",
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
            <Alert.Heading>Something went wrong</Alert.Heading>
            <p className="mb-3">{this.state.errorMessage}</p>
            <Button variant="primary" size="sm" onClick={this.handleReload}>
              Return to Dashboard
            </Button>
          </Alert>
        </Container>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
