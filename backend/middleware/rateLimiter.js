/**
 * In-Memory Sliding Window Rate Limiter
 * Protects AI endpoints against quota exhaustion and abusive bursts.
 */

const config = require('../config');

const MAX_TRACKED_CLIENTS = 10000;
const clients = new Map();

function rateLimiter(req, res, next) {
  // Bypass rate limiting in automated test mode unless explicitly testing rate limits
  if (process.env.NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT !== 'true') return next();

  const rawIp = req.ip || req.socket?.remoteAddress || 'unknown';
  const ip = typeof rawIp === 'string' ? rawIp.replace(/^::ffff:/, '') : 'unknown';
  const now = Date.now();
  const windowMs = config.rateLimit.windowMs;
  const maxRequests = config.rateLimit.maxRequests;

  let record = clients.get(ip);
  if (!record) {
    if (clients.size >= MAX_TRACKED_CLIENTS) {
      const oldestKey = clients.keys().next().value;
      if (oldestKey !== undefined) clients.delete(oldestKey);
    }
    record = { timestamps: [] };
    clients.set(ip, record);
  } else {
    // Refresh LRU position on active client hit
    clients.delete(ip);
    clients.set(ip, record);
  }

  // Filter out timestamps outside the active window
  record.timestamps = record.timestamps.filter(ts => now - ts < windowMs);

  if (record.timestamps.length >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((record.timestamps[0] + windowMs - now) / 1000));
    res.setHeader('Retry-After', retryAfterSeconds);
    return res.status(429).json({
      success: false,
      error: 'Rate limit exceeded. Please wait a moment before sending more requests.',
      code: 'RATE_LIMIT_EXCEEDED',
      retryAfterSeconds
    });
  }

  record.timestamps.push(now);
  next();
}

// Clean up stale client entries every 5 minutes without keeping the event loop alive
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  const windowMs = config.rateLimit.windowMs;
  for (const [ip, record] of clients.entries()) {
    record.timestamps = record.timestamps.filter(ts => now - ts < windowMs);
    if (record.timestamps.length === 0) {
      clients.delete(ip);
    }
  }
}, 5 * 60 * 1000);
if (cleanupTimer.unref) cleanupTimer.unref();

module.exports = rateLimiter;
