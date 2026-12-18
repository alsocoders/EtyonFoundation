import { User } from '../models/index.js'
import { recordAudit } from '../services/audit.service.js'
import bcrypt from 'bcryptjs'

export async function login(request, reply) {
  const { identifier, password } = request.body
  const cleanId = identifier.trim().toLowerCase()

  const user = await User.findOne({
    $or: [
      { email: cleanId },
      { employeeId: identifier.trim() },
      { mobile: identifier.trim() },
    ],
  })

  if (!user) {
    return reply.status(401).send({
      error: 'Unauthorized',
      message: 'User not found with provided ID or Email',
    })
  }

  if (user.status === 'INACTIVE') {
    return reply.status(403).send({
      error: 'Forbidden',
      message: 'Your account is deactivated. Contact the Super Administrator.',
    })
  }

  const isMatch = await user.comparePassword(password)
  if (!isMatch) {
    return reply.status(401).send({
      error: 'Unauthorized',
      message: 'Invalid password. Please check your credentials.',
    })
  }

  const token = await reply.jwtSign(
    {
      id: user.id || user._id,
      employeeId: user.employeeId,
      name: user.name,
      email: user.email,
      role: user.role,
      branchId: user.branchId,
      branchName: user.branchName,
    },
    { expiresIn: '7d' }
  )

  await recordAudit({
    userId: user.employeeId,
    userName: user.name,
    role: user.role,
    module: 'Authentication',
    action: 'Login',
    recordId: user.employeeId,
    remarks: `User logged in from ${request.ip}`,
  })

  return reply.send({
    token,
    user: {
      id: user.id || user._id,
      name: user.name,
      employeeId: user.employeeId,
      mobile: user.mobile,
      email: user.email,
      role: user.role,
      branchId: user.branchId,
      branchName: user.branchName,
      status: user.status,
      joiningDate: user.joiningDate,
    },
    timestamp: Date.now(),
  })
}

export async function getMe(request, reply) {
  return reply.send({ user: request.user })
}

export async function changePassword(request, reply) {
  const { currentPassword, newPassword } = request.body
  const userId = request.user?.id

  if (!userId) {
    return reply.status(401).send({ error: 'Unauthorized', message: 'User not authenticated' })
  }

  const user = await User.findById(userId)
  if (!user) {
    return reply.status(404).send({ error: 'NotFound', message: 'User record not found' })
  }

  const isMatch = await user.comparePassword(currentPassword)
  if (!isMatch) {
    return reply.status(400).send({
      error: 'BadRequest',
      message: 'Current password provided is incorrect.',
    })
  }

  user.password = await bcrypt.hash(newPassword, 10)
  await user.save()

  await recordAudit({
    userId: user.employeeId,
    userName: user.name,
    role: user.role,
    module: 'Security',
    action: 'Change Password',
    recordId: user.employeeId,
    remarks: 'Password changed successfully',
  })

  return reply.send({ success: true, message: 'Password updated successfully' })
}
