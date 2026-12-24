import express from 'express';
import {
  createProduct,
  getProduct,
  listProducts,
  updateProduct,
  updateProductStatus,
} from '../controllers/product.controller.js';
import authorizeRoles from '../middlewares/authorizeRoles.js';
import isAuthenticated from '../middlewares/isAuthenticated.js';
import { validateRequest } from '../middlewares/validateRequest.js';

const router = express.Router();
const authenticatedRoles = [isAuthenticated, authorizeRoles('user', 'admin', 'super_admin')];
const adminOnly = [isAuthenticated, authorizeRoles('admin', 'super_admin')];

// Admins manage products; customers can browse active products for manual purchase entry.
router.route('/').post(...adminOnly, validateRequest('product.create'), createProduct).get(...authenticatedRoles, validateRequest('product.list'), listProducts);
router.route('/:uuid').get(...authenticatedRoles, validateRequest('product.get'), getProduct).put(...adminOnly, validateRequest('product.update'), updateProduct);
router.route('/:uuid/status').patch(...adminOnly, validateRequest('product.status'), updateProductStatus);

export default router;
