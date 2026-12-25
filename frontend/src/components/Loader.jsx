// src/components/Loader.jsx
import React from "react";
import { Spinner } from "react-bootstrap";

const Loader = ({ message = "Loading..." }) => {
  return (
    <div
      id="elmLoader"
      className="d-flex flex-column align-items-center justify-content-center my-4 w-100"
      role="status"
    >
      <Spinner animation="border" variant="primary" className="avatar-sm" aria-hidden="true" />
      <span className="visually-hidden">{message}</span>
    </div>
  );
};

export default Loader;
