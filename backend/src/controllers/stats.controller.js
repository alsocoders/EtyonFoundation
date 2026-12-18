import {
  getSuperAdminStatistics,
  getBranchStatistics,
  getAccountantStatistics,
  getFieldOfficerStatistics,
} from '../services/stats.service.js'

export async function getSuperAdminStats(request, reply) {
  const stats = await getSuperAdminStatistics()
  return reply.send(stats)
}

export async function getBranchStats(request, reply) {
  const { branchId } = request.params
  const user = request.user

  // Multi-tenant security check: BM can only request stats for their branch
  if (user && user.role !== 'SUPER_ADMIN') {
    if (branchId !== user.branchId && branchId !== 'all') {
      return reply.status(403).send({
        error: 'Forbidden',
        message: `Access denied. You can only view statistics for your assigned branch '${user.branchName || user.branchId}'.`,
      })
    }
  }

  const effectiveBranchId = user && user.role !== 'SUPER_ADMIN' ? user.branchId : branchId
  const stats = await getBranchStatistics(effectiveBranchId)
  return reply.send(stats)
}

export async function getAccountantStats(request, reply) {
  const { branchId } = request.params
  const user = request.user

  // Multi-tenant security check: Accountant can only view stats for their branch
  if (user && user.role !== 'SUPER_ADMIN') {
    if (branchId !== user.branchId && branchId !== 'all') {
      return reply.status(403).send({
        error: 'Forbidden',
        message: `Access denied. You can only view financial statistics for your assigned branch '${user.branchName || user.branchId}'.`,
      })
    }
  }

  const effectiveBranchId = user && user.role !== 'SUPER_ADMIN' ? user.branchId : branchId
  const stats = await getAccountantStatistics(effectiveBranchId)
  return reply.send(stats)
}

export async function getFieldOfficerStats(request, reply) {
  const { foId } = request.params
  const user = request.user

  // Multi-tenant security check: FO can only view their own operational stats
  if (user && user.role === 'FIELD_OFFICER') {
    if (foId !== user.employeeId) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: 'Access denied. You can only view statistics for your assigned operations.',
      })
    }
  }

  const effectiveFoId = user && user.role === 'FIELD_OFFICER' ? user.employeeId : foId
  const stats = await getFieldOfficerStatistics(effectiveFoId)
  return reply.send(stats)
}
