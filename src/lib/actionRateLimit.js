/**
 * Sliding-Window Rate Limiter for Next.js Server Actions
 * Keys requests by forwarded client IP to prevent unthrottled AI & booking abuse.
 */

import { headers } from 'next/headers';

const MAX_CLIENTS = 10000;
const clients = new Map();

/**
 * Checks whether the caller has exceeded the rate limit for an action bucket.
 * @param {string} bucket - Logical bucket name (e.g. 'ai-action' or 'booking-action')
 * @param {{ windowMs?: number, maxRequests?: number }} [options]
 * @returns {Promise<{ allowed: boolean, retryAfterSeconds?: number }>}
 */
export async function checkActionRateLimit(bucket, options = {}) {
  const windowMs = options.windowMs ?? 60 * 1000;
  const maxRequests = options.maxRequests ?? 20;

  let clientIp = 'local';
  try {
    const hdrs = await headers();
    const forwarded = hdrs.get('x-forwarded-for');
    if (forwarded) {
      clientIp = forwarded.split(',')[0].trim() || 'local';
    } else {
      clientIp = hdrs.get('x-real-ip')?.trim() || 'local';
    }
  } catch {
    // Fallback when invoked outside Next.js request lifecycle
    clientIp = 'local';
  }

  const key = `${bucket}:${clientIp}`;
  const now = Date.now();

  let record = clients.get(key);
  if (!record) {
    if (clients.size >= MAX_CLIENTS) {
      const oldestKey = clients.keys().next().value;
      if (oldestKey !== undefined) clients.delete(oldestKey);
    }
    record = { timestamps: [] };
    clients.set(key, record);
  } else {
    clients.delete(key);
    clients.set(key, record);
  }

  record.timestamps = record.timestamps.filter(ts => now - ts < windowMs);
  if (record.timestamps.length >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((record.timestamps[0] + windowMs - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  record.timestamps.push(now);
  return { allowed: true };
}
