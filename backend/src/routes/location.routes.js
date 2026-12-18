import {
  getStates,
  createState,
  updateState,
  deleteState,
  getDistricts,
  createDistrict,
  updateDistrict,
  deleteDistrict,
  getBlocks,
  createBlock,
  updateBlock,
  deleteBlock,
} from '../controllers/location.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { requireRoles } from '../middlewares/role.middleware.js'
import { USER_ROLES } from '../constants/roles.js'

const write = [authenticateToken, requireRoles(USER_ROLES.SUPER_ADMIN)]

export async function locationRoutes(fastify) {
  fastify.get('/states', { preHandler: [authenticateToken] }, getStates)
  fastify.post('/states', { preHandler: write }, createState)
  fastify.put('/states/:id', { preHandler: write }, updateState)
  fastify.delete('/states/:id', { preHandler: write }, deleteState)

  fastify.get('/districts', { preHandler: [authenticateToken] }, getDistricts)
  fastify.post('/districts', { preHandler: write }, createDistrict)
  fastify.put('/districts/:id', { preHandler: write }, updateDistrict)
  fastify.delete('/districts/:id', { preHandler: write }, deleteDistrict)

  fastify.get('/blocks', { preHandler: [authenticateToken] }, getBlocks)
  fastify.post('/blocks', { preHandler: write }, createBlock)
  fastify.put('/blocks/:id', { preHandler: write }, updateBlock)
  fastify.delete('/blocks/:id', { preHandler: write }, deleteBlock)
}

export default locationRoutes
