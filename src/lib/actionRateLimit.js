/**
 * Sliding-Window Rate Limiter for Next.js Server Actions
 * Keys requests by trusted proxy client IP and enforces a global bucket ceiling
 * to prevent X-Forwarded-For spoofing, quota exhaustion, and booking floods.
 */

import { headers } from 'next/headers';

const MAX_CLIENTS = 10000;
const clients = new Map();
const globalBuckets = new Map();

function resolveClientIp(hdrs) {
  // Prefer dedicated single-value edge/proxy client headers over raw X-Forwarded-For[0]
  const cfIp = hdrs.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;

  const realIp = hdrs.get('x-real-ip')?.trim();
  if (realIp) return realIp;

  const forwarded = hdrs.get('x-forwarded-for');
  if (forwarded) {
    const parts = forwarded.split(',').map(p => p.trim()).filter(Boolean);
    if (parts.length > 0) {
      const hops = Math.max(1, parseInt(process.env.TRUSTED_PROXY_HOPS || '1', 10) || 1);
      const targetIdx = Math.max(0, parts.length - hops);
      return parts[targetIdx].replace(/^::ffff:/, '');
    }
  }

  return 'local';
}

function consumeWindow(store, key, maxRequests, windowMs, now, evictWhenFull) {
  let record = store.get(key);
  if (!record) {
    if (evictWhenFull && store.size >= MAX_CLIENTS) {
      const oldestKey = store.keys().next().value;
      if (oldestKey !== undefined) store.delete(oldestKey);
    }
    record = { timestamps: [] };
    store.set(key, record);
  } else {
    store.delete(key);
    store.set(key, record);
  }

  record.timestamps = record.timestamps.filter(ts => now - ts < windowMs);
  if (record.timestamps.length >= maxRequests) {
    const retryAfterSeconds = Math.max(1, Math.ceil((record.timestamps[0] + windowMs - now) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  record.timestamps.push(now);
  return { allowed: true };
}

/**
 * Checks whether the caller has exceeded per-IP or global rate limits for an action bucket.
 * @param {string} bucket - Logical bucket name (e.g. 'ai-action' or 'booking-action')
 * @param {{ windowMs?: number, maxRequests?: number, globalMaxRequests?: number }} [options]
 * @returns {Promise<{ allowed: boolean, retryAfterSeconds?: number }>}
 */
export async function checkActionRateLimit(bucket, options = {}) {
  const windowMs = options.windowMs ?? 60 * 1000;
  const maxRequests = options.maxRequests ?? 20;
  const globalMaxRequests = options.globalMaxRequests ?? maxRequests * 6;

  let clientIp = 'local';
  try {
    const hdrs = await headers();
    clientIp = resolveClientIp(hdrs);
  } catch {
    // Fallback when invoked outside Next.js request lifecycle
    clientIp = 'local';
  }

  const now = Date.now();
  const perIpResult = consumeWindow(clients, `${bucket}:${clientIp}`, maxRequests, windowMs, now, true);
  if (!perIpResult.allowed) {
    return perIpResult;
  }

  const globalResult = consumeWindow(globalBuckets, bucket, globalMaxRequests, windowMs, now, false);
  if (!globalResult.allowed) {
    return globalResult;
  }

  return { allowed: true };
}
