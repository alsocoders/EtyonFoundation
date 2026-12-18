import { Group, Centre, Customer } from '../models/index.js'
import { generateGroupId } from '../services/idGenerator.service.js'
import { recordAudit } from '../services/audit.service.js'
import { getTodayDateStr } from '../utils/dateHelper.js'
import { getBranchFilter, assertBranchAccess, enforceBranchCreation } from '../utils/branchScope.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'

export async function getAllGroups(request, reply) {
  const {
    centreId,
    centreName,
    branchName,
    collectionDay,
    fieldOfficerId,
    fieldOfficerName,
    status,
    search,
  } = request.query || {}
  const branchFilter = getBranchFilter(request, { allowFoAllInBranch: true })
  const query = { ...branchFilter }

  if (centreId && centreId !== 'ALL' && centreId !== 'all') query.centreId = centreId
  if (centreName && centreName !== 'ALL' && centreName !== 'all') query.centreName = centreName
  if (branchName && branchName !== 'ALL' && branchName !== 'all') query.branchName = branchName
  if (collectionDay && collectionDay !== 'ALL' && collectionDay !== 'all') query.collectionDay = collectionDay
  if (fieldOfficerId && fieldOfficerId !== 'ALL' && fieldOfficerId !== 'all') query.fieldOfficerId = fieldOfficerId
  if (fieldOfficerName && fieldOfficerName !== 'ALL' && fieldOfficerName !== 'all') query.fieldOfficerName = fieldOfficerName
  if (status && status !== 'ALL' && status !== 'all') query.status = status

  if (search) {
    const s = search.trim()
    query.$or = [
      { groupId: { $regex: s, $options: 'i' } },
      { name: { $regex: s, $options: 'i' } },
      { centreName: { $regex: s, $options: 'i' } },
      { groupLeaderName: { $regex: s, $options: 'i' } },
      { fieldOfficerName: { $regex: s, $options: 'i' } },
      { branchName: { $regex: s, $options: 'i' } },
    ]
  }

  // Base aggregation stages with dynamic lookup for live member count from customers collection
  const baseStages = [
    { $match: query },
    {
      $lookup: {
        from: 'customers',
        localField: 'groupId',
        foreignField: 'groupId',
        as: '_customers',
      },
    },
    {
      $addFields: {
        membersCount: { $size: '$_customers' },
      },
    },
    {
      $project: {
        _customers: 0,
      },
    },
  ]

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    Group,
    baseStages,
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function createGroup(request, reply) {
  const data = enforceBranchCreation(request, request.body)

  if (!data.centreId) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: 'Parent Meeting Centre (centreId) is required to form a self-help group.',
    })
  }

  // Look up parent Centre to ensure strict relational hierarchy
  const parentCentre = await Centre.findOne({
    $or: [{ centreId: data.centreId }, { _id: data.centreId.match(/^[0-9a-fA-F]{24}$/) ? data.centreId : null }],
  })

  if (!parentCentre) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Parent meeting centre "${data.centreId}" was not found.`,
    })
  }

  // Cross-branch isolation check: staff can only create groups in their assigned branch's centres
  if (!assertBranchAccess(request, reply, parentCentre, 'Centre')) return

  const groupId = data.groupId || (await generateGroupId())

  const group = new Group({
    groupId,
    name: data.name.trim(),
    centreId: parentCentre.centreId,
    centreName: parentCentre.name,
    branchId: parentCentre.branchId,
    branchName: parentCentre.branchName,
    groupLeaderId: data.groupLeaderId || '',
    groupLeaderName: data.groupLeaderName || '',
    membersCount: 0, // Starts at 0, computed dynamically via customers aggregation
    formationDate: data.formationDate || getTodayDateStr(),
    collectionDay: data.collectionDay || parentCentre.collectionDay || 'Monday',
    fieldOfficerId: request.user?.role === 'FIELD_OFFICER'
      ? (request.user?.employeeId || request.user?.id)
      : (data.fieldOfficerId || parentCentre.fieldOfficerId || request.user?.employeeId || ''),
    fieldOfficerName: request.user?.role === 'FIELD_OFFICER'
      ? (request.user?.name || 'Field Officer')
      : (data.fieldOfficerName || parentCentre.fieldOfficerName || request.user?.name || ''),
    status: data.status || 'ACTIVE',
  })
  await group.save()

  // Update totalGroups in parent Centre
  await Centre.updateOne({ centreId: parentCentre.centreId }, { $inc: { totalGroups: 1 } })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Group Management',
    action: 'Create Group',
    recordId: groupId,
    remarks: `Created group ${data.name} under centre ${parentCentre.name} (${parentCentre.branchName})`,
  })

  const ret = group.toObject()
  ret.id = group.groupId
  ret.membersCount = 0
  return reply.status(201).send(ret)
}

export async function getGroupById(request, reply) {
  const { id } = request.params
  const group = await Group.findOne({
    $or: [{ groupId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!group) {
    return reply.status(404).send({ error: 'NotFound', message: 'Self-help group not found' })
  }

  const ret = group.toObject()
  ret.id = group.groupId || (group._id ? group._id.toString() : '')
  ret.membersCount = await Customer.countDocuments({ groupId: group.groupId })
  return reply.send(ret)
}

export async function updateGroup(request, reply) {
  const { id } = request.params
  const updates = request.body || {}

  const group = await Group.findOne({
    $or: [{ groupId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!group) {
    return reply.status(404).send({ error: 'NotFound', message: 'Self-help group not found' })
  }

  if (!assertBranchAccess(request, reply, group, 'Group')) return

  delete updates.groupId
  delete updates._id
  delete updates.membersCount // Strictly computed dynamically from actual customer records

  if (request.user?.role !== 'SUPER_ADMIN') {
    delete updates.branchId
    delete updates.branchName
  }
  if (request.user?.role === 'FIELD_OFFICER') {
    delete updates.fieldOfficerId
    delete updates.fieldOfficerName
  }

  // If centreId changed, validate new centre and reassign hierarchy
  if (updates.centreId && updates.centreId !== group.centreId) {
    const newCentre = await Centre.findOne({
      $or: [{ centreId: updates.centreId }, { _id: updates.centreId.match(/^[0-9a-fA-F]{24}$/) ? updates.centreId : null }],
    })
    if (!newCentre) {
      return reply.status(400).send({ error: 'BadRequest', message: 'Target parent centre was not found.' })
    }
    if (!assertBranchAccess(request, reply, newCentre, 'Centre')) return
    await Centre.updateOne({ centreId: group.centreId }, { $inc: { totalGroups: -1 } })
    await Centre.updateOne({ centreId: newCentre.centreId }, { $inc: { totalGroups: 1 } })
    updates.centreId = newCentre.centreId
    updates.centreName = newCentre.name
    updates.branchId = newCentre.branchId
    updates.branchName = newCentre.branchName
  }

  Object.assign(group, updates)
  await group.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Group Management',
    action: 'Update Group',
    recordId: group.groupId,
    remarks: `Updated group ${group.name} (${group.groupId}) by ${request.user?.name}`,
  })

  const ret = group.toObject()
  ret.id = group.groupId || (group._id ? group._id.toString() : '')
  ret.membersCount = await Customer.countDocuments({ groupId: group.groupId })
  return reply.send(ret)
}

export async function deleteGroup(request, reply) {
  const { id } = request.params

  const group = await Group.findOne({
    $or: [{ groupId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!group) {
    return reply.status(404).send({ error: 'NotFound', message: 'Self-help group not found' })
  }

  if (!assertBranchAccess(request, reply, group, 'Group')) return

  const { Customer } = await import('../models/index.js')
  const membersCount = await Customer.countDocuments({ groupId: group.groupId })
  if (membersCount > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete group "${group.name}" because it still contains ${membersCount} member(s). Reassign or remove members first.`,
    })
  }

  if (group.centreId) {
    await Centre.updateOne({ centreId: group.centreId }, { $inc: { totalGroups: -1 } })
  }

  await Group.deleteOne({ _id: group._id })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Group Management',
    action: 'Delete Group',
    recordId: group.groupId,
    remarks: `Deleted group ${group.name} (${group.groupId}) by ${request.user?.name}`,
  })

  return reply.send({ success: true, message: `Self-help group "${group.name}" deleted successfully.` })
}

