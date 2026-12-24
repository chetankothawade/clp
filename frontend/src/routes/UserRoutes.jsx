import React, { lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { Page403, Page404, Page500 } from "../pages/common/errors/Index";

const Dashboard = lazy(() => import("../pages/admin/dashboard/Dashboard"));
const Profile = lazy(() => import("../pages/admin/users/Profile"));

function UserRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/profile/:uuid" element={<Profile />} />

      <Route path="/server_error" element={<Page500 />} />
      <Route path="/forbidden" element={<Page403 />} />
      <Route path="*" element={<Page404 />} />
    </Routes>
  );
}

export default UserRoutes;
