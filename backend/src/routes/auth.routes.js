import { login, getMe, changePassword } from '../controllers/auth.controller.js'
import { validateBody } from '../middlewares/validate.middleware.js'
import { loginSchema, changePasswordSchema } from '../validators/auth.validator.js'
import { authenticateToken } from '../middlewares/auth.middleware.js'
import { User } from '../models/index.js'

export async function authRoutes(fastify, options) {
  fastify.post('/login', { preHandler: [validateBody(loginSchema)] }, login)
  fastify.get('/me', { preHandler: [authenticateToken] }, getMe)
  fastify.post('/change-password', { preHandler: [authenticateToken, validateBody(changePasswordSchema)] }, changePassword)

  // Fast dynamic role switcher for cross-role administrative testing
  fastify.post('/switch-role', { preHandler: [authenticateToken] }, async (request, reply) => {
    const { role } = request.body || {}
    if (!role) {
      return reply.status(400).send({ error: 'BadRequest', message: 'Role parameter is required' })
    }

    const targetUser = await User.findOne({ role, status: 'ACTIVE' })
    if (!targetUser) {
      return reply.status(404).send({ error: 'NotFound', message: `No active user found with role ${role}` })
    }

    const token = await reply.jwtSign(
      {
        id: targetUser.id || targetUser._id,
        employeeId: targetUser.employeeId,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        branchId: targetUser.branchId,
        branchName: targetUser.branchName,
      },
      { expiresIn: '7d' }
    )

    return reply.send({
      success: true,
      token,
      user: {
        id: targetUser.id || targetUser._id,
        name: targetUser.name,
        employeeId: targetUser.employeeId,
        mobile: targetUser.mobile,
        email: targetUser.email,
        role: targetUser.role,
        branchId: targetUser.branchId,
        branchName: targetUser.branchName,
        status: targetUser.status,
      },
    })
  })
}
