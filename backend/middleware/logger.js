/**
 * HTTP Request Logger Middleware
 * Formats incoming API traffic with execution duration and status codes.
 */

function sanitizeLogValue(value) {
  return String(value ?? '').replace(/[\r\n\x00-\x1F\x7F]/g, '');
}

function sanitizeLoggedUrl(rawUrl) {
  const safe = sanitizeLogValue(rawUrl);
  return safe
    .replace(/(VHA-)[A-Z0-9]{6,24}/gi, '$1[REDACTED]')
    .replace(/([?&](?:patientPhone|patientEmail|bookingId|apiKey|key)=)[^&]*/gi, '$1[REDACTED]');
}

function logger(req, res, next) {
  const startTime = Date.now();
  const method = sanitizeLogValue(req.method);
  const originalUrl = sanitizeLoggedUrl(req.originalUrl);
  const ip = sanitizeLogValue(req.ip).replace(/^::ffff:/, '');

  // Intercept the end of response to log outcome
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const status = res.statusCode;
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const statusBadge = status >= 500
      ? `\x1b[31m${status}\x1b[0m` // Red for 5xx
      : status >= 400
      ? `\x1b[33m${status}\x1b[0m` // Yellow for 4xx
      : `\x1b[32m${status}\x1b[0m`; // Green for 2xx/3xx

    console.log(`[${timestamp}] ${method} ${originalUrl} -> ${statusBadge} (${duration}ms) - IP: ${ip}`);
  });

  next();
}

module.exports = logger;
