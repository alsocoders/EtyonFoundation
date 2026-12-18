export function requireRoles(...allowedRoles) {
  return async function (request, reply) {
    const user = request.user
    if (!user || !user.role) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Authentication required before checking role permissions.',
      })
    }

    if (!allowedRoles.includes(user.role)) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: `Access denied. Role '${user.role}' is not authorized to perform this operation. Allowed roles: ${allowedRoles.join(', ')}`,
      })
    }
  }
}
