import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  defaultSettingsForAgeBand,
  formatRelativeTime,
  hashPassword,
} from './security.mjs';

export const FICTIONAL_DEMO_PASSWORD = 'SparziDemo!2026';

export function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');
  migrateSchema(db);
  seedIfEmpty(db);
  return db;
}

function migrateSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      handle TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      bio TEXT NOT NULL DEFAULT '',
      initials TEXT NOT NULL,
      avatar_color TEXT NOT NULL DEFAULT '#16A34A',
      location_label TEXT NOT NULL DEFAULT 'Local Server · Sparzi',
      interests_json TEXT NOT NULL DEFAULT '[]',
      age_band TEXT NOT NULL CHECK (age_band IN ('teen_13_15', 'teen_16_17', 'adult_18_plus')),
      is_demo_account INTEGER NOT NULL DEFAULT 0,
      is_verified_demo INTEGER NOT NULL DEFAULT 0,
      pinned_post_id TEXT,
      followers_count INTEGER NOT NULL DEFAULT 0,
      following_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      private_profile INTEGER NOT NULL DEFAULT 1,
      dm_policy TEXT NOT NULL DEFAULT 'circles_and_friends'
        CHECK (dm_policy IN ('friends_only', 'circles_and_friends', 'off')),
      content_filter TEXT NOT NULL DEFAULT 'standard'
        CHECK (content_filter IN ('strict', 'standard', 'relaxed')),
      restrict_unknown_mentions INTEGER NOT NULL DEFAULT 1,
      hide_online_status INTEGER NOT NULL DEFAULT 0,
      screen_time_reminder_mins INTEGER DEFAULT 60,
      reduced_motion INTEGER NOT NULL DEFAULT 0,
      high_contrast_boost INTEGER NOT NULL DEFAULT 0,
      captions_always_on INTEGER NOT NULL DEFAULT 1,
      youth_safety_mode INTEGER NOT NULL DEFAULT 0,
      audio_muted_by_default INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS circles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      member_base_count INTEGER NOT NULL DEFAULT 0,
      is_youth_safe_moderated INTEGER NOT NULL DEFAULT 1,
      accent_tone TEXT NOT NULL DEFAULT 'orbital',
      rules_json TEXT NOT NULL DEFAULT '[]',
      channels_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS circle_memberships (
      circle_id TEXT NOT NULL REFERENCES circles(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (circle_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS stories (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      tone TEXT NOT NULL DEFAULT 'orbital',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS story_views (
      story_id TEXT NOT NULL REFERENCES stories(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      viewed_at TEXT NOT NULL,
      PRIMARY KEY (story_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      circle_id TEXT REFERENCES circles(id) ON DELETE SET NULL,
      body TEXT NOT NULL,
      tags_json TEXT NOT NULL DEFAULT '[]',
      media_label TEXT,
      media_tone TEXT,
      audience TEXT NOT NULL DEFAULT 'public'
        CHECK (audience IN ('public', 'circles', 'friends')),
      poll_question TEXT,
      base_likes INTEGER NOT NULL DEFAULT 0,
      base_resparks INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS poll_options (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      base_votes INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS poll_votes (
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      option_id TEXT NOT NULL REFERENCES poll_options(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (post_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS post_likes (
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (post_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS post_resparks (
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (post_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS post_saves (
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (post_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS post_comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS watch_items (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      duration_sec INTEGER NOT NULL,
      duration_label TEXT NOT NULL,
      category TEXT NOT NULL,
      caption TEXT NOT NULL,
      base_likes INTEGER NOT NULL DEFAULT 0,
      views_label TEXT NOT NULL,
      tone TEXT NOT NULL DEFAULT 'orbital'
    );

    CREATE TABLE IF NOT EXISTS watch_likes (
      watch_id TEXT NOT NULL REFERENCES watch_items(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (watch_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS watch_saves (
      watch_id TEXT NOT NULL REFERENCES watch_items(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (watch_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS creator_follows (
      creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (creator_id, follower_id)
    );

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      user_a TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      user_b TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      relationship TEXT NOT NULL DEFAULT 'Circle Member',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'sent',
      read_by_recipient INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS message_reactions (
      message_id TEXT NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      emoji TEXT NOT NULL,
      PRIMARY KEY (message_id, user_id, emoji)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      target_screen TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS blocks (
      blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (blocker_id, blocked_id)
    );

    CREATE TABLE IF NOT EXISTS mutes (
      muter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      muted_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY (muter_id, muted_id)
    );

    CREATE TABLE IF NOT EXISTS safety_reports (
      id TEXT PRIMARY KEY,
      reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      target_label TEXT NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      created_at TEXT NOT NULL
    );
  `);
}

function seedIfEmpty(db) {
  const existing = db.prepare('SELECT COUNT(*) AS cnt FROM users').get();
  if (existing && existing.cnt > 0) return;

  const now = Date.now();
  const ago = (mins) => new Date(now - mins * 60_000).toISOString();
  const demoHash = hashPassword(FICTIONAL_DEMO_PASSWORD);

  const insertUser = db.prepare(`
    INSERT INTO users (id, display_name, handle, password_hash, bio, initials, avatar_color, location_label, interests_json, age_band, is_demo_account, is_verified_demo, pinned_post_id, followers_count, following_count, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?)
  `);
  const insertSettings = db.prepare(`
    INSERT INTO user_settings (user_id, private_profile, dm_policy, content_filter, restrict_unknown_mentions, hide_online_status, screen_time_reminder_mins, reduced_motion, high_contrast_boost, captions_always_on, youth_safety_mode, audio_muted_by_default, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const seedUsers = [
    ['persona-maya', 'Maya Lin', 'mayalin.demo', 'Mobile designer, weekend astrophotographer & tea enthusiast. Building calm social spaces.', 'ML', '#16A34A', 'Pacific Orbit · Demo', ['Design', 'Space', 'Accessibility', 'Photography'], 'adult_18_plus', 1, 'post-201', 1412, 263],
    ['persona-devon', 'Devon Brooks', 'devonb.demo', 'Robotics club lead & synth tinkerer. Always exploring with STEM Circles.', 'DB', '#2563EB', 'Youth Safety Mode · Demo', ['Robotics', 'Music', 'Science', 'Coding'], 'teen_16_17', 0, null, 348, 92],
    ['persona-priya', 'Priya Nair', 'priya.demo', 'Community gardener & climate-tech writer sharing hopeful stories.', 'PN', '#0D9488', 'Green Horizon · Demo', ['Nature', 'Writing', 'Climate', 'Cooking'], 'adult_18_plus', 0, null, 890, 184],
    ['user-elena', 'Elena Ortiz', 'elena.demo', 'Night-sky photographer & amateur astronomer.', 'EO', '#0EA5E9', 'Orbital Circle', ['Space', 'Photography'], 'adult_18_plus', 0, null, 612, 140],
    ['user-tariq', 'Tariq Hassan', 'tariq.demo', 'Accessibility engineer obsessed with 44pt tap targets.', 'TH', '#10B981', 'Indie Builders', ['Accessibility', 'Design'], 'adult_18_plus', 0, null, 504, 128],
    ['user-hana', 'Hana Sato', 'hana.demo', 'Urban rooftop gardener & neighborhood seed saver.', 'HS', '#14B8A6', 'Green Horizon', ['Nature', 'Gardening'], 'adult_18_plus', 0, null, 745, 205],
    ['user-kai', 'Kai Novak', 'kai.demo', 'Ambient synth & calm audio producer.', 'KN', '#3B82F6', 'Sound Lab', ['Music', 'Audio'], 'adult_18_plus', 0, null, 419, 102],
  ];

  for (const u of seedUsers) {
    insertUser.run(u[0], u[1], u[2], demoHash, u[3], u[4], u[5], u[6], JSON.stringify(u[7]), u[8], u[9], u[10], u[11], u[12], ago(1800));
    const s = defaultSettingsForAgeBand(u[8]);
    insertSettings.run(
      u[0],
      s.privateProfile ? 1 : 0,
      s.dmPolicy,
      s.contentFilter,
      s.restrictUnknownMentions ? 1 : 0,
      s.hideOnlineStatus ? 1 : 0,
      s.screenTimeReminderMins,
      0,
      0,
      1,
      s.youthSafetyMode ? 1 : 0,
      1,
      ago(1800),
    );
  }

  const insertCircle = db.prepare(`
    INSERT INTO circles (id, name, category, description, member_base_count, is_youth_safe_moderated, accent_tone, rules_json, channels_json)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
  `);
  insertCircle.run('circle-builders', 'Indie Builders', 'Tech & Design', 'Accessible mobile craft, honest feedback, and calm product design for independent makers.', 5139, 'studio', JSON.stringify(['Lead with constructive feedback', 'Credit original creators', 'No spam or crypto pitches']), JSON.stringify([{ id: 'ch-ui', name: '#ui-critiques', topic: 'Share screens & contrast reviews' }, { id: 'ch-a11y', name: '#accessibility', topic: 'Screen readers, captions & touch targets' }]));
  insertCircle.run('circle-cosmos', 'Orbital & Night Sky', 'Science & Space', 'Astrophotography, launch schedules, and beginner telescope tips across every hemisphere.', 9839, 'orbital', JSON.stringify(['Share location only broadly (no home GPS)', 'Keep discussions welcoming for newcomers']), JSON.stringify([{ id: 'ch-moon', name: '#moon-watch', topic: 'Tonight’s phase & visibility' }, { id: 'ch-gear', name: '#starter-gear', topic: 'Binoculars and phone tripod tips' }]));
  insertCircle.run('circle-soundlab', 'Spark Sound Lab', 'Music & Audio', 'Acoustic jams, ambient loops, and friendly synth walkthroughs.', 3420, 'cobalt', JSON.stringify(['Only share audio you own', 'Tag volume spikes clearly']), JSON.stringify([{ id: 'ch-loops', name: '#60s-loops', topic: 'Quick creative sketches' }]));
  insertCircle.run('circle-green', 'Green Horizon', 'Nature & Climate', 'Urban gardens, trail cleanups, and grounded climate optimism.', 6890, 'forest', JSON.stringify(['Share actionable local wins', 'Respect wildlife & public parks']), JSON.stringify([{ id: 'ch-garden', name: '#balcony-gardens', topic: 'Small-space herbs & compost' }]));
  insertCircle.run('circle-aurora', 'Calm Creators', 'Wellbeing', 'Slow-web photography, mindful screen habits, and zero-algorithm journaling.', 2764, 'aurora', JSON.stringify(['No hustle-culture shaming', 'Supportive tone always']), JSON.stringify([{ id: 'ch-reset', name: '#weekly-wins', topic: 'Celebrate tiny creative steps' }]));

  const insertMember = db.prepare('INSERT INTO circle_memberships (circle_id, user_id, created_at) VALUES (?, ?, ?)');
  insertMember.run('circle-builders', 'persona-maya', ago(900));
  insertMember.run('circle-cosmos', 'persona-maya', ago(900));
  insertMember.run('circle-aurora', 'persona-maya', ago(900));
  insertMember.run('circle-builders', 'persona-devon', ago(700));
  insertMember.run('circle-green', 'persona-priya', ago(700));

  const insertStory = db.prepare('INSERT INTO stories (id, author_id, title, body, tone, created_at) VALUES (?, ?, ?, ?, ?, ?)');
  insertStory.run('st-1', 'user-elena', 'Clear Skies Tonight', 'Saturn is visible low on the eastern horizon for the next 90 minutes. Grab binoculars if you can!', 'orbital', ago(8));
  insertStory.run('st-2', 'user-tariq', 'Tap Target Audit', 'Bumped every icon control to at least 44pt — huge difference on one-handed iPhone Safari!', 'studio', ago(22));
  insertStory.run('st-3', 'user-hana', 'Basil Harvest', 'Fresh herbs straight from the community crate. Free cuttings for Circle neighbors this Saturday.', 'forest', ago(65));
  insertStory.run('st-4', 'user-kai', 'Midnight Loop', 'Sketching a calm 72 BPM orbital pad for late-night studying.', 'cobalt', ago(120));
  insertStory.run('st-5', 'persona-priya', 'Northern Lights Sim', 'Testing an emerald aurora color ramp for Sparzi night-sky cards.', 'aurora', ago(180));

  const insertPost = db.prepare(`
    INSERT INTO posts (id, author_id, circle_id, body, tags_json, media_label, media_tone, audience, poll_question, base_likes, base_resparks, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertPost.run('post-201', 'persona-maya', 'circle-builders', 'Sparzi is now backed by a real SQLite database, salted scrypt auth, and persistent sessions. What should we ship next?', JSON.stringify(['sparzi', 'fullstack', 'safety']), 'Sparzi Real Backend', 'aurora', 'public', 'Which live feature excites you most?', 117, 24, ago(6));
  insertPost.run('post-202', 'user-elena', 'circle-cosmos', 'Crescent moon rising right above the treeline tonight. No filters — just a tripod and five quiet minutes outside.', JSON.stringify(['astronomy', 'nightsky']), 'Crescent Moon · Orbital', 'orbital', 'public', null, 146, 19, ago(24));
  insertPost.run('post-203', 'user-tariq', 'circle-builders', 'Friendly reminder: dark mode needs generous contrast ratios and calm borders so it actually feels restful on OLED screens.', JSON.stringify(['accessibility', 'ui']), 'Contrast Audit · Studio Card', 'studio', 'circles', null, 93, 11, ago(65));
  insertPost.run('post-204', 'user-hana', 'circle-green', 'Rooftop basil and mint hit harvest height this morning. Dropping free seed envelopes at the community hub this weekend!', JSON.stringify(['garden', 'climate']), 'Urban Forest Crate', 'forest', 'public', null, 214, 31, ago(120));
  insertPost.run('post-205', 'user-kai', 'circle-soundlab', 'Composed a 60-second ambient chord bed inspired by orbital telemetry pings. Headphones recommended.', JSON.stringify(['ambient', 'audio']), 'Orbital Waveform · 1:00', 'cobalt', 'public', null, 78, 9, ago(180));

  const insertOpt = db.prepare('INSERT INTO poll_options (id, post_id, label, base_votes, sort_order) VALUES (?, ?, ?, ?, ?)');
  insertOpt.run('opt-1', 'post-201', 'Circle channels & rules', 42, 0);
  insertOpt.run('opt-2', 'post-201', 'Watch captions & audio', 29, 1);
  insertOpt.run('opt-3', 'post-201', 'Youth Safety & DM shields', 54, 2);

  db.prepare('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)').run('post-201', 'persona-maya');
  db.prepare('INSERT INTO post_saves (post_id, user_id) VALUES (?, ?)').run('post-201', 'persona-maya');
  db.prepare('INSERT INTO post_saves (post_id, user_id) VALUES (?, ?)').run('post-203', 'persona-maya');
  db.prepare('INSERT INTO post_comments (id, post_id, author_id, body, created_at) VALUES (?, ?, ?, ?, ?)').run('c-201', 'post-201', 'user-tariq', 'Persistent sessions + youth-safety defaults feel super solid!', ago(3));

  const insertWatch = db.prepare(`
    INSERT INTO watch_items (id, title, creator_id, duration_sec, duration_label, category, caption, base_likes, views_label, tone)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertWatch.run('w-1', 'Orbital Dusk Time-Lapse', 'user-elena', 58, '0:58', 'Space', '“Twilight curves cleanly across the horizon when you step back far enough.”', 1640, '14.2K views', 'orbital');
  insertWatch.run('w-2', 'Emerald Aurora Palette Study', 'persona-priya', 44, '0:44', 'Design', '“Pairing deep royal navy with emerald keeps energy high without visual fatigue.”', 979, '8.4K views', 'aurora');
  insertWatch.run('w-3', 'Calm Mobile Controls in 60 Seconds', 'user-tariq', 60, '1:00', 'Accessibility', '“Readable captions, generous touch targets, and honest privacy labels build real trust.”', 1210, '11.0K views', 'studio');
  insertWatch.run('w-4', 'Balcony Herb Garden Walkthrough', 'user-hana', 48, '0:48', 'Nature', '“Two sunlit crates, steady drainage, and patience keep fresh herbs growing all season.”', 1320, '10.6K views', 'forest');

  db.prepare('INSERT INTO watch_likes (watch_id, user_id) VALUES (?, ?)').run('w-2', 'persona-maya');
  db.prepare('INSERT INTO watch_saves (watch_id, user_id) VALUES (?, ?)').run('w-1', 'persona-maya');
  db.prepare('INSERT INTO creator_follows (creator_id, follower_id) VALUES (?, ?)').run('user-elena', 'persona-maya');
  db.prepare('INSERT INTO creator_follows (creator_id, follower_id) VALUES (?, ?)').run('user-tariq', 'persona-maya');

  const insertConv = db.prepare('INSERT INTO conversations (id, user_a, user_b, relationship, updated_at) VALUES (?, ?, ?, ?, ?)');
  insertConv.run('cv-1', 'persona-maya', 'user-elena', 'Circle Member', ago(4));
  insertConv.run('cv-2', 'persona-maya', 'user-tariq', 'Friend', ago(46));
  insertConv.run('cv-3', 'persona-maya', 'persona-priya', 'Circle Member', ago(120));

  const insertMsg = db.prepare('INSERT INTO messages (id, conversation_id, sender_id, body, status, read_by_recipient, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
  insertMsg.run('msg-1', 'cv-1', 'user-elena', 'Loving the Sparzi 2.0 orbital refresh!', 'sent', 0, ago(11));
  insertMsg.run('msg-2', 'cv-1', 'user-elena', 'Are you catching tonight’s crescent moon?', 'sent', 0, ago(4));
  insertMsg.run('msg-3', 'cv-2', 'user-tariq', 'The contrast audit passed AA everywhere!', 'sent', 1, ago(46));
  insertMsg.run('msg-4', 'cv-3', 'persona-priya', 'Sent over the aurora palette notes.', 'sent', 0, ago(120));

  db.prepare('INSERT INTO message_reactions (message_id, user_id, emoji) VALUES (?, ?, ?)').run('msg-1', 'user-elena', '✨');
  db.prepare('INSERT INTO message_reactions (message_id, user_id, emoji) VALUES (?, ?, ?)').run('msg-3', 'persona-maya', '💚');

  const insertNotif = db.prepare('INSERT INTO notifications (id, user_id, category, title, body, target_screen, is_read, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  insertNotif.run('nt-1', 'persona-maya', 'circle', 'New poll in Indie Builders', 'Vote on what ships next on the Sparzi backend.', 'home', 0, ago(6));
  insertNotif.run('nt-2', 'persona-maya', 'message', 'Elena Ortiz sent a message', '“Are you catching tonight’s crescent moon?”', 'messages', 0, ago(4));
  insertNotif.run('nt-3', 'persona-maya', 'like', 'Hana Sato & 11 others liked your spark', '“Sparzi is now backed by a real SQLite database…”', 'my_space', 0, ago(18));
  insertNotif.run('nt-4', 'persona-maya', 'safety', 'Privacy & Youth Safety Defaults Active', 'Private-by-default profile and DM shield protections are enabled.', 'settings', 1, ago(1600));
  insertNotif.run('nt-5', 'persona-maya', 'comment', 'Tariq Hassan replied to your spark', '“Persistent sessions + youth-safety defaults feel super solid!”', 'home', 1, ago(1500));
}

export function buildUserProfile(db, userId) {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!row) return null;
  const sparksCount = db.prepare('SELECT COUNT(*) AS cnt FROM posts WHERE author_id = ?').get(userId).cnt;
  return {
    id: row.id,
    displayName: row.display_name,
    handle: row.handle,
    bio: row.bio,
    initials: row.initials,
    avatarColor: row.avatar_color,
    locationLabel: row.location_label,
    interests: JSON.parse(row.interests_json || '[]'),
    ageBand: row.age_band,
    followersCount: row.followers_count,
    followingCount: row.following_count,
    sparksCount,
    pinnedPostId: row.pinned_post_id || undefined,
    isDemoAccount: Boolean(row.is_demo_account),
    isVerifiedDemo: Boolean(row.is_verified_demo),
  };
}

export function buildSettings(db, userId) {
  const row = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId);
  if (!row) return defaultSettingsForAgeBand('adult_18_plus');
  return {
    privateProfile: Boolean(row.private_profile),
    dmPolicy: row.dm_policy,
    contentFilter: row.content_filter,
    restrictUnknownMentions: Boolean(row.restrict_unknown_mentions),
    hideOnlineStatus: Boolean(row.hide_online_status),
    screenTimeReminderMins: row.screen_time_reminder_mins,
    reducedMotion: Boolean(row.reduced_motion),
    highContrastBoost: Boolean(row.high_contrast_boost),
    captionsAlwaysOn: Boolean(row.captions_always_on),
    youthSafetyMode: Boolean(row.youth_safety_mode),
    audioMutedByDefault: Boolean(row.audio_muted_by_default),
  };
}

export function buildBootstrapState(db, userId) {
  const currentUser = buildUserProfile(db, userId);
  if (!currentUser) return null;

  const settings = buildSettings(db, userId);
  const blockedRows = db.prepare('SELECT blocked_id FROM blocks WHERE blocker_id = ?').all(userId);
  const mutedRows = db.prepare('SELECT muted_id FROM mutes WHERE muter_id = ?').all(userId);
  const blockedUserIds = blockedRows.map((r) => r.blocked_id);
  const mutedUserIds = mutedRows.map((r) => r.muted_id);
  const blockedSet = new Set(blockedUserIds);

  const circles = db.prepare('SELECT * FROM circles').all().map((c) => {
    const memberExtra = db.prepare('SELECT COUNT(*) AS cnt FROM circle_memberships WHERE circle_id = ?').get(c.id).cnt;
    const isJoined = Boolean(
      db.prepare('SELECT 1 FROM circle_memberships WHERE circle_id = ? AND user_id = ?').get(c.id, userId),
    );
    return {
      id: c.id,
      name: c.name,
      category: c.category,
      description: c.description,
      memberCount: c.member_base_count + memberExtra,
      isJoined,
      isYouthSafeModerated: Boolean(c.is_youth_safe_moderated),
      accentTone: c.accent_tone,
      rules: JSON.parse(c.rules_json || '[]'),
      channels: JSON.parse(c.channels_json || '[]'),
    };
  });
  const circleMap = new Map(circles.map((c) => [c.id, c]));

  const stories = db.prepare(`
    SELECT s.*, u.display_name, u.initials, u.avatar_color
    FROM stories s
    JOIN users u ON u.id = s.author_id
    ORDER BY s.created_at DESC
  `).all()
    .filter((s) => !blockedSet.has(s.author_id))
    .map((s) => {
      const seen = Boolean(db.prepare('SELECT 1 FROM story_views WHERE story_id = ? AND user_id = ?').get(s.id, userId));
      return {
        id: s.id,
        authorId: s.author_id,
        authorName: s.display_name.split(' ')[0],
        initials: s.initials,
        color: s.avatar_color,
        title: s.title,
        body: s.body,
        tone: s.tone,
        createdAtLabel: formatRelativeTime(s.created_at),
        seen,
      };
    });

  const posts = db.prepare(`
    SELECT p.*, u.display_name, u.handle, u.initials, u.avatar_color
    FROM posts p
    JOIN users u ON u.id = p.author_id
    ORDER BY p.created_at DESC
  `).all()
    .filter((p) => !blockedSet.has(p.author_id))
    .map((p) => {
      const likeExtra = db.prepare('SELECT COUNT(*) AS cnt FROM post_likes WHERE post_id = ?').get(p.id).cnt;
      const resparkExtra = db.prepare('SELECT COUNT(*) AS cnt FROM post_resparks WHERE post_id = ?').get(p.id).cnt;
      const likedByMe = Boolean(db.prepare('SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?').get(p.id, userId));
      const resparkedByMe = Boolean(db.prepare('SELECT 1 FROM post_resparks WHERE post_id = ? AND user_id = ?').get(p.id, userId));
      const savedByMe = Boolean(db.prepare('SELECT 1 FROM post_saves WHERE post_id = ? AND user_id = ?').get(p.id, userId));

      let poll;
      if (p.poll_question) {
        const opts = db.prepare('SELECT * FROM poll_options WHERE post_id = ? ORDER BY sort_order ASC').all(p.id).map((o) => {
          const votesExtra = db.prepare('SELECT COUNT(*) AS cnt FROM poll_votes WHERE option_id = ?').get(o.id).cnt;
          return { id: o.id, label: o.label, votes: o.base_votes + votesExtra };
        });
        const myVote = db.prepare('SELECT option_id FROM poll_votes WHERE post_id = ? AND user_id = ?').get(p.id, userId);
        poll = {
          question: p.poll_question,
          options: opts,
          votedOptionId: myVote?.option_id || undefined,
        };
      }

      const comments = db.prepare(`
        SELECT cm.*, u.display_name, u.handle
        FROM post_comments cm
        JOIN users u ON u.id = cm.author_id
        WHERE cm.post_id = ?
        ORDER BY cm.created_at ASC
      `).all(p.id).map((cm) => ({
        id: cm.id,
        authorId: cm.author_id,
        authorName: cm.display_name,
        authorHandle: cm.handle,
        body: cm.body,
        createdAtLabel: formatRelativeTime(cm.created_at),
      }));

      return {
        id: p.id,
        authorId: p.author_id,
        authorName: p.display_name,
        authorHandle: p.handle,
        authorInitials: p.initials,
        authorColor: p.avatar_color,
        circleId: p.circle_id || undefined,
        circleName: p.circle_id ? circleMap.get(p.circle_id)?.name : undefined,
        body: p.body,
        tags: JSON.parse(p.tags_json || '[]'),
        mediaLabel: p.media_label || undefined,
        mediaTone: p.media_tone || undefined,
        poll,
        audience: p.audience,
        createdAtLabel: formatRelativeTime(p.created_at),
        likesCount: p.base_likes + likeExtra,
        likedByMe,
        resparkCount: p.base_resparks + resparkExtra,
        resparkedByMe,
        savedByMe,
        comments,
        isUserCreated: p.author_id === userId,
      };
    });

  const watchItems = db.prepare(`
    SELECT w.*, u.display_name, u.handle
    FROM watch_items w
    JOIN users u ON u.id = w.creator_id
  `).all().map((w) => {
    const likeExtra = db.prepare('SELECT COUNT(*) AS cnt FROM watch_likes WHERE watch_id = ?').get(w.id).cnt;
    return {
      id: w.id,
      title: w.title,
      creatorId: w.creator_id,
      creatorName: w.display_name,
      creatorHandle: w.handle,
      durationSec: w.duration_sec,
      durationLabel: w.duration_label,
      category: w.category,
      caption: w.caption,
      likesCount: w.base_likes + likeExtra,
      likedByMe: Boolean(db.prepare('SELECT 1 FROM watch_likes WHERE watch_id = ? AND user_id = ?').get(w.id, userId)),
      savedByMe: Boolean(db.prepare('SELECT 1 FROM watch_saves WHERE watch_id = ? AND user_id = ?').get(w.id, userId)),
      followingCreator: Boolean(db.prepare('SELECT 1 FROM creator_follows WHERE creator_id = ? AND follower_id = ?').get(w.creator_id, userId)),
      viewsLabel: w.views_label,
      tone: w.tone,
    };
  });

  const conversations = db.prepare(`
    SELECT * FROM conversations
    WHERE user_a = ? OR user_b = ?
    ORDER BY updated_at DESC
  `).all(userId, userId).map((cv) => {
    const otherId = cv.user_a === userId ? cv.user_b : cv.user_a;
    const other = db.prepare('SELECT * FROM users WHERE id = ?').get(otherId);
    const msgs = db.prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC').all(cv.id).map((m) => {
      const rxRows = db.prepare('SELECT emoji, user_id FROM message_reactions WHERE message_id = ?').all(m.id);
      const grouped = new Map();
      for (const r of rxRows) {
        const cur = grouped.get(r.emoji) || { emoji: r.emoji, count: 0, reactedByMe: false };
        cur.count += 1;
        if (r.user_id === userId) cur.reactedByMe = true;
        grouped.set(r.emoji, cur);
      }
      return {
        id: m.id,
        conversationId: m.conversation_id,
        senderId: m.sender_id,
        body: m.body,
        createdAtLabel: formatRelativeTime(m.created_at),
        status: m.status,
        reactions: [...grouped.values()],
      };
    });
    const unreadCount = db.prepare(`
      SELECT COUNT(*) AS cnt FROM messages
      WHERE conversation_id = ? AND sender_id != ? AND read_by_recipient = 0
    `).get(cv.id, userId).cnt;
    const last = msgs.at(-1);
    return {
      id: cv.id,
      participantId: otherId,
      participantName: other?.display_name || 'Sparzi Member',
      participantHandle: other?.handle || 'member',
      participantInitials: other?.initials || 'SP',
      participantColor: other?.avatar_color || '#16A34A',
      relationship: cv.relationship,
      onlineLabel: 'Active · Local Server',
      unreadCount,
      lastMessagePreview: last?.body || 'Start a conversation',
      lastUpdatedLabel: formatRelativeTime(cv.updated_at),
      messages: msgs,
    };
  });

  const notifications = db.prepare(`
    SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50
  `).all(userId).map((n) => {
    const ageHours = (Date.now() - Date.parse(n.created_at)) / 3_600_000;
    return {
      id: n.id,
      category: n.category,
      group: ageHours < 24 ? 'Today' : 'Earlier',
      title: n.title,
      body: n.body,
      createdAtLabel: formatRelativeTime(n.created_at),
      read: Boolean(n.is_read),
      targetScreen: n.target_screen || undefined,
    };
  });

  const reports = db.prepare(`
    SELECT * FROM safety_reports WHERE reporter_id = ? ORDER BY created_at DESC LIMIT 50
  `).all(userId).map((r) => ({
    id: r.id,
    targetType: r.target_type,
    targetId: r.target_id,
    targetLabel: r.target_label,
    reason: r.reason,
    createdAtIso: r.created_at,
    simulated: true,
  }));

  return {
    isAuthenticated: true,
    currentUser,
    stories,
    posts,
    circles,
    watchItems,
    conversations,
    notifications,
    settings,
    blockedUserIds,
    mutedUserIds,
    reports,
    activeScreen: 'home',
    activeTab: 'home',
    selectedConversationId: null,
    selectedCircleId: null,
    toastText: null,
    lastResetAtIso: new Date().toISOString(),
  };
}
