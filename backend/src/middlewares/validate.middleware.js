import { ZodError } from 'zod'

export function validateBody(schema) {
  return async function (request, reply) {
    try {
      request.body = schema.parse(request.body || {})
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = err.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        }))
        return reply.status(400).send({
          error: 'ValidationError',
          message: `Request validation failed: ${errors.map((e) => e.message).join(', ')}`,
          details: errors,
        })
      }
      return reply.status(400).send({
        error: 'ValidationError',
        message: err.message || 'Invalid request payload',
      })
    }
  }
}

export function validateQuery(schema) {
  return async function (request, reply) {
    try {
      request.query = schema.parse(request.query || {})
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = err.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        }))
        return reply.status(400).send({
          error: 'ValidationError',
          message: `Query parameter validation failed: ${errors.map((e) => e.message).join(', ')}`,
          details: errors,
        })
      }
      return reply.status(400).send({
        error: 'ValidationError',
        message: err.message || 'Invalid query parameters',
      })
    }
  }
}
