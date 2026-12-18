import { Customer, Centre, Group } from '../models/index.js'
import { generateCustomerId, generateReferenceTicketNumber } from '../services/idGenerator.service.js'
import { recordAudit } from '../services/audit.service.js'
import { getTodayDateStr, applyDateRangeFilter } from '../utils/dateHelper.js'
import { getBranchFilter, assertBranchAccess, enforceBranchCreation } from '../utils/branchScope.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'
import { applyPlaceFilter, resolveAddress } from '../services/location.service.js'

export async function getAllCustomers(request, reply) {
  const {
    kycStatus,
    status,
    gender,
    branchId,
    branchName,
    centreName,
    centreId,
    groupId,
    groupName,
    fieldOfficerName,
    fieldOfficerId,
    stateId,
    districtId,
    blockId,
    search,
    fromDate,
    toDate,
  } = request.query || {}
  const branchFilter = getBranchFilter(request)
  const query = { ...branchFilter }

  if (kycStatus && kycStatus !== 'ALL' && kycStatus !== 'all') query.kycStatus = kycStatus
  if (status && status !== 'ALL' && status !== 'all') query.status = status
  if (gender && gender !== 'ALL' && gender !== 'all') query.gender = gender
  if (!query.branchId && branchId && branchId !== 'ALL' && branchId !== 'all') query.branchId = branchId
  if (branchName && branchName !== 'ALL' && branchName !== 'all') query.branchName = branchName
  if (centreName && centreName !== 'ALL' && centreName !== 'all') query.centreName = centreName
  if (centreId && centreId !== 'ALL' && centreId !== 'all') query.centreId = centreId
  if (groupId && groupId !== 'ALL' && groupId !== 'all') query.groupId = groupId
  if (groupName && groupName !== 'ALL' && groupName !== 'all') query.groupName = groupName
  if (fieldOfficerName && fieldOfficerName !== 'ALL' && fieldOfficerName !== 'all') query.fieldOfficerName = fieldOfficerName
  if (fieldOfficerId && fieldOfficerId !== 'ALL' && fieldOfficerId !== 'all') query.fieldOfficerId = fieldOfficerId
  applyPlaceFilter(query, { stateId, districtId, blockId })
  applyDateRangeFilter(query, 'registrationDate', fromDate, toDate)

  if (search) {
    const s = search.trim()
    query.$or = [
      { fullName: { $regex: s, $options: 'i' } },
      { customerId: { $regex: s, $options: 'i' } },
      { mobileNumber: { $regex: s, $options: 'i' } },
      { aadhaarNumber: { $regex: s, $options: 'i' } },
      { panNumber: { $regex: s, $options: 'i' } },
      { centreName: { $regex: s, $options: 'i' } },
      { groupName: { $regex: s, $options: 'i' } },
      { branchName: { $regex: s, $options: 'i' } },
      { addressLine1: { $regex: s, $options: 'i' } },
      { blockName: { $regex: s, $options: 'i' } },
      { districtName: { $regex: s, $options: 'i' } },
      { stateName: { $regex: s, $options: 'i' } },
      { pincode: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    Customer,
    [{ $match: query }],
    {
      ...paginationParams,
      transform: (c) => ({
        ...c,
        id: c.customerId || (c._id ? c._id.toString() : ''),
      }),
    }
  )

  return sendPaginatedResponse(reply, result, request)
}

export async function getCustomerById(request, reply) {
  const { id } = request.params
  const customer = await Customer.findOne({
    $or: [{ customerId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!customer) {
    return reply.status(404).send({ error: 'NotFound', message: 'Customer not found' })
  }

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, customer, 'Customer')) return

  const ret = customer.toObject()
  ret.id = customer.customerId || (customer._id ? customer._id.toString() : '')
  return reply.send(ret)
}

export async function createCustomer(request, reply) {
  // Enforce caller's branch assignment for non-Super Admins
  const data = enforceBranchCreation(request, request.body)

  // Duplicate checks
  const existingAadhaar = await Customer.findOne({ aadhaarNumber: data.aadhaarNumber.trim() })
  if (existingAadhaar) {
    return reply.status(409).send({
      error: 'Conflict',
      message: `Customer with Aadhaar ${data.aadhaarNumber} already exists (${existingAadhaar.fullName}, ${existingAadhaar.customerId}).`,
    })
  }

  if (data.panNumber && data.panNumber.trim()) {
    const existingPan = await Customer.findOne({ panNumber: data.panNumber.trim().toUpperCase() })
    if (existingPan) {
      return reply.status(409).send({
        error: 'Conflict',
        message: `Customer with PAN ${data.panNumber} already exists (${existingPan.fullName}, ${existingPan.customerId}).`,
      })
    }
  }

  // Enforce strict relational binding: Group -> Centre -> Branch
  if (data.groupId) {
    const parentGroup = await Group.findOne({
      $or: [{ groupId: data.groupId }, { _id: data.groupId.match(/^[0-9a-fA-F]{24}$/) ? data.groupId : null }],
    })
    if (parentGroup) {
      if (!assertBranchAccess(request, reply, parentGroup, 'Group')) return
      data.groupId = parentGroup.groupId
      data.groupName = parentGroup.name
      data.centreId = parentGroup.centreId
      data.centreName = parentGroup.centreName
      data.branchId = parentGroup.branchId
      data.branchName = parentGroup.branchName
      data.fieldOfficerId = request.user?.role === 'FIELD_OFFICER'
        ? (request.user?.employeeId || request.user?.id)
        : (data.fieldOfficerId || parentGroup.fieldOfficerId)
      data.fieldOfficerName = request.user?.role === 'FIELD_OFFICER'
        ? (request.user?.name || 'Field Officer')
        : (data.fieldOfficerName || parentGroup.fieldOfficerName)
    }
  } else if (data.centreId) {
    const parentCentre = await Centre.findOne({
      $or: [{ centreId: data.centreId }, { _id: data.centreId.match(/^[0-9a-fA-F]{24}$/) ? data.centreId : null }],
    })
    if (parentCentre) {
      if (!assertBranchAccess(request, reply, parentCentre, 'Centre')) return
      data.centreId = parentCentre.centreId
      data.centreName = parentCentre.name
      data.branchId = parentCentre.branchId
      data.branchName = parentCentre.branchName
      data.fieldOfficerId = request.user?.role === 'FIELD_OFFICER'
        ? (request.user?.employeeId || request.user?.id)
        : (data.fieldOfficerId || parentCentre.fieldOfficerId)
      data.fieldOfficerName = request.user?.role === 'FIELD_OFFICER'
        ? (request.user?.name || 'Field Officer')
        : (data.fieldOfficerName || parentCentre.fieldOfficerName)
    }
  }

  if (!data.branchId || !data.centreId || !data.groupId) {
    return reply.status(400).send({
      error: 'ValidationError',
      message: 'Branch, centre and group are required before a customer can be saved.',
    })
  }

  const located = await resolveAddress(data, reply)
  if (!located) return

  const customerId = await generateCustomerId()
  const referenceTicketNumber = await generateReferenceTicketNumber()

  const customer = new Customer({
    ...data,
    customerId,
    referenceTicketNumber,
    registrationDate: data.registrationDate || getTodayDateStr(),
    kycStatus: data.kycStatus || 'PENDING',
    status: data.status || 'PENDING_KYC',
  })
  await customer.save()

  // Increment background caches for parent group and centre
  if (customer.groupId) {
    await Group.updateOne({ groupId: customer.groupId }, { $inc: { membersCount: 1 } })
  }
  if (customer.centreId) {
    await Centre.updateOne({ centreId: customer.centreId }, { $inc: { totalMembers: 1 } })
  }

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Customer Onboarding',
    action: 'Register Customer',
    recordId: customerId,
    remarks: `Registered customer ${data.fullName} in branch ${data.branchName} under centre ${data.centreName || 'N/A'}`,
  })

  return reply.status(201).send(customer)
}

export async function updateKycStatus(request, reply) {
  const { id } = request.params
  const { status, remarks } = request.body

  const customer = await Customer.findOne({
    $or: [{ customerId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!customer) {
    return reply.status(404).send({ error: 'NotFound', message: 'Customer not found' })
  }

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, customer, 'Customer')) return

  customer.kycStatus = status
  customer.status = status === 'VERIFIED' ? 'ACTIVE' : 'PENDING_KYC'
  if (remarks) customer.remarks = remarks
  await customer.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'KYC Management',
    action: status === 'VERIFIED' ? 'Verify KYC' : 'Reject KYC',
    recordId: customer.customerId,
    remarks: `KYC ${status} for ${customer.fullName} by ${request.user?.name}. Remarks: ${remarks || 'None'}`,
  })

  return reply.send(customer)
}

export async function updateCustomer(request, reply) {
  const { id } = request.params
  const updates = request.body || {}

  const customer = await Customer.findOne({
    $or: [{ customerId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!customer) {
    return reply.status(404).send({ error: 'NotFound', message: 'Customer not found' })
  }

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, customer, 'Customer')) return

  // Prevent modifying immutable identifiers
  delete updates.customerId
  delete updates._id
  delete updates.referenceTicketNumber

  if (request.user?.role !== 'SUPER_ADMIN') {
    delete updates.branchId
    delete updates.branchName
  }
  if (request.user?.role === 'FIELD_OFFICER') {
    delete updates.fieldOfficerId
    delete updates.fieldOfficerName
  }

  // If group or centre changed, enforce relational hierarchy
  if (updates.groupId && updates.groupId !== customer.groupId) {
    const parentGroup = await Group.findOne({
      $or: [{ groupId: updates.groupId }, { _id: updates.groupId.match(/^[0-9a-fA-F]{24}$/) ? updates.groupId : null }],
    })
    if (parentGroup) {
      if (!assertBranchAccess(request, reply, parentGroup, 'Group')) return
      updates.groupId = parentGroup.groupId
      updates.groupName = parentGroup.name
      updates.centreId = parentGroup.centreId
      updates.centreName = parentGroup.centreName
      updates.branchId = parentGroup.branchId
      updates.branchName = parentGroup.branchName
    }
  } else if (updates.centreId && updates.centreId !== customer.centreId) {
    const parentCentre = await Centre.findOne({
      $or: [{ centreId: updates.centreId }, { _id: updates.centreId.match(/^[0-9a-fA-F]{24}$/) ? updates.centreId : null }],
    })
    if (parentCentre) {
      if (!assertBranchAccess(request, reply, parentCentre, 'Centre')) return
      updates.centreId = parentCentre.centreId
      updates.centreName = parentCentre.name
      updates.branchId = parentCentre.branchId
      updates.branchName = parentCentre.branchName
    }
  }

  // Update background counter caches for group and centre
  const oldGroupId = customer.groupId
  const newGroupId = updates.groupId
  if (newGroupId && newGroupId !== oldGroupId) {
    if (oldGroupId) await Group.updateOne({ groupId: oldGroupId }, { $inc: { membersCount: -1 } })
    await Group.updateOne({ groupId: newGroupId }, { $inc: { membersCount: 1 } })
  }

  const oldCentreId = customer.centreId
  const newCentreId = updates.centreId
  if (newCentreId && newCentreId !== oldCentreId) {
    if (oldCentreId) await Centre.updateOne({ centreId: oldCentreId }, { $inc: { totalMembers: -1 } })
    await Centre.updateOne({ centreId: newCentreId }, { $inc: { totalMembers: 1 } })
  }

  if (updates.stateId || updates.districtId || updates.blockId || updates.addressLine1) {
    const located = await resolveAddress({ ...customer.toObject(), ...updates }, reply)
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

  Object.assign(customer, updates)
  await customer.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Customer Management',
    action: 'Update Customer',
    recordId: customer.customerId,
    remarks: `Customer ${customer.fullName} (${customer.customerId}) updated by ${request.user?.name}`,
  })

  const ret = customer.toObject()
  ret.id = customer.customerId
  return reply.send(ret)
}

export async function deleteCustomer(request, reply) {
  const { id } = request.params

  const customer = await Customer.findOne({
    $or: [{ customerId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!customer) {
    return reply.status(404).send({ error: 'NotFound', message: 'Customer not found' })
  }

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, customer, 'Customer')) return

  // Check if customer has active loans before deleting
  const { LoanMaster } = await import('../models/index.js')
  const activeLoansCount = await LoanMaster.countDocuments({
    customerId: customer.customerId,
    status: { $in: ['ACTIVE', 'OVERDUE'] },
  })

  if (activeLoansCount > 0) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Cannot delete customer ${customer.fullName} because they have ${activeLoansCount} active running loan(s). Please close or settle all loans first.`,
    })
  }

  // Update member count in group and centre
  if (customer.groupId) {
    await Group.updateOne({ groupId: customer.groupId }, { $inc: { membersCount: -1 } })
  }
  if (customer.centreId) {
    await Centre.updateOne({ centreId: customer.centreId }, { $inc: { totalMembers: -1 } })
  }

  await Customer.deleteOne({ _id: customer._id })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Customer Management',
    action: 'Delete Customer',
    recordId: customer.customerId,
    remarks: `Customer ${customer.fullName} (${customer.customerId}) deleted by ${request.user?.name}`,
  })

  return reply.send({ success: true, message: `Customer ${customer.fullName} deleted successfully.` })
}
