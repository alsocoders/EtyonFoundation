export function globalErrorHandler(error, request, reply) {
  request.log.error(error)

  // Mongoose duplicate key error (E11000)
  if (error.code === 11000) {
    const keys = Object.keys(error.keyPattern || {})
    const field = keys.length ? keys[0] : 'record'
    return reply.status(409).send({
      error: 'Conflict',
      message: `A record with this ${field} already exists in the system.`,
      field,
    })
  }

  // Mongoose validation error
  if (error.name === 'ValidationError') {
    const details = Object.values(error.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }))
    return reply.status(400).send({
      error: 'ValidationError',
      message: error.message,
      details,
    })
  }

  // CastError (invalid ObjectId or type conversion)
  if (error.name === 'CastError') {
    return reply.status(400).send({
      error: 'BadRequest',
      message: `Invalid identifier format: ${error.value}`,
    })
  }

  const statusCode = error.statusCode || 500
  return reply.status(statusCode).send({
    error: error.name || 'InternalServerError',
    message: error.message || 'An unexpected server error occurred',
  })
}
