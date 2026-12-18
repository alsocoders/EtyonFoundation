import {
  getAllReceipts,
  getReceiptByNumber,
} from '../controllers/collection.controller.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'

export async function receiptRoutes(fastify, options) {
  fastify.get('/', { preHandler: [authenticateToken] }, getAllReceipts)
  fastify.get('/:receiptNumber', { preHandler: [authenticateToken] }, getReceiptByNumber)
}
