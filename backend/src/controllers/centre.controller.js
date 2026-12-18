import { Centre, Group, Customer } from '../models/index.js'
import { generateCentreId } from '../services/idGenerator.service.js'
import { recordAudit } from '../services/audit.service.js'
import { getBranchFilter, assertBranchAccess, enforceBranchCreation } from '../utils/branchScope.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'
import { applyPlaceFilter, resolveAddress } from '../services/location.service.js'

export async function getAllCentres(request, reply) {
  const {
    centreId,
    fieldOfficerId,
    fieldOfficerName,
    branchId,
    branchName,
    collectionDay,
    collectionFrequency,
    status,
    stateId,
    districtId,
    blockId,
    search,
  } = request.query || {}
  const branchFilter = getBranchFilter(request, { allowFoAllInBranch: true })
  const query = { ...branchFilter }

  if (centreId && centreId !== 'ALL' && centreId !== 'all') query.centreId = centreId
  if (fieldOfficerId && fieldOfficerId !== 'ALL' && fieldOfficerId !== 'all') query.fieldOfficerId = fieldOfficerId
  if (fieldOfficerName && fieldOfficerName !== 'ALL' && fieldOfficerName !== 'all') query.fieldOfficerName = fieldOfficerName
  if (!query.branchId && branchId && branchId !== 'ALL' && branchId !== 'all') query.branchId = branchId
  if (branchName && branchName !== 'ALL' && branchName !== 'all') query.branchName = branchName
  if (collectionDay && collectionDay !== 'ALL' && collectionDay !== 'all') query.collectionDay = collectionDay
  if (collectionFrequency && collectionFrequency !== 'ALL' && collectionFrequency !== 'all') query.collectionFrequency = collectionFrequency
  if (status && status !== 'ALL' && status !== 'all') query.status = status
  applyPlaceFilter(query, { stateId, districtId, blockId })

  if (search) {
    const s = search.trim()
    query.$or = [
      { centreId: { $regex: s, $options: 'i' } },
      { name: { $regex: s, $options: 'i' } },
      { branchName: { $regex: s, $options: 'i' } },
      { fieldOfficerName: { $regex: s, $options: 'i' } },
      { collectionDay: { $regex: s, $options: 'i' } },
    ]
  }

  // Base aggregation stages with dynamic lookups for live group and member counts
  const baseStages = [
    { $match: query },
    {
      $lookup: {
        from: 'groups',
        localField: 'centreId',
        foreignField: 'centreId',
        as: '_groups',
      },
    },
    {
      $lookup: {
        from: 'customers',
        localField: 'centreId',
        foreignField: 'centreId',
        as: '_customers',
      },
    },
    {
      $addFields: {
        totalGroups: { $size: '$_groups' },
        totalMembers: { $size: '$_customers' },
      },
    },
    {
      $project: {
        _groups: 0,
        _customers: 0,
      },
    },
  ]

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    Centre,
    baseStages,
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function createCentre(request, reply) {
  const located = await resolveAddress(request.body, reply)
  if (!located) return
  const data = enforceBranchCreation(request, located)
  const centreId = data.centreId || (await generateCentreId())

  const centre = new Centre({
    centreId,
    name: data.name,
    branchId: data.branchId,
    branchName: data.branchName,
    collectionDay: data.collectionDay || 'Monday',
    collectionFrequency: data.collectionFrequency || 'WEEKLY',
    fieldOfficerId: request.user?.role === 'FIELD_OFFICER'
      ? (request.user?.employeeId || request.user?.id)
      : (data.fieldOfficerId || request.user?.employeeId),
    fieldOfficerName: request.user?.role === 'FIELD_OFFICER'
      ? (request.user?.name || 'Field Officer')
      : (data.fieldOfficerName || request.user?.name || 'Assigned Officer'),
    status: data.status || 'ACTIVE',
    remarks: data.remarks || '',
    address: data.address || '',
    addressLine1: data.addressLine1,
    addressLine2: data.addressLine2 || '',
    stateId: data.stateId,
    stateName: data.stateName,
    districtId: data.districtId,
    districtName: data.districtName,
    blockId: data.blockId,
    blockName: data.blockName,
    pincode: data.pincode,
    totalGroups: 0,
    totalMembers: 0,
  })
  await centre.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Centre Management',
    action: 'Create Centre',
    recordId: centreId,
    remarks: `Created centre ${data.name} for branch ${data.branchName}`,
  })

  return reply.status(201).send(centre)
}

export async function getCentreById(request, reply) {
  const { id } = request.params
  const centre = await Centre.findOne({
    $or: [{ centreId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!centre) {
    return reply.status(404).send({ error: 'NotFound', message: 'Meeting centre not found' })
  }

  if (!assertBranchAccess(request, reply, centre, 'Centre')) return

  const ret = centre.toObject()
  ret.id = centre.centreId || (centre._id ? centre._id.toString() : '')
  ret.totalGroups = await Group.countDocuments({ centreId: centre.centreId })
  ret.totalMembers = await Customer.countDocuments({ centreId: centre.centreId })
  return reply.send(ret)
}

export async function updateCentre(request, reply) {
  const { id } = request.params
  const updates = request.body || {}

  const centre = await Centre.findOne({
    $or: [{ centreId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!centre) {
    return reply.status(404).send({ error: 'NotFound', message: 'Meeting centre not found' })
  }

  if (!assertBranchAccess(request, reply, centre, 'Centre')) return

  delete updates.centreId
  delete updates._id

  if (request.user?.role !== 'SUPER_ADMIN') {
    delete updates.branchId
    delete updates.branchName
  }
  if (request.user?.role === 'FIELD_OFFICER') {
    delete updates.fieldOfficerId
    delete updates.fieldOfficerName
  }

  if (updates.stateId || updates.districtId || updates.blockId || updates.addressLine1) {
    const located = await resolveAddress({ ...centre.toObject(), ...updates }, reply)
    if (!located) return
    Object.assign(updates, {
      stateId: located.stateId,
      stateName: located.stateName,
      districtId: located.districtId,
      districtName: located.districtName,
      blockId: located.blockId,
      blockName: located.blockName,
      addressLine1: located.addressLine1,
      addressLine2: located.addressLine2,
      pincode: located.pincode,
      address: located.address,
    })
  }

  Object.assign(centre, updates)
  await centre.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Centre Management',
    action: 'Update Centre',
    recordId: centre.centreId,
    remarks: `Updated centre ${centre.name} (${centre.centreId}) by ${request.user?.name}`,
  })

  const ret = centre.toObject()
  ret.id = centre.centreId || (centre._id ? centre._id.toString() : '')
  return reply.send(ret)
}

export async function deleteCentre(request, reply) {
  const { id } = request.params

  const centre = await Centre.findOne({
    $or: [{ centreId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!centre) {
    return reply.status(404).send({ error: 'NotFound', message: 'Meeting centre not found' })
  }

  if (!assertBranchAccess(request, reply, centre, 'Centre')) return

  const { Group, Customer } = await import('../models/index.js')
  const groupsCount = await Group.countDocuments({ centreId: centre.centreId })
  if (groupsCount > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete centre "${centre.name}" because it still has ${groupsCount} self-help group(s) assigned. Reassign or delete those groups first.`,
    })
  }

  const membersCount = await Customer.countDocuments({ centreId: centre.centreId })
  if (membersCount > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete centre "${centre.name}" because it still has ${membersCount} registered borrower(s). Reassign those borrowers first.`,
    })
  }

  await Centre.deleteOne({ _id: centre._id })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Centre Management',
    action: 'Delete Centre',
    recordId: centre.centreId,
    remarks: `Deleted meeting centre ${centre.name} (${centre.centreId}) by ${request.user?.name}`,
  })

  return reply.send({ success: true, message: `Meeting centre "${centre.name}" deleted successfully.` })
}

