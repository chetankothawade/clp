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

const ListCategory = lazy(() => import("../pages/admin/categories/List"));
const CreateCategory = lazy(() => import("../pages/admin/categories/Create"));
const EditCategory = lazy(() => import("../pages/admin/categories/Edit"));
const ViewCategory = lazy(() => import("../pages/admin/categories/View"));

const ListCms = lazy(() => import("../pages/admin/cms/List"));
const CreateCms = lazy(() => import("../pages/admin/cms/Create"));
const EditCms = lazy(() => import("../pages/admin/cms/Edit"));
const ViewCms = lazy(() => import("../pages/admin/cms/View"));

const ListProduct = lazy(() => import("../pages/admin/products/List"));
const CreateProduct = lazy(() => import("../pages/admin/products/Create"));
const EditProduct = lazy(() => import("../pages/admin/products/Edit"));
const ViewProduct = lazy(() => import("../pages/admin/products/View"));

const ListReward = lazy(() => import("../pages/admin/rewards/List"));
const CreateReward = lazy(() => import("../pages/admin/rewards/Create"));
const EditReward = lazy(() => import("../pages/admin/rewards/Edit"));
const ViewReward = lazy(() => import("../pages/admin/rewards/View"));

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

      <Route path="/categories" element={<ProtectedRoute element={<ListCategory />} permission="view" module="Categories" />} />
      <Route path="/category" element={<Navigate to="/admin/categories" replace />} />
      <Route path="/categories/create" element={<ProtectedRoute element={<CreateCategory />} permission="create" module="Categories" />} />
      <Route path="/categories/edit/:uuid" element={<ProtectedRoute element={<EditCategory />} permission="edit" module="Categories" />} />
      <Route path="/categories/view/:uuid" element={<ProtectedRoute element={<ViewCategory />} permission="view" module="Categories" />} />
      <Route path="/categories/:parentId" element={<ProtectedRoute element={<ListCategory />} permission="view" module="Categories" />} />

      <Route path="/cms" element={<ProtectedRoute element={<ListCms />} permission="view" module="CMS" />} />
      <Route path="/cms/create" element={<ProtectedRoute element={<CreateCms />} permission="create" module="CMS" />} />
      <Route path="/cms/edit/:uuid" element={<ProtectedRoute element={<EditCms />} permission="edit" module="CMS" />} />
      <Route path="/cms/view/:uuid" element={<ProtectedRoute element={<ViewCms />} permission="view" module="CMS" />} />

      <Route path="/products" element={<ProtectedRoute element={<ListProduct />} permission="view" module="Products" />} />
      <Route path="/product" element={<Navigate to="/admin/products" replace />} />
      <Route path="/products/create" element={<ProtectedRoute element={<CreateProduct />} permission="create" module="Products" />} />
      <Route path="/products/edit/:uuid" element={<ProtectedRoute element={<EditProduct />} permission="edit" module="Products" />} />
      <Route path="/products/view/:uuid" element={<ProtectedRoute element={<ViewProduct />} permission="view" module="Products" />} />

      <Route path="/rewards" element={<ProtectedRoute element={<ListReward />} permission="view" module="Rewards" />} />
      <Route path="/reward" element={<Navigate to="/admin/rewards" replace />} />
      <Route path="/rewards/create" element={<ProtectedRoute element={<CreateReward />} permission="create" module="Rewards" />} />
      <Route path="/rewards/edit/:uuid" element={<ProtectedRoute element={<EditReward />} permission="edit" module="Rewards" />} />
      <Route path="/rewards/view/:uuid" element={<ProtectedRoute element={<ViewReward />} permission="view" module="Rewards" />} />

      <Route path="/server_error" element={<Page500 />} />
      <Route path="/forbidden" element={<Page403 />} />
      <Route path="*" element={<Page404 />} />
    </Routes>
  );
}

export default AdminRoutes;
