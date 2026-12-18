export async function authenticateToken(request, reply) {
  try {
    await request.jwtVerify()
  } catch (err) {
    return reply.status(401).send({
      error: 'Unauthorized',
      message: 'Invalid or expired session token. Please sign in again.',
    })
  }
}
