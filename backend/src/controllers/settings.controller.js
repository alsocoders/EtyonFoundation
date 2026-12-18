import { SystemSettings, AuditLog, User } from '../models/index.js'
import { combinedAddress, resolveAddress } from '../services/location.service.js'
import { recordAudit } from '../services/audit.service.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'
import { applyDateRangeFilter } from '../utils/dateHelper.js'

export async function getSettings(request, reply) {
  let settings = await SystemSettings.findOne()
  if (!settings) {
    settings = new SystemSettings()
    await settings.save()
  }
  return reply.send(settings)
}

export async function updateSettings(request, reply) {
  const data = request.body || {}
  if (data.stateId || data.districtId || data.blockId || data.addressLine1) {
    const located = await resolveAddress(data, reply)
    if (!located) return
    located.address = combinedAddress(located)
  }

  let settings = await SystemSettings.findOne()
  if (!settings) {
    settings = new SystemSettings(data)
  } else {
    Object.assign(settings, data)
  }
  await settings.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'System Configuration',
    action: 'Update Settings',
    recordId: 'GLOBAL_SETTINGS',
    remarks: 'Updated policy, interest rate, and organization settings',
  })

  return reply.send(settings)
}

export async function getAuditLogs(request, reply) {
  const { module, search, fromDate, toDate } = request.query || {}
  const query = module && module !== 'ALL' ? { module } : {}
  applyDateRangeFilter(query, 'date', fromDate, toDate)

  // If Branch Manager, filter audit logs to users in their branch
  if (request.user?.role === 'BRANCH_MANAGER') {
    const branchUsers = await User.aggregate([
      { $match: { branchId: request.user.branchId } },
      { $project: { employeeId: 1 } },
    ])
    const empIds = branchUsers.map((u) => u.employeeId)
    query.userId = { $in: empIds }
  }

  if (search) {
    const s = search.trim()
    query.$or = [
      { action: { $regex: s, $options: 'i' } },
      { userName: { $regex: s, $options: 'i' } },
      { recordId: { $regex: s, $options: 'i' } },
      { remarks: { $regex: s, $options: 'i' } },
      { module: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request, 50)
  const result = await paginateAggregation(
    AuditLog,
    [{ $match: query }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function createAuditLog(request, reply) {
  const data = request.body
  const log = await recordAudit(data)
  return reply.status(201).send(log)
}
