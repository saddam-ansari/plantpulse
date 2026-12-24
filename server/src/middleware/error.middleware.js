import { ZodError } from 'zod'

export default function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)
  if (err instanceof ZodError) {
    const issue = err.issues[0]
    return res
      .status(400)
      .json({
        success: false,
        message: [issue.path.join('.'), issue.message].filter(Boolean).join(' – '),
      })
  }
  const known = {
    P2002: [409, 'A record with this identifier already exists'],
    P2003: [409, 'A linked record changed. Refresh and retry.'],
    P2025: [404, 'Record not found'],
    P2034: [409, 'Another change was made. Refresh and retry.'],
    'entity.parse.failed': [400, 'Invalid JSON'],
    'entity.too.large': [413, 'Request too large'],
  }
  const error = known[err.code] || known[err.type]
  if (error) return res.status(error[0]).json({ success: false, message: error[1] })
  if (err.expose && err.status >= 400 && err.status < 500 && !err.type) {
    return res.status(err.status).json({ success: false, message: err.message })
  }
  console.error('Request failed', req.method, req.path, err.code || err.name)
  res.status(500).json({ success: false, message: 'Internal server error' })
}
