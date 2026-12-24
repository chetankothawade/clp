import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3060,
    open: true,
    headers: SECURITY_HEADERS,
    proxy: {
      "/uploads": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
  preview: {
    headers: SECURITY_HEADERS,
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "react-vendor", test: /[\\/]node_modules[\\/](react|react-dom|react-router-dom)[\\/]/ },
            { name: "redux-vendor", test: /[\\/]node_modules[\\/](@reduxjs[\\/]toolkit|react-redux)[\\/]/ },
            { name: "ui-vendor", test: /[\\/]node_modules[\\/](react-bootstrap|bootstrap)[\\/]/ },
            { name: "ckeditor-vendor", test: /[\\/]node_modules[\\/](@ckeditor)[\\/]/ },
          ],
        },
      },
    },
  },
});
