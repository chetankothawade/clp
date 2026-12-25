// src/utils/http.jsx
import axios from "axios";

// Shared Axios client configured with base URL, cookie credentials, and a 30s timeout guard.
const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

export default http;
