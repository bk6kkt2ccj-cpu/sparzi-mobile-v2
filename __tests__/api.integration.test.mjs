import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { createSparziServer } from '../server/app.mjs';
import { FICTIONAL_DEMO_PASSWORD } from '../server/db.mjs';

function makeClient(baseUrl) {
  return async function call(route, { method = 'GET', token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${route}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const data = await res.json();
    return { status: res.status, data };
  };
}

describe('Sparzi 2.0 real SQLite API integration', () => {
  let tmpDir;
  let dbPath;
  let server;
  let baseUrl;
  let call;

  before(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sparzi-api-test-'));
    dbPath = path.join(tmpDir, 'test.db');
    const created = createSparziServer({ dbPath, staticDir: path.join(tmpDir, 'no-dist') });
    server = created.server;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
    call = makeClient(baseUrl);
  });

  after(async () => {
    if (server?.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('reports health and exposes public personas without password hashes', async () => {
    const h = await call('/api/health');
    assert.equal(h.status, 200);
    assert.equal(h.data.ok, true);
    assert.equal(h.data.storage, 'sqlite');

    const p = await call('/api/auth/personas');
    assert.equal(p.status, 200);
    assert.equal(p.data.personas.length, 3);
    assert.equal('password_hash' in p.data.personas[0], false);
  });

  it('blocks under-13 registration and requires valid credentials', async () => {
    const u13 = await call('/api/auth/register', {
      method: 'POST',
      body: {
        displayName: 'Too Young',
        handle: 'youngkid',
        password: 'StrongPassword123',
        ageBand: 'under_13',
        acceptedSafetyPledge: true,
      },
    });
    assert.equal(u13.status, 403);

    const noAuth = await call('/api/bootstrap');
    assert.equal(noAuth.status, 401);

    const badPw = await call('/api/auth/login', {
      method: 'POST',
      body: { handle: 'mayalin.demo', password: 'WrongPassword!' },
    });
    assert.equal(badPw.status, 401);
  });

  it('registers real teen user with salted scrypt hash, enforces youth defaults & persists across restart', async () => {
    const reg = await call('/api/auth/register', {
      method: 'POST',
      body: {
        displayName: 'Alex Nova',
        handle: 'alex.nova',
        password: 'SuperSafePassword!99',
        ageBand: 'teen_13_15',
        acceptedSafetyPledge: true,
      },
    });
    assert.equal(reg.status, 201);
    const token = reg.data.token;
    assert.ok(token.length > 20);
    assert.equal(reg.data.state.settings.youthSafetyMode, true);
    assert.equal(reg.data.state.settings.dmPolicy, 'friends_only');
    assert.equal(reg.data.state.settings.contentFilter, 'strict');

    // Duplicate handle rejected
    const dup = await call('/api/auth/register', {
      method: 'POST',
      body: {
        displayName: 'Copy Cat',
        handle: 'alex.nova',
        password: 'AnotherPassword!12',
        ageBand: 'adult_18_plus',
        acceptedSafetyPledge: true,
      },
    });
    assert.equal(dup.status, 409);

    // Create post with poll, vote, switch vote, like, comment, join circle, report
    const postRes = await call('/api/posts', {
      method: 'POST',
      token,
      body: {
        body: 'Hello from persistent SQLite!',
        audience: 'circles',
        circleId: 'circle-builders',
        tags: ['sqlite', 'fullstack'],
        mediaTone: 'aurora',
        pollQuestion: 'Favorite theme?',
        pollOptions: ['Emerald', 'Royal Blue'],
      },
    });
    assert.equal(postRes.status, 201);
    const postId = postRes.data.postId;
    const createdPost = postRes.data.state.posts.find((p) => p.id === postId);
    assert.ok(createdPost);
    assert.equal(createdPost.poll.options.length, 2);

    const vote1 = await call(`/api/posts/${postId}/poll`, {
      method: 'POST',
      token,
      body: { optionId: createdPost.poll.options[0].id },
    });
    assert.equal(vote1.status, 200);
    assert.equal(vote1.data.state.posts.find((p) => p.id === postId).poll.options[0].votes, 1);

    await call(`/api/posts/${postId}/poll`, {
      method: 'POST',
      token,
      body: { optionId: createdPost.poll.options[1].id },
    });
    await call(`/api/posts/${postId}/like`, { method: 'POST', token });
    await call(`/api/posts/${postId}/comments`, { method: 'POST', token, body: { body: 'Persisted!' } });
    await call('/api/circles/circle-soundlab/join', { method: 'POST', token });
    await call('/api/safety/report', {
      method: 'POST',
      token,
      body: { targetType: 'post', targetId: postId, targetLabel: 'Test Post', reason: 'Audit test' },
    });

    // Restart server against the SAME SQLite file to verify real disk persistence!
    await new Promise((resolve) => server.close(resolve));
    const restarted = createSparziServer({ dbPath, staticDir: path.join(tmpDir, 'no-dist') });
    server = restarted.server;
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    call = makeClient(baseUrl);

    const boot = await call('/api/bootstrap', { token });
    assert.equal(boot.status, 200);
    const persisted = boot.data.state.posts.find((p) => p.id === postId);
    assert.equal(persisted.body, 'Hello from persistent SQLite!');
    assert.equal(persisted.likesCount, 1);
    assert.equal(persisted.poll.options[0].votes, 0);
    assert.equal(persisted.poll.options[1].votes, 1);
    assert.equal(persisted.comments[0].body, 'Persisted!');
    assert.equal(boot.data.state.circles.find((c) => c.id === 'circle-soundlab').isJoined, true);
    assert.equal(boot.data.state.reports.length, 1);

    // Export own data & logout revokes session
    const exp = await call('/api/export', { token });
    assert.equal(exp.status, 200);
    assert.equal(exp.data.mode, 'sqlite_local_backend');

    const out = await call('/api/auth/logout', { method: 'POST', token });
    assert.equal(out.status, 200);
    const afterOut = await call('/api/bootstrap', { token });
    assert.equal(afterOut.status, 401);

    // Sign back in with password & delete account cleanly
    const relogin = await call('/api/auth/login', {
      method: 'POST',
      body: { handle: 'alex.nova', password: 'SuperSafePassword!99' },
    });
    assert.equal(relogin.status, 200);
    const del = await call('/api/account', { method: 'DELETE', token: relogin.data.token });
    assert.equal(del.status, 200);
    const ghost = await call('/api/auth/login', {
      method: 'POST',
      body: { handle: 'alex.nova', password: 'SuperSafePassword!99' },
    });
    assert.equal(ghost.status, 401);
  });

  it('supports seeded demo account login, DM send/react, and block enforcement', async () => {
    const login = await call('/api/auth/login', {
      method: 'POST',
      body: { handle: 'mayalin.demo', password: FICTIONAL_DEMO_PASSWORD },
    });
    assert.equal(login.status, 200);
    const token = login.data.token;

    const sent = await call('/api/messages/cv-1', {
      method: 'POST',
      token,
      body: { body: 'Yes, heading out with binoculars!' },
    });
    assert.equal(sent.status, 201);
    const msgId = sent.data.state.conversations.find((c) => c.id === 'cv-1').messages.at(-1).id;

    const rx = await call(`/api/messages/cv-1/${msgId}/react`, {
      method: 'POST',
      token,
      body: { emoji: '✨' },
    });
    assert.equal(rx.status, 200);

    await call('/api/safety/block', { method: 'POST', token, body: { userId: 'user-elena' } });
    const blockedDm = await call('/api/messages/cv-1', {
      method: 'POST',
      token,
      body: { body: 'Should be blocked' },
    });
    assert.equal(blockedDm.status, 403);
  });
});
