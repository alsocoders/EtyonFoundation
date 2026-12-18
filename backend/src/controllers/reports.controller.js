import { getReportsAnalytics } from '../services/reports.service.js'
import { getBranchFilter } from '../utils/branchScope.js'

export async function getAnalytics(request, reply) {
  try {
    const branchFilter = getBranchFilter(request)
    const data = await getReportsAnalytics(request.query || {}, branchFilter)
    return reply.send(data)
  } catch (error) {
    return reply.status(500).send({
      message: error.message || 'Failed to load reports analytics',
    })
  }
}
