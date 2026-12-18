export const successResponse = (reply, data, statusCode = 200) => {
  return reply.status(statusCode).send(data)
}

export const errorResponse = (reply, message, statusCode = 400, details = null) => {
  const payload = {
    error: statusCode === 404 ? 'Not Found' : statusCode === 401 ? 'Unauthorized' : statusCode === 403 ? 'Forbidden' : 'Bad Request',
    message,
  }
  if (details) payload.details = details
  return reply.status(statusCode).send(payload)
}
