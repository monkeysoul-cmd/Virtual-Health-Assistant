/**
 * Global Error Handling Middleware
 * Ensures standardized JSON response contracts across all backend routes.
 */

function redactSecrets(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]')
    .replace(/(x-goog-api-key\s*[:=]\s*)[^\s,;]+/gi, '$1[REDACTED]')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[REDACTED]');
}

function sanitizeLogPath(value) {
  return String(value ?? '').replace(/[\r\n\x00-\x1F\x7F]/g, '');
}

function notFoundHandler(req, res, next) {
  res.status(404).json({
    success: false,
    error: `Resource not found: ${sanitizeLogPath(req.method)} ${sanitizeLogPath(req.path)}`,
    code: 'NOT_FOUND',
    timestamp: new Date().toISOString()
  });
}

function errorHandler(err, req, res, next) {
  const safeLog = redactSecrets(err.stack || err.message || 'Unknown error');
  console.error(`[Error] Unhandled exception on ${sanitizeLogPath(req.method)} ${sanitizeLogPath(req.path)}:`, safeLog);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      error: 'Malformed JSON request body.',
      code: 'INVALID_JSON',
      timestamp: new Date().toISOString()
    });
  }

  const rawStatus = Number(err.status || err.statusCode || 500);
  const statusCode = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  const isClientError = statusCode < 500;
  const isDev = process.env.NODE_ENV === 'development';

  const response = {
    success: false,
    error: (isClientError || isDev)
      ? (redactSecrets(err.message) || 'Request failed.')
      : 'An unexpected internal server error occurred.',
    code: err.code || (isClientError ? 'BAD_REQUEST' : 'INTERNAL_SERVER_ERROR'),
    timestamp: new Date().toISOString()
  };

  if (isDev && err.stack) {
    response.stack = redactSecrets(err.stack);
  }

  res.status(statusCode).json(response);
}

module.exports = {
  notFoundHandler,
  errorHandler
};
