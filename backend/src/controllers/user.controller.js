import { User } from '../models/index.js'
import { recordAudit } from '../services/audit.service.js'
import { getTodayDateStr } from '../utils/dateHelper.js'
import { getBranchFilter, assertBranchAccess, enforceBranchCreation } from '../utils/branchScope.js'
import { getPaginationParams, paginateAggregation, sendPaginatedResponse } from '../utils/pagination.js'
import bcrypt from 'bcryptjs'

export async function getAllUsers(request, reply) {
  const { role, status, branchName, branchId, search } = request.query || {}
  const branchFilter = getBranchFilter(request, { allowFoAllInBranch: true })
  const query = { ...branchFilter }

  if (role && role !== 'ALL' && role !== 'all') query.role = role
  if (status && status !== 'ALL' && status !== 'all') query.status = status
  if (branchName && branchName !== 'ALL' && branchName !== 'all') query.branchName = branchName
  if (!query.branchId && branchId && branchId !== 'ALL' && branchId !== 'all') query.branchId = branchId

  if (search) {
    const s = search.trim()
    query.$or = [
      { name: { $regex: s, $options: 'i' } },
      { employeeId: { $regex: s, $options: 'i' } },
      { email: { $regex: s, $options: 'i' } },
      { mobile: { $regex: s, $options: 'i' } },
      { mobileNumber: { $regex: s, $options: 'i' } },
      { branchName: { $regex: s, $options: 'i' } },
    ]
  }

  const paginationParams = getPaginationParams(request)
  const result = await paginateAggregation(
    User,
    [{ $match: query }],
    {
      ...paginationParams,
      project: { password: 0 },
    }
  )
  return sendPaginatedResponse(reply, result, request)
}

export async function createUser(request, reply) {
  const data = enforceBranchCreation(request, request.body)

  const existingEmail = await User.findOne({ email: data.email.toLowerCase().trim() })
  if (existingEmail) {
    return reply.status(409).send({
      error: 'Conflict',
      message: `User with email ${data.email} already exists.`,
    })
  }

  let employeeId = data.employeeId
  if (!employeeId) {
    let nextNum = (await User.countDocuments()) + 1
    employeeId = `ETY-EMP-${String(nextNum).padStart(3, '0')}`
    while (await User.findOne({ employeeId })) {
      nextNum++
      employeeId = `ETY-EMP-${String(nextNum).padStart(3, '0')}`
    }
  }

  const hashedPassword = await bcrypt.hash(data.password || 'password123', 10)

  const user = new User({
    name: data.name,
    employeeId,
    email: data.email.toLowerCase().trim(),
    mobile: data.mobile,
    password: hashedPassword,
    role: data.role,
    branchId: data.branchId || '',
    branchName: data.branchName || '',
    status: data.status || 'ACTIVE',
    joiningDate: data.joiningDate || getTodayDateStr(),
  })
  await user.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'User Management',
    action: 'Create Staff',
    recordId: employeeId,
    remarks: `Created staff member ${data.name} (${data.role}) for branch ${data.branchName}`,
  })

  const userObj = user.toObject()
  delete userObj.password
  return reply.status(201).send(userObj)
}

export async function updateUserStatus(request, reply) {
  const { id } = request.params
  const { status } = request.body

  const user = await User.findOne({
    $or: [{ employeeId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!user) return reply.status(404).send({ error: 'NotFound', message: 'User not found' })

  // Cross-branch isolation check: BM can only change status of staff in their branch
  if (!assertBranchAccess(request, reply, user, 'Staff Member')) return

  user.status = status
  await user.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'User Management',
    action: 'Update Status',
    recordId: user.employeeId,
    remarks: `Updated user status to ${status} for ${user.name} (${user.branchName})`,
  })

  const userObj = user.toObject()
  delete userObj.password
  return reply.send(userObj)
}

export async function getUserById(request, reply) {
  const { id } = request.params
  const oid = typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id) ? id : null
  const user = await User.findOne({
    $or: [{ employeeId: id }, ...(oid ? [{ _id: oid }] : [])],
  }).select('-password')

  if (!user) return reply.status(404).send({ error: 'NotFound', message: 'User not found' })
  if (!assertBranchAccess(request, reply, user, 'Staff Member')) return
  return reply.send(user)
}

export async function updateUser(request, reply) {
  const { id } = request.params
  const data = request.body || {}

  const user = await User.findOne({
    $or: [{ employeeId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!user) return reply.status(404).send({ error: 'NotFound', message: 'User not found' })

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, user, 'Staff Member')) return

  if (data.name) user.name = data.name
  if (data.mobile) user.mobile = data.mobile
  if (data.email) user.email = data.email.toLowerCase().trim()
  if (data.role && request.user?.role === 'SUPER_ADMIN') user.role = data.role
  if (data.branchId !== undefined && request.user?.role === 'SUPER_ADMIN') {
    user.branchId = data.branchId || ''
    user.branchName = data.branchName || user.branchName || ''
  }
  if (data.password) {
    const pwd = String(data.password)
    if (pwd.length < 6) {
      return reply.status(400).send({
        error: 'ValidationError',
        message: 'New password must be at least 6 characters.',
      })
    }
    user.password = await bcrypt.hash(pwd, 10)
  }
  await user.save()

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'User Management',
    action: data.password ? 'Reset Password' : 'Update Profile',
    recordId: user.employeeId,
    remarks: data.password
      ? `Password reset for ${user.name} by ${request.user?.name}`
      : `Updated staff profile details for ${user.name}`,
  })

  const userObj = user.toObject()
  delete userObj.password
  return reply.send(userObj)
}

export async function deleteUser(request, reply) {
  const { id } = request.params

  const user = await User.findOne({
    $or: [{ employeeId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
  })

  if (!user) return reply.status(404).send({ error: 'NotFound', message: 'Staff member not found' })

  // Prevent self deletion
  if (user.employeeId === request.user?.employeeId || user._id.toString() === request.user?.id) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: 'You cannot delete your own logged-in user account.',
    })
  }

  // Cross-branch isolation check
  if (!assertBranchAccess(request, reply, user, 'Staff Member')) return

  await User.deleteOne({ _id: user._id })

  await recordAudit({
    userId: request.user?.employeeId,
    userName: request.user?.name,
    role: request.user?.role,
    module: 'User Management',
    action: 'Delete Staff',
    recordId: user.employeeId,
    remarks: `Deleted staff member ${user.name} (${user.employeeId}) by ${request.user?.name}`,
  })

  return reply.send({ success: true, message: `Staff member "${user.name}" deleted successfully.` })
}

