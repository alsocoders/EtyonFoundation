import { Branch, User } from '../models/index.js'
import { recordAudit } from '../services/audit.service.js'
import { getTodayDateStr } from '../utils/dateHelper.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'
import { applyPlaceFilter, resolveAddress } from '../services/location.service.js'
import bcrypt from 'bcryptjs'

export async function getAllBranches(request, reply) {
  const { status, search, stateId, districtId, blockId } = request.query || {}
  const match = {}
  if (status && status !== 'ALL') match.status = status
  applyPlaceFilter(match, { stateId, districtId, blockId })
  if (search) {
    const s = search.trim()
    match.$or = [
      { name: { $regex: s, $options: 'i' } },
      { branchId: { $regex: s, $options: 'i' } },
      { district: { $regex: s, $options: 'i' } },
      { state: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    Branch,
    [{ $match: match }],
    paginationParams
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function getBranchById(request, reply) {
  const { id } = request.params
  const oid = typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id) ? id : null
  const branch = await Branch.findOne({
    $or: [{ branchId: id }, ...(oid ? [{ _id: oid }] : [])],
  })
  if (!branch) {
    return reply.status(404).send({ error: 'NotFound', message: 'Branch not found' })
  }
  return reply.send(branch)
}

export async function createBranch(request, reply) {
  const data = await resolveAddress(request.body, reply)
  if (!data) return

  let branchId = data.branchId
  if (!branchId) {
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-')
    branchId = `br-${slug}`
  }

  // Ensure unique branchId
  let count = 1
  let finalBranchId = branchId
  while (await Branch.findOne({ branchId: finalBranchId })) {
    finalBranchId = `${branchId}-${count++}`
  }

  const branch = new Branch({
    branchId: finalBranchId,
    name: data.name,
    district: data.district,
    state: data.state,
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
    contactNumber: data.contactNumber || data.managerPhone || '',
    email: data.email || data.managerEmail || '',
    managerName: data.managerName || '',
    status: data.status || 'ACTIVE',
    openedDate: data.openedDate || getTodayDateStr(),
  })
  await branch.save()

  // Auto-create or link Branch Manager user if credentials supplied
  if (data.managerName && data.managerEmail) {
    const existingManager = await User.findOne({ email: data.managerEmail.toLowerCase().trim() })
    if (!existingManager) {
      const nextEmpNum = (await User.countDocuments()) + 1
      const hashedPassword = await bcrypt.hash(data.managerPassword || 'password123', 10)
      const bmUser = new User({
        name: data.managerName,
        employeeId: `ETY-EMP-${String(nextEmpNum).padStart(3, '0')}`,
        email: data.managerEmail.toLowerCase().trim(),
        mobile: data.managerPhone || data.contactNumber || '9876543210',
        password: hashedPassword,
        role: 'BRANCH_MANAGER',
        branchId: finalBranchId,
        branchName: data.name,
        status: 'ACTIVE',
        joiningDate: getTodayDateStr(),
      })
      await bmUser.save()
    } else {
      existingManager.branchId = finalBranchId
      existingManager.branchName = data.name
      if (data.managerName) existingManager.name = data.managerName
      if (data.managerPassword) existingManager.password = await bcrypt.hash(data.managerPassword, 10)
      await existingManager.save()
    }
  }

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Branch Management',
    action: 'Create Branch',
    recordId: finalBranchId,
    remarks: `Created branch ${data.name} with designated manager ${data.managerName || 'None'}`,
  })

  return reply.status(201).send(branch)
}

export async function updateBranch(request, reply) {
  const { id } = request.params
  let data = request.body
  if (data.stateId || data.districtId || data.blockId || data.addressLine1) {
    data = await resolveAddress(data, reply)
    if (!data) return
  }

  const branch = await Branch.findOneAndUpdate(
    { $or: [{ branchId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
    { $set: data },
    { new: true }
  )

  if (!branch) {
    return reply.status(404).send({ error: 'NotFound', message: 'Branch not found' })
  }

  if (data.managerName || data.managerEmail || data.managerPassword) {
    const query = data.managerEmail
      ? { email: data.managerEmail.toLowerCase().trim() }
      : { branchId: branch.branchId, role: 'BRANCH_MANAGER' }
    const bm = await User.findOne(query)
    if (bm) {
      if (data.managerName) bm.name = data.managerName
      if (data.managerPhone) bm.mobile = data.managerPhone
      if (data.managerPassword) bm.password = await bcrypt.hash(data.managerPassword, 10)
      await bm.save()
    }
  }

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Branch Management',
    action: 'Update Branch',
    recordId: branch.branchId,
    remarks: `Updated branch details for ${branch.name}`,
  })

  return reply.send(branch)
}

export async function updateBranchStatus(request, reply) {
  const { id } = request.params
  const { status } = request.body

  const branch = await Branch.findOneAndUpdate(
    { $or: [{ branchId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
    { $set: { status } },
    { new: true }
  )

  if (!branch) {
    return reply.status(404).send({ error: 'NotFound', message: 'Branch not found' })
  }

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'Branch Management',
    action: 'Update Status',
    recordId: branch.branchId,
    remarks: `Changed branch status to ${status}`,
  })

  return reply.send(branch)
}
