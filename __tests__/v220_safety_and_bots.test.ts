import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_PERSONAS, DEFAULT_PRIVACY_SETTINGS } from '../src/data/seed.ts';
import { localDemoRepository } from '../src/services/api.ts';
import {
  generateCommentBotReply,
  generateDmBotReply,
  generatePostBotReply,
  pickDemoBots,
} from '../src/utils/demoBots.ts';
import {
  canDmUser,
  checkMessageSafety,
  safeImageUri,
  safeVideoUri,
} from '../src/utils/safety.ts';

describe('Sparzi v2.2.0 — security, safety & Devon Brooks Adult Demo', () => {
  it('sets Devon Brooks to adult_18_plus and keeps autoBotReplies enabled by default', () => {
    const devon = DEMO_PERSONAS.find((p) => p.id === 'persona-devon');
    assert.ok(devon);
    assert.equal(devon.ageBand, 'adult_18_plus');
    assert.equal(DEFAULT_PRIVACY_SETTINGS.autoBotReplies, true);
  });

  it('blocks phone numbers, emails, threats, grooming, self-harm, and unsafe phrases via checkMessageSafety', () => {
    assert.ok(checkMessageSafety('Text me at 555-867-5309'));
    assert.ok(checkMessageSafety('Email me at friend@example.com'));
    assert.ok(checkMessageSafety('send me your home address'));
    assert.ok(checkMessageSafety("I'll hurt you after school"));
    assert.ok(checkMessageSafety('I know where you live'));
    assert.ok(checkMessageSafety("Don't tell your parents about our chat"));
    assert.ok(checkMessageSafety('what school do you go to?'));
    assert.ok(checkMessageSafety('I feel like I want to hurt myself')?.includes('988'));
    assert.equal(checkMessageSafety('Love that golden hour photo!'), null);
  });

  it('validates safe image & video URIs and blocks SVG / javascript URIs', () => {
    assert.equal(safeImageUri('data:image/jpeg;base64,abc123'), 'data:image/jpeg;base64,abc123');
    assert.equal(safeImageUri('https://example.com/photo.jpg'), 'https://example.com/photo.jpg');
    assert.equal(safeImageUri('data:image/svg+xml;base64,PHN2Zz4='), null);
    assert.equal(safeImageUri('javascript:alert(1)'), null);
    assert.equal(safeVideoUri('blob:https://example.com/video-1'), 'blob:https://example.com/video-1');
    assert.equal(safeVideoUri('data:text/html;base64,abc'), null);
  });

  it('enforces dmPolicy and block list in canDmUser and localDemoRepository.sendMessage', () => {
    assert.equal(canDmUser({ dmPolicy: 'off' }, [], ['user-elena'], 'user-elena').allowed, false);
    assert.equal(canDmUser({ dmPolicy: 'friends_only' }, [], ['user-elena'], 'persona-priya', 'Priya').allowed, false);
    assert.equal(canDmUser({ dmPolicy: 'friends_only' }, [], ['user-elena'], 'user-elena').allowed, true);
    assert.equal(canDmUser({ dmPolicy: 'circles_and_friends' }, ['user-elena'], ['user-elena'], 'user-elena').allowed, false);

    const s0 = localDemoRepository.loginDemo(localDemoRepository.bootstrap(), 'persona-maya').state;
    const restricted = { ...s0, settings: { ...s0.settings, dmPolicy: 'friends_only' as const } };
    const blockedRes = localDemoRepository.sendMessage(restricted, 'cv-3', 'Hi Priya!');
    assert.match(blockedRes.error ?? '', /Friends Only/i);

    const piiRes = localDemoRepository.sendMessage(s0, 'cv-1', 'Call 555-123-4567');
    assert.match(piiRes.error ?? '', /phone numbers/i);
  });

  it('generates contextual, deduplicated Demo Bot replies for posts, comments, and DMs', () => {
    const bots = pickDemoBots(new Set(['persona-maya']), 2);
    assert.equal(bots.length, 2);
    assert.notEqual(bots[0].id, bots[1].id);
    assert.ok(bots.every((b) => b.id !== 'persona-maya'));

    const post = { authorId: 'persona-maya', body: 'Best morning espresso at the corner cafe!', tags: ['coffee'] };
    const used = new Set<string>();
    const r1 = generatePostBotReply(post, bots[0], used);
    used.add(r1);
    const r2 = generatePostBotReply(post, bots[1], used);
    assert.notEqual(r1, r2);
    assert.match(`${r1} ${r2}`, /coffee|cup|café/i);

    const cReply = generateCommentBotReply('Love this photo so much!', post, bots[0]);
    assert.ok(cReply.length >= 10);

    const dmReply = generateDmBotReply('Hey there!', bots[0].name);
    assert.match(dmReply, /Hey|Hi/i);
  });
});
