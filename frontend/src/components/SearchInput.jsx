import React from "react";
import { Form } from "react-bootstrap";

const SearchInput = ({ value, onChange, placeholder = "Search...", ariaLabel }) => (
  <div className="search-box">
    <Form.Control
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      aria-label={ariaLabel || placeholder}
    />
    <i className="ri-search-line search-icon" aria-hidden="true" />
  </div>
);

export default React.memo(SearchInput);
