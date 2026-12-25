import crypto from 'node:crypto';

export const MAX_POST_LENGTH = 500;
export const MAX_MESSAGE_LENGTH = 400;
export const MAX_BIO_LENGTH = 160;
export const MAX_NAME_LENGTH = 40;
export const MAX_HANDLE_LENGTH = 24;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function sanitizeText(raw, maxLength = MAX_POST_LENGTH) {
  return String(raw ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

export function normalizeHandle(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/[^a-z0-9._]/g, '')
    .slice(0, MAX_HANDLE_LENGTH);
}

export function computeInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function parseTags(raw) {
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(/[\s,]+/);
  const seen = new Set();
  const out = [];
  for (const token of list) {
    const clean = String(token ?? '')
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/[^a-z0-9_]/g, '')
      .slice(0, 18);
    if (clean.length >= 2 && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= 4) break;
    }
  }
  return out;
}

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (typeof password !== 'string' || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, expected.length);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function generateSessionToken() {
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  return { token, tokenHash };
}

export function hashSessionToken(token) {
  return crypto.createHash('sha256').update(String(token ?? '')).digest('hex');
}

export function isMinorAgeBand(ageBand) {
  return ageBand === 'under_13' || ageBand === 'teen_13_15' || ageBand === 'teen_16_17';
}

export function defaultSettingsForAgeBand(ageBand) {
  const minor = isMinorAgeBand(ageBand);
  return {
    privateProfile: true,
    dmPolicy: minor ? 'friends_only' : 'circles_and_friends',
    contentFilter: minor ? 'strict' : 'standard',
    restrictUnknownMentions: true,
    hideOnlineStatus: minor,
    screenTimeReminderMins: minor ? 45 : 60,
    reducedMotion: false,
    highContrastBoost: false,
    captionsAlwaysOn: true,
    youthSafetyMode: minor,
    audioMutedByDefault: true,
  };
}

export function formatRelativeTime(iso) {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 172800) return 'Yesterday';
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function createRateLimiter({ windowMs = 60_000, maxRequests = 60 } = {}) {
  const buckets = new Map();
  return {
    check(key) {
      const now = Date.now();
      const entry = buckets.get(key);
      if (!entry || entry.resetAt <= now) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, retryAfterSec: 0 };
      }
      if (entry.count >= maxRequests) {
        return {
          allowed: false,
          retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
        };
      }
      entry.count += 1;
      return { allowed: true, retryAfterSec: 0 };
    },
  };
}

export function applySecurityHeaders(res, isHtml = false) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  if (isHtml) {
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' http://localhost:* http://127.0.0.1:*; frame-ancestors 'none'; base-uri 'self'",
    );
  }
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters.' };
  }
  if (password.length > 128) {
    return { valid: false, error: 'Password must be 128 characters or fewer.' };
  }
  return { valid: true };
}

export function isValidArtworkTone(tone) {
  return ['orbital', 'forest', 'cobalt', 'studio', 'aurora'].includes(tone);
}
