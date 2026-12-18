import {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { USER_ROLES } from '../constants/roles.js'

export async function productRoutes(fastify, options) {
  // Public to authenticated staff
  fastify.get('/categories', { preHandler: [authenticateToken] }, getAllCategories)
  fastify.get('/', { preHandler: [authenticateToken] }, getAllProducts)
  fastify.get('/:id', { preHandler: [authenticateToken] }, getProductById)

  // Write operations (Admin/Managers only)
  fastify.post(
    '/categories',
    { preHandler: [authenticateToken, requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER)] },
    createCategory
  )
  fastify.put(
    '/categories/:id',
    { preHandler: [authenticateToken, requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER)] },
    updateCategory
  )
  fastify.delete(
    '/categories/:id',
    { preHandler: [authenticateToken, requireRoles(USER_ROLES.SUPER_ADMIN)] },
    deleteCategory
  )

  fastify.post(
    '/',
    { preHandler: [authenticateToken, requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER)] },
    createProduct
  )
  fastify.put(
    '/:id',
    { preHandler: [authenticateToken, requireRoles(USER_ROLES.SUPER_ADMIN, USER_ROLES.BRANCH_MANAGER)] },
    updateProduct
  )
  fastify.delete(
    '/:id',
    { preHandler: [authenticateToken, requireRoles(USER_ROLES.SUPER_ADMIN)] },
    deleteProduct
  )
}

export default productRoutes
