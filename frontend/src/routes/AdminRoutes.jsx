import React, { lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "../components/ProtectedRoute";
import { Page403, Page404, Page500 } from "../pages/common/errors/Index";

const Dashboard = lazy(() => import("../pages/admin/dashboard/Dashboard"));
const List = lazy(() => import("../pages/admin/users/List"));
const Create = lazy(() => import("../pages/admin/users/Create"));
const Edit = lazy(() => import("../pages/admin/users/Edit"));
const View = lazy(() => import("../pages/admin/users/View"));
const Profile = lazy(() => import("../pages/admin/users/Profile"));

const ListModule = lazy(() => import("../pages/admin/modules/List"));
const CreateModule = lazy(() => import("../pages/admin/modules/Create"));
const EditModule = lazy(() => import("../pages/admin/modules/Edit"));
const ViewModule = lazy(() => import("../pages/admin/modules/View"));
const ModuleAccess = lazy(() => import("../pages/admin/modules/ModuleAccess"));
const RoleModuleAccess = lazy(() => import("../pages/admin/modules/RoleModuleAccess"));

function AdminRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/dashboard" element={<Dashboard />} />

      <Route path="/user" element={<ProtectedRoute element={<List />} permission="view" module="Users" />} />
      <Route path="/users" element={<Navigate to="/admin/user" replace />} />
      <Route path="/user/create" element={<ProtectedRoute element={<Create />} permission="create" module="Users" />} />
      <Route path="/user/edit/:uuid" element={<ProtectedRoute element={<Edit />} permission="edit" module="Users" />} />
      <Route path="/user/view/:uuid" element={<ProtectedRoute element={<View />} permission="view" module="Users" />} />
      <Route path="/user/profile/:uuid" element={<Profile />} />

      <Route path="/module" element={<ProtectedRoute element={<ListModule />} permission="view" module="Modules" />} />
      <Route path="/modules" element={<Navigate to="/admin/module" replace />} />
      <Route path="/module/:uuid" element={<ProtectedRoute element={<ListModule />} permission="view" module="Modules" />} />
      <Route path="/module/create" element={<ProtectedRoute element={<CreateModule />} permission="create" module="Modules" />} />
      <Route path="/module/edit/:uuid" element={<ProtectedRoute element={<EditModule />} permission="edit" module="Modules" />} />
      <Route path="/module/view/:uuid" element={<ProtectedRoute element={<ViewModule />} permission="view" module="Modules" />} />

      <Route path="/module/permission" element={<ProtectedRoute element={<ModuleAccess />} allowedRoles={["super_admin"]} />} />
      <Route path="/module/permission/:uuid" element={<ProtectedRoute element={<ModuleAccess />} allowedRoles={["super_admin"]} />} />
      <Route path="/module/permission/role" element={<ProtectedRoute element={<RoleModuleAccess />} allowedRoles={["super_admin"]} />} />

      <Route path="/server_error" element={<Page500 />} />
      <Route path="/forbidden" element={<Page403 />} />
      <Route path="*" element={<Page404 />} />
    </Routes>
  );
}

export default AdminRoutes;
