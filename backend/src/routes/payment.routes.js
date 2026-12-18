import { getCollectInfo, getPaymentQr } from '../controllers/payment.controller.js'

export async function paymentRoutes(fastify) {
  fastify.get('/collect-info', getCollectInfo)
  fastify.get('/qr', getPaymentQr)
}
