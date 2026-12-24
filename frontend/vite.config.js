import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3060,
    open: true,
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
  build: {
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
