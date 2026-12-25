import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { buildBootstrapState, openDatabase } from './db.mjs';
import {
  MAX_BIO_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_POST_LENGTH,
  SESSION_TTL_MS,
  applySecurityHeaders,
  computeInitials,
  createRateLimiter,
  defaultSettingsForAgeBand,
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  isValidArtworkTone,
  normalizeHandle,
  parseTags,
  sanitizeText,
  validatePassword,
  verifyPassword,
} from './security.mjs';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function readJson(req, maxBytes = 65_536) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  applySecurityHeaders(res, false);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function createSession(db, userId) {
  const { token, tokenHash } = generateSessionToken();
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_MS);
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(
    tokenHash,
    userId,
    expires.toISOString(),
    now.toISOString(),
  );
  return { token, expiresAt: expires.toISOString() };
}

function getAuthenticatedUserId(db, req) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return null;
  const tokenHash = hashSessionToken(match[1].trim());
  const row = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?').get(tokenHash);
  if (!row) return null;
  if (Date.parse(row.expires_at) <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { userId: row.user_id, tokenHash };
}

function applyCors(req, res, allowedOrigins) {
  const origin = req.headers.origin;
  if (origin && (allowedOrigins.includes('*') || allowedOrigins.includes(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  }
}

export function createSparziServer({
  dbPath = path.join(process.cwd(), 'server', 'data', 'sparzi.db'),
  staticDir = path.join(process.cwd(), 'dist'),
  allowDemoLogin = process.env.SPARZI_ALLOW_DEMO_LOGIN !== 'false',
  allowedOrigins = (process.env.SPARZI_ALLOWED_ORIGINS || 'http://localhost:8081,http://127.0.0.1:8081,http://localhost:3001,http://127.0.0.1:3001').split(',').map((s) => s.trim()),
} = {}) {
  const db = openDatabase(dbPath);
  const authLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 30 });
  const apiLimiter = createRateLimiter({ windowMs: 60_000, maxRequests: 180 });

  const server = http.createServer(async (req, res) => {
    try {
      applyCors(req, res, allowedOrigins);
      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      const url = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(url.pathname);
      const clientKey = String(req.socket.remoteAddress || 'local');

      if (pathname.startsWith('/api/')) {
        const limiter = pathname.startsWith('/api/auth/') ? authLimiter : apiLimiter;
        const rate = limiter.check(clientKey);
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(rate.retryAfterSec));
          return sendJson(res, 429, { error: 'Too many requests. Please slow down.' });
        }

        // Health
        if (req.method === 'GET' && pathname === '/api/health') {
          const usersCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get().cnt;
          return sendJson(res, 200, {
            ok: true,
            service: 'sparzi-api',
            version: '2.0.0',
            storage: 'sqlite',
            demoLoginEnabled: allowDemoLogin,
            usersCount,
          });
        }

        // Public fictional persona list (no hashes/secrets)
        if (req.method === 'GET' && pathname === '/api/auth/personas') {
          if (!allowDemoLogin) return sendJson(res, 200, { personas: [] });
          const rows = db.prepare(`
            SELECT id, display_name, handle, bio, initials, avatar_color, location_label, interests_json, age_band, is_verified_demo, followers_count, following_count
            FROM users WHERE is_demo_account = 1 AND id IN ('persona-maya', 'persona-devon', 'persona-priya')
          `).all();
          return sendJson(res, 200, {
            personas: rows.map((r) => ({
              id: r.id,
              displayName: r.display_name,
              handle: r.handle,
              bio: r.bio,
              initials: r.initials,
              avatarColor: r.avatar_color,
              locationLabel: r.location_label,
              interests: JSON.parse(r.interests_json || '[]'),
              ageBand: r.age_band,
              isVerifiedDemo: Boolean(r.is_verified_demo),
              followersCount: r.followers_count,
              followingCount: r.following_count,
            })),
          });
        }

        // Register real account
        if (req.method === 'POST' && pathname === '/api/auth/register') {
          const body = await readJson(req);
          const displayName = sanitizeText(body.displayName, MAX_NAME_LENGTH);
          const handle = normalizeHandle(body.handle);
          const ageBand = String(body.ageBand || '');
          const acceptedSafetyPledge = Boolean(body.acceptedSafetyPledge);
          const password = String(body.password || '');

          if (displayName.length < 2) {
            return sendJson(res, 400, { error: 'Display name must be at least 2 characters.' });
          }
          if (handle.length < 3) {
            return sendJson(res, 400, { error: 'Handle must be at least 3 letters, numbers, dots, or underscores.' });
          }
          if (ageBand === 'under_13') {
            return sendJson(res, 403, { error: 'Sparzi requires accounts to be 13 or older. Under-13 registration is blocked for youth safety.' });
          }
          if (!['teen_13_15', 'teen_16_17', 'adult_18_plus'].includes(ageBand)) {
            return sendJson(res, 400, { error: 'Select a valid age band.' });
          }
          if (!acceptedSafetyPledge) {
            return sendJson(res, 400, { error: 'Please accept the community & youth safety pledge.' });
          }
          const pwCheck = validatePassword(password);
          if (!pwCheck.valid) {
            return sendJson(res, 400, { error: pwCheck.error });
          }
          const exists = db.prepare('SELECT id FROM users WHERE handle = ?').get(handle);
          if (exists) {
            return sendJson(res, 409, { error: `Handle @${handle} is already taken.` });
          }

          const userId = `usr-${crypto.randomUUID()}`;
          const nowIso = new Date().toISOString();
          const defaults = defaultSettingsForAgeBand(ageBand);
          const pwHash = hashPassword(password);

          db.prepare(`
            INSERT INTO users (id, display_name, handle, password_hash, bio, initials, avatar_color, location_label, interests_json, age_band, is_demo_account, is_verified_demo, followers_count, following_count, created_at)
            VALUES (?, ?, ?, ?, ?, ?, '#16A34A', 'Sparzi Member', '["Community","Safety"]', ?, 0, 0, 0, 0, ?)
          `).run(userId, displayName, handle, pwHash, 'New to Sparzi. Sharing positive sparks.', computeInitials(displayName), ageBand, nowIso);

          db.prepare(`
            INSERT INTO user_settings (user_id, private_profile, dm_policy, content_filter, restrict_unknown_mentions, hide_online_status, screen_time_reminder_mins, reduced_motion, high_contrast_boost, captions_always_on, youth_safety_mode, audio_muted_by_default, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, 1, ?, 1, ?)
          `).run(
            userId,
            defaults.privateProfile ? 1 : 0,
            defaults.dmPolicy,
            defaults.contentFilter,
            defaults.restrictUnknownMentions ? 1 : 0,
            defaults.hideOnlineStatus ? 1 : 0,
            defaults.screenTimeReminderMins,
            defaults.youthSafetyMode ? 1 : 0,
            nowIso,
          );

          // Welcome notification & starter conversation with Maya (if adult)
          db.prepare(`
            INSERT INTO notifications (id, user_id, category, title, body, target_screen, is_read, created_at)
            VALUES (?, ?, 'safety', 'Welcome to Sparzi!', 'Private-by-default profile and youth-safety protections are active.', 'settings', 0, ?)
          `).run(`nt-${crypto.randomUUID()}`, userId, nowIso);

          const session = createSession(db, userId);
          return sendJson(res, 201, {
            token: session.token,
            expiresAt: session.expiresAt,
            state: buildBootstrapState(db, userId),
          });
        }

        // Login with real handle + password
        if (req.method === 'POST' && pathname === '/api/auth/login') {
          const body = await readJson(req);
          const handle = normalizeHandle(body.handle);
          const password = String(body.password || '');
          const user = db.prepare('SELECT * FROM users WHERE handle = ?').get(handle);
          if (!user || !verifyPassword(password, user.password_hash)) {
            return sendJson(res, 401, { error: 'Invalid handle or password.' });
          }
          const session = createSession(db, user.id);
          return sendJson(res, 200, {
            token: session.token,
            expiresAt: session.expiresAt,
            state: buildBootstrapState(db, user.id),
          });
        }

        // Optional fictional demo quick login (local preview convenience)
        if (req.method === 'POST' && pathname === '/api/auth/demo-login') {
          if (!allowDemoLogin) {
            return sendJson(res, 403, { error: 'Demo quick-login is disabled on this server.' });
          }
          const body = await readJson(req);
          const personaId = String(body.personaId || '');
          const user = db.prepare('SELECT id FROM users WHERE id = ? AND is_demo_account = 1').get(personaId);
          if (!user) {
            return sendJson(res, 404, { error: 'Demo persona not found.' });
          }
          const session = createSession(db, user.id);
          return sendJson(res, 200, {
            token: session.token,
            expiresAt: session.expiresAt,
            state: buildBootstrapState(db, user.id),
          });
        }

        // Auth-required endpoints below
        const auth = getAuthenticatedUserId(db, req);
        if (!auth) {
          return sendJson(res, 401, { error: 'Authentication required.' });
        }
        const { userId, tokenHash } = auth;

        if (req.method === 'POST' && pathname === '/api/auth/logout') {
          db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
          return sendJson(res, 200, { ok: true });
        }

        if (req.method === 'GET' && pathname === '/api/bootstrap') {
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        // Create post (with optional poll)
        if (req.method === 'POST' && pathname === '/api/posts') {
          const body = await readJson(req);
          const text = sanitizeText(body.body, MAX_POST_LENGTH);
          if (text.length < 2) {
            return sendJson(res, 400, { error: 'Write at least a couple of characters before posting.' });
          }
          const audience = ['public', 'circles', 'friends'].includes(body.audience) ? body.audience : 'circles';
          const circleId = body.circleId && db.prepare('SELECT id FROM circles WHERE id = ?').get(String(body.circleId))
            ? String(body.circleId)
            : null;
          const mediaTone = body.mediaTone && isValidArtworkTone(body.mediaTone) ? body.mediaTone : null;
          const mediaLabel = mediaTone ? sanitizeText(body.mediaLabel || 'Attached Artwork', 60) : null;
          const tags = parseTags(body.tags);
          const pollQuestion = body.pollQuestion ? sanitizeText(body.pollQuestion, 120) : null;
          const pollOptions = Array.isArray(body.pollOptions)
            ? body.pollOptions.map((o) => sanitizeText(o, 48)).filter(Boolean).slice(0, 4)
            : [];

          if (pollQuestion && pollOptions.length < 2) {
            return sendJson(res, 400, { error: 'Polls require a question and at least 2 options.' });
          }

          const postId = `post-${crypto.randomUUID()}`;
          const nowIso = new Date().toISOString();
          db.prepare(`
            INSERT INTO posts (id, author_id, circle_id, body, tags_json, media_label, media_tone, audience, poll_question, base_likes, base_resparks, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
          `).run(postId, userId, circleId, text, JSON.stringify(tags), mediaLabel, mediaTone, audience, pollQuestion, nowIso);

          if (pollQuestion) {
            const insertOpt = db.prepare('INSERT INTO poll_options (id, post_id, label, base_votes, sort_order) VALUES (?, ?, ?, 0, ?)');
            pollOptions.forEach((label, idx) => insertOpt.run(`opt-${crypto.randomUUID()}`, postId, label, idx));
          }

          db.prepare(`
            INSERT INTO notifications (id, user_id, category, title, body, target_screen, is_read, created_at)
            VALUES (?, ?, 'circle', 'Spark published', 'Your post is saved in Sparzi SQLite storage.', 'home', 0, ?)
          `).run(`nt-${crypto.randomUUID()}`, userId, nowIso);

          return sendJson(res, 201, { postId, state: buildBootstrapState(db, userId) });
        }

        // Post toggles & actions
        let m;
        if (req.method === 'POST' && (m = pathname.match(/^\/api\/posts\/([^/]+)\/(like|respark|save)$/))) {
          const [, postId, action] = m;
          const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(postId);
          if (!post) return sendJson(res, 404, { error: 'Post not found.' });
          const table = action === 'like' ? 'post_likes' : action === 'respark' ? 'post_resparks' : 'post_saves';
          const existing = db.prepare(`SELECT 1 FROM ${table} WHERE post_id = ? AND user_id = ?`).get(postId, userId);
          if (existing) {
            db.prepare(`DELETE FROM ${table} WHERE post_id = ? AND user_id = ?`).run(postId, userId);
          } else {
            db.prepare(`INSERT INTO ${table} (post_id, user_id) VALUES (?, ?)`).run(postId, userId);
          }
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        if (req.method === 'POST' && (m = pathname.match(/^\/api\/posts\/([^/]+)\/pin$/))) {
          const [, postId] = m;
          if (!db.prepare('SELECT id FROM posts WHERE id = ?').get(postId)) {
            return sendJson(res, 404, { error: 'Post not found.' });
          }
          db.prepare('UPDATE users SET pinned_post_id = ? WHERE id = ?').run(postId, userId);
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        if (req.method === 'POST' && (m = pathname.match(/^\/api\/posts\/([^/]+)\/poll$/))) {
          const [, postId] = m;
          const body = await readJson(req);
          const optionId = String(body.optionId || '');
          const opt = db.prepare('SELECT id FROM poll_options WHERE id = ? AND post_id = ?').get(optionId, postId);
          if (!opt) return sendJson(res, 404, { error: 'Poll option not found.' });
          const nowIso = new Date().toISOString();
          const prev = db.prepare('SELECT option_id FROM poll_votes WHERE post_id = ? AND user_id = ?').get(postId, userId);
          if (prev) {
            db.prepare('UPDATE poll_votes SET option_id = ?, created_at = ? WHERE post_id = ? AND user_id = ?').run(optionId, nowIso, postId, userId);
          } else {
            db.prepare('INSERT INTO poll_votes (post_id, user_id, option_id, created_at) VALUES (?, ?, ?, ?)').run(postId, userId, optionId, nowIso);
          }
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        if (req.method === 'POST' && (m = pathname.match(/^\/api\/posts\/([^/]+)\/comments$/))) {
          const [, postId] = m;
          if (!db.prepare('SELECT id FROM posts WHERE id = ?').get(postId)) {
            return sendJson(res, 404, { error: 'Post not found.' });
          }
          const body = await readJson(req);
          const text = sanitizeText(body.body, 280);
          if (!text) return sendJson(res, 400, { error: 'Comment cannot be empty.' });
          db.prepare('INSERT INTO post_comments (id, post_id, author_id, body, created_at) VALUES (?, ?, ?, ?, ?)').run(
            `cm-${crypto.randomUUID()}`,
            postId,
            userId,
            text,
            new Date().toISOString(),
          );
          return sendJson(res, 201, { state: buildBootstrapState(db, userId) });
        }

        // Story seen
        if (req.method === 'POST' && (m = pathname.match(/^\/api\/stories\/([^/]+)\/seen$/))) {
          const [, storyId] = m;
          if (db.prepare('SELECT id FROM stories WHERE id = ?').get(storyId)) {
            db.prepare('INSERT OR IGNORE INTO story_views (story_id, user_id, viewed_at) VALUES (?, ?, ?)').run(
              storyId,
              userId,
              new Date().toISOString(),
            );
          }
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        // Circle join/leave
        if (req.method === 'POST' && (m = pathname.match(/^\/api\/circles\/([^/]+)\/join$/))) {
          const [, circleId] = m;
          if (!db.prepare('SELECT id FROM circles WHERE id = ?').get(circleId)) {
            return sendJson(res, 404, { error: 'Circle not found.' });
          }
          const exists = db.prepare('SELECT 1 FROM circle_memberships WHERE circle_id = ? AND user_id = ?').get(circleId, userId);
          if (exists) {
            db.prepare('DELETE FROM circle_memberships WHERE circle_id = ? AND user_id = ?').run(circleId, userId);
          } else {
            db.prepare('INSERT INTO circle_memberships (circle_id, user_id, created_at) VALUES (?, ?, ?)').run(circleId, userId, new Date().toISOString());
          }
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        // Watch actions
        if (req.method === 'POST' && (m = pathname.match(/^\/api\/watch\/([^/]+)\/(like|save|follow)$/))) {
          const [, watchId, action] = m;
          const item = db.prepare('SELECT id, creator_id FROM watch_items WHERE id = ?').get(watchId);
          if (!item) return sendJson(res, 404, { error: 'Watch item not found.' });
          if (action === 'follow') {
            const ex = db.prepare('SELECT 1 FROM creator_follows WHERE creator_id = ? AND follower_id = ?').get(item.creator_id, userId);
            if (ex) db.prepare('DELETE FROM creator_follows WHERE creator_id = ? AND follower_id = ?').run(item.creator_id, userId);
            else db.prepare('INSERT INTO creator_follows (creator_id, follower_id) VALUES (?, ?)').run(item.creator_id, userId);
          } else {
            const tbl = action === 'like' ? 'watch_likes' : 'watch_saves';
            const ex = db.prepare(`SELECT 1 FROM ${tbl} WHERE watch_id = ? AND user_id = ?`).get(watchId, userId);
            if (ex) db.prepare(`DELETE FROM ${tbl} WHERE watch_id = ? AND user_id = ?`).run(watchId, userId);
            else db.prepare(`INSERT INTO ${tbl} (watch_id, user_id) VALUES (?, ?)`).run(watchId, userId);
          }
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        // Messages
        if (req.method === 'POST' && (m = pathname.match(/^\/api\/messages\/([^/]+)\/read$/))) {
          const [, convId] = m;
          db.prepare('UPDATE messages SET read_by_recipient = 1 WHERE conversation_id = ? AND sender_id != ?').run(convId, userId);
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        if (req.method === 'POST' && (m = pathname.match(/^\/api\/messages\/([^/]+)\/([^/]+)\/react$/))) {
          const [, convId, msgId] = m;
          const body = await readJson(req);
          const emoji = sanitizeText(body.emoji, 8);
          if (!emoji) return sendJson(res, 400, { error: 'Emoji required.' });
          const msg = db.prepare('SELECT id FROM messages WHERE id = ? AND conversation_id = ?').get(msgId, convId);
          if (!msg) return sendJson(res, 404, { error: 'Message not found.' });
          const ex = db.prepare('SELECT 1 FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').get(msgId, userId, emoji);
          if (ex) db.prepare('DELETE FROM message_reactions WHERE message_id = ? AND user_id = ? AND emoji = ?').run(msgId, userId, emoji);
          else db.prepare('INSERT INTO message_reactions (message_id, user_id, emoji) VALUES (?, ?, ?)').run(msgId, userId, emoji);
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        if (req.method === 'POST' && (m = pathname.match(/^\/api\/messages\/([^/]+)$/))) {
          const [, convId] = m;
          const cv = db.prepare('SELECT * FROM conversations WHERE id = ? AND (user_a = ? OR user_b = ?)').get(convId, userId, userId);
          if (!cv) return sendJson(res, 404, { error: 'Conversation not found.' });
          const otherId = cv.user_a === userId ? cv.user_b : cv.user_a;
          const blockedEither = db.prepare('SELECT 1 FROM blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)').get(userId, otherId, otherId, userId);
          if (blockedEither) return sendJson(res, 403, { error: 'Messaging is unavailable because a block is active.' });
          const otherSettings = db.prepare('SELECT dm_policy FROM user_settings WHERE user_id = ?').get(otherId);
          if (otherSettings?.dm_policy === 'off') {
            return sendJson(res, 403, { error: 'This member has disabled direct messages.' });
          }

          const body = await readJson(req);
          const text = sanitizeText(body.body, MAX_MESSAGE_LENGTH);
          if (!text) return sendJson(res, 400, { error: 'Type a message before sending.' });
          const nowIso = new Date().toISOString();
          db.prepare('INSERT INTO messages (id, conversation_id, sender_id, body, status, read_by_recipient, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)').run(
            `m-${crypto.randomUUID()}`,
            convId,
            userId,
            text,
            'sent',
            nowIso,
          );
          db.prepare('UPDATE conversations SET updated_at = ? WHERE id = ?').run(nowIso, convId);
          return sendJson(res, 201, { state: buildBootstrapState(db, userId) });
        }

        // Notifications
        if (req.method === 'POST' && pathname === '/api/notifications/read-all') {
          db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(userId);
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }
        if (req.method === 'POST' && (m = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/))) {
          db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(m[1], userId);
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        // Settings
        if (req.method === 'PATCH' && pathname === '/api/settings') {
          const body = await readJson(req);
          const colMap = {
            privateProfile: 'private_profile',
            restrictUnknownMentions: 'restrict_unknown_mentions',
            hideOnlineStatus: 'hide_online_status',
            reducedMotion: 'reduced_motion',
            highContrastBoost: 'high_contrast_boost',
            captionsAlwaysOn: 'captions_always_on',
            youthSafetyMode: 'youth_safety_mode',
            audioMutedByDefault: 'audio_muted_by_default',
          };
          const sets = ['updated_at = ?'];
          const vals = [new Date().toISOString()];
          for (const [k, col] of Object.entries(colMap)) {
            if (typeof body[k] === 'boolean') {
              sets.push(`${col} = ?`);
              vals.push(body[k] ? 1 : 0);
            }
          }
          if (['friends_only', 'circles_and_friends', 'off'].includes(body.dmPolicy)) {
            sets.push('dm_policy = ?');
            vals.push(body.dmPolicy);
          }
          if (['strict', 'standard', 'relaxed'].includes(body.contentFilter)) {
            sets.push('content_filter = ?');
            vals.push(body.contentFilter);
          }
          if (body.screenTimeReminderMins === null || [30, 45, 60, 90].includes(body.screenTimeReminderMins)) {
            sets.push('screen_time_reminder_mins = ?');
            vals.push(body.screenTimeReminderMins);
          }
          vals.push(userId);
          db.prepare(`UPDATE user_settings SET ${sets.join(', ')} WHERE user_id = ?`).run(...vals);
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        // Profile
        if (req.method === 'PATCH' && pathname === '/api/profile') {
          const body = await readJson(req);
          const cur = db.prepare('SELECT display_name, bio, initials, interests_json FROM users WHERE id = ?').get(userId);
          const nextName = body.displayName ? sanitizeText(body.displayName, MAX_NAME_LENGTH) || cur.display_name : cur.display_name;
          const nextBio = body.bio !== undefined ? sanitizeText(body.bio, MAX_BIO_LENGTH) : cur.bio;
          const nextInterests = Array.isArray(body.interests)
            ? body.interests.map((x) => sanitizeText(x, 24)).filter(Boolean).slice(0, 8)
            : JSON.parse(cur.interests_json || '[]');
          db.prepare('UPDATE users SET display_name = ?, bio = ?, initials = ?, interests_json = ? WHERE id = ?').run(
            nextName,
            nextBio,
            computeInitials(nextName),
            JSON.stringify(nextInterests),
            userId,
          );
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }

        // Safety: Block / Mute / Report
        if (req.method === 'POST' && pathname === '/api/safety/block') {
          const body = await readJson(req);
          const targetId = String(body.userId || '');
          if (targetId && targetId !== userId && db.prepare('SELECT id FROM users WHERE id = ?').get(targetId)) {
            db.prepare('INSERT OR IGNORE INTO blocks (blocker_id, blocked_id) VALUES (?, ?)').run(userId, targetId);
          }
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }
        if (req.method === 'DELETE' && (m = pathname.match(/^\/api\/safety\/block\/([^/]+)$/))) {
          db.prepare('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?').run(userId, m[1]);
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }
        if (req.method === 'POST' && pathname === '/api/safety/mute') {
          const body = await readJson(req);
          const targetId = String(body.userId || '');
          if (targetId && targetId !== userId && db.prepare('SELECT id FROM users WHERE id = ?').get(targetId)) {
            db.prepare('INSERT OR IGNORE INTO mutes (muter_id, muted_id) VALUES (?, ?)').run(userId, targetId);
          }
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }
        if (req.method === 'DELETE' && (m = pathname.match(/^\/api\/safety\/mute\/([^/]+)$/))) {
          db.prepare('DELETE FROM mutes WHERE muter_id = ? AND muted_id = ?').run(userId, m[1]);
          return sendJson(res, 200, { state: buildBootstrapState(db, userId) });
        }
        if (req.method === 'POST' && pathname === '/api/safety/report') {
          const body = await readJson(req);
          const targetType = ['post', 'user', 'message', 'circle', 'video'].includes(body.targetType) ? body.targetType : 'post';
          const targetId = sanitizeText(body.targetId, 80);
          const targetLabel = sanitizeText(body.targetLabel, 60) || targetType;
          const reason = sanitizeText(body.reason, 120) || 'Community guideline review';
          const nowIso = new Date().toISOString();
          db.prepare('INSERT INTO safety_reports (id, reporter_id, target_type, target_id, target_label, reason, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
            `rep-${crypto.randomUUID()}`,
            userId,
            targetType,
            targetId,
            targetLabel,
            reason,
            'queued',
            nowIso,
          );
          db.prepare('INSERT INTO notifications (id, user_id, category, title, body, target_screen, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)').run(
            `nt-${crypto.randomUUID()}`,
            userId,
            'safety',
            'Safety report queued',
            `Logged for “${reason}” on ${targetLabel}.`,
            'settings',
            nowIso,
          );
          return sendJson(res, 201, { state: buildBootstrapState(db, userId) });
        }

        // Export own data
        if (req.method === 'GET' && pathname === '/api/export') {
          const snapshot = buildBootstrapState(db, userId);
          return sendJson(res, 200, {
            mode: 'sqlite_local_backend',
            exportedAt: new Date().toISOString(),
            user: snapshot.currentUser,
            joinedCircles: snapshot.circles.filter((c) => c.isJoined).map((c) => c.name),
            myPosts: snapshot.posts.filter((p) => p.authorId === userId),
            settings: snapshot.settings,
            blockedUserIds: snapshot.blockedUserIds,
            mutedUserIds: snapshot.mutedUserIds,
            reportsCount: snapshot.reports.length,
          });
        }

        // Delete own account (cascades sessions & personal rows)
        if (req.method === 'DELETE' && pathname === '/api/account') {
          db.prepare('DELETE FROM users WHERE id = ?').run(userId);
          return sendJson(res, 200, { ok: true, deleted: true });
        }

        return sendJson(res, 404, { error: 'API route not found.' });
      }

      // Static web bundle (dist/) with SPA fallback
      const safeRel = path.normalize(pathname === '/' ? '/index.html' : pathname).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(staticDir, safeRel);
      if (!filePath.startsWith(path.resolve(staticDir))) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(staticDir, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        applySecurityHeaders(res, true);
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Sparzi API running. Run `npm run export:web` to build dist/ web frontend.');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      applySecurityHeaders(res, ext === '.html');
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      const status = err && typeof err.status === 'number' ? err.status : 500;
      const msg = status < 500 ? err.message : 'Internal server error.';
      sendJson(res, status, { error: msg });
    }
  });

  server.on('close', () => {
    try {
      db.close();
    } catch {}
  });

  return { server, db };
}
