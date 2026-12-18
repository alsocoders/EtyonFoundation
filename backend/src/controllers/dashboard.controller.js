import { getRoleDashboardSummary } from '../services/dashboard.service.js'

export async function getDashboardSummary(request, reply) {
  try {
    const user = request.user
    const filters = request.query || {}

    const data = await getRoleDashboardSummary(user, filters)
    return reply.send(data)
  } catch (error) {
    request.log.error(error)
    return reply.status(500).send({
      error: 'InternalServerError',
      message: error.message || 'Failed to aggregate dashboard summary',
    })
  }
}
