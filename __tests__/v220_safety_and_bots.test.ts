import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_PERSONAS, DEFAULT_PRIVACY_SETTINGS } from '../src/data/seed.ts';
import { localDemoRepository } from '../src/services/api.ts';
import {
  createEmptyBotSocialMlState,
  formatDropCountdown,
  generateCommentBotReply,
  generateDmBotReply,
  generateHonestBotToBotReply,
  generatePostBotReply,
  getBotAffinityStage,
  getMsUntilNextTenMinuteDrop,
  getMsUntilNextThirtyMinuteCircle,
  getTenMinuteDropBucket,
  getThirtyMinuteCircleBucket,
  pickDemoBots,
  recordBotSocialEvent,
  shouldRunTenMinuteDrop,
  shouldRunThirtyMinuteCircle,
  TEN_MINUTE_DROP_MS,
  THIRTY_MINUTE_CIRCLE_MS,
} from '../src/utils/demoBots.ts';
import {
  classifyVideoDuration,
  REEL_MAX_DURATION_SEC,
  STANDARD_VIDEO_MAX_DURATION_SEC,
} from '../src/utils/mediaPicker.ts';
import {
  getReelPianoSong,
  midiToFreq,
  REEL_PIANO_SONGS,
} from '../src/utils/reelPiano.ts';
import {
  canDmUser,
  checkMessageSafety,
  evaluateAgeGateFailSafe,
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

    const dmReply = generateDmBotReply('Hey there!', bots[0].name, { preferredName: 'Jordan', affinityScore: 80 });
    assert.match(dmReply, /Hey|Hi/i);
    assert.match(dmReply, /Jordan/);

    const choiceReply = generateDmBotReply('Should I get matcha or iced coffee?', bots[0].name);
    assert.match(choiceReply, /matcha|iced coffee/i);

    const contReply = generateDmBotReply('yeah', bots[0].name, { lastBotMessage: 'Do you like quiet mornings?' });
    assert.ok(contReply.length >= 16);

    const emojiReply = generateDmBotReply('😂🤣', bots[0].name);
    assert.match(emojiReply, /laugh|cracked|backstory/i);
  });

  it('enforces fail-safe 13+ age gate, tamper detection, cooldown lock, and age-13 parent monitoring', () => {
    const nowMs = new Date(2026, 11, 28, 12, 0, 0).getTime();

    // 1. Direct under-13 signup triggers 24h device lock
    const u13 = evaluateAgeGateFailSafe({ birthYear: 2015, birthMonth: 5, birthDay: 10, nowMs });
    assert.equal(u13.allowed, false);
    assert.equal(u13.lockDevice, true);
    assert.equal(u13.lockReason, 'under_13');

    // 2. Changing birthday from <13 upward to 18+ after an under-13 attempt triggers tamper lock
    const tamper = evaluateAgeGateFailSafe({
      birthYear: 1998,
      birthMonth: 4,
      birthDay: 12,
      nowMs,
      sawUnder13Attempt: true,
    });
    assert.equal(tamper.allowed, false);
    assert.equal(tamper.lockDevice, true);
    assert.equal(tamper.lockReason, 'tamper');

    // 3. Active device cooldown lock blocks signup even with an adult birthday
    const locked = evaluateAgeGateFailSafe({
      birthYear: 1998,
      birthMonth: 4,
      birthDay: 12,
      nowMs,
      lockUntilMs: nowMs + 60_000,
    });
    assert.equal(locked.allowed, false);
    assert.equal(locked.lockDevice, false);
    assert.match(locked.reason ?? '', /paused/i);

    // 4. Age 13 requires Parent/Guardian info + valid 4-digit PIN
    const age13NoParent = evaluateAgeGateFailSafe({
      birthYear: 2013,
      birthMonth: 6,
      birthDay: 1,
      nowMs,
      parentGuardianProvided: false,
      parentPinValid: false,
    });
    assert.equal(age13NoParent.allowed, false);
    assert.equal(age13NoParent.requireParentMonitoring, true);

    const age13WithParent = evaluateAgeGateFailSafe({
      birthYear: 2013,
      birthMonth: 6,
      birthDay: 1,
      nowMs,
      parentGuardianProvided: true,
      parentPinValid: true,
    });
    assert.equal(age13WithParent.allowed, true);
    assert.equal(age13WithParent.ageBand, 'teen_13_15');
    assert.equal(age13WithParent.requireParentMonitoring, true);

    // 5. Valid 18+ signup without lock or prior <13 attempt succeeds
    const adultOk = evaluateAgeGateFailSafe({ birthYear: 1995, birthMonth: 1, birthDay: 15, nowMs });
    assert.equal(adultOk.allowed, true);
    assert.equal(adultOk.ageBand, 'adult_18_plus');
    assert.equal(adultOk.requireParentMonitoring, false);
  });

  it('schedules fresh bot drops every 10 minutes and new Circle groups every 30 minutes', () => {
    const baseMs = 1_800_000_000_000; // exact multiple of 30m and 10m
    assert.equal(TEN_MINUTE_DROP_MS, 600_000);
    assert.equal(THIRTY_MINUTE_CIRCLE_MS, 1_800_000);

    const b10 = getTenMinuteDropBucket(baseMs + 90_000);
    assert.equal(shouldRunTenMinuteDrop(null, baseMs + 90_000), true);
    assert.equal(shouldRunTenMinuteDrop(b10, baseMs + 90_000), false);
    assert.equal(shouldRunTenMinuteDrop(b10, baseMs + TEN_MINUTE_DROP_MS + 1000), true);
    assert.equal(formatDropCountdown(getMsUntilNextTenMinuteDrop(baseMs + 90_000)), '08:30');

    const b30 = getThirtyMinuteCircleBucket(baseMs + 300_000);
    assert.equal(shouldRunThirtyMinuteCircle(undefined, baseMs + 300_000), true);
    assert.equal(shouldRunThirtyMinuteCircle(b30, baseMs + 300_000), false);
    assert.equal(shouldRunThirtyMinuteCircle(b30, baseMs + THIRTY_MINUTE_CIRCLE_MS + 1000), true);
    assert.equal(formatDropCountdown(getMsUntilNextThirtyMinuteCircle(baseMs + 300_000)), '25:00');
  });

  it('grows mutual You<->Bot and Bot<->Bot affinity and scales honesty with repeated posts', () => {
    let ml = createEmptyBotSocialMlState();
    assert.equal(getBotAffinityStage(0), 'New');

    // User posts about photos; Maya and Leo post about photos too
    ml = recordBotSocialEvent(ml, { kind: 'user_post', tags: ['#photos', 'coffee'], strength: 8 });
    ml = recordBotSocialEvent(ml, { kind: 'bot_post', actorBotId: 'bot-maya', tags: ['photos', 'travel'], strength: 8 });
    ml = recordBotSocialEvent(ml, { kind: 'bot_post', actorBotId: 'bot-leo', tags: ['photos', 'design'], strength: 8 });

    assert.ok((ml.userAffinity['bot-maya'] || 0) > 0);
    assert.ok((ml.pairAffinity['bot-leo|bot-maya'] || 0) > 0);

    // Repeated genuine bot-to-bot exchanges deepen bond into Warm/Connected/Close Circle
    for (let i = 0; i < 10; i++) {
      ml = recordBotSocialEvent(ml, { kind: 'bot_to_bot', actorBotId: 'bot-maya', peerBotId: 'bot-leo', strength: 12 });
    }
    const pairScore = ml.pairAffinity['bot-leo|bot-maya'] || 0;
    assert.ok(pairScore >= 70, `Expected Connected+ pair affinity, got ${pairScore}`);
    assert.equal(ml.honestExchanges, 10);

    const deepReply = generateHonestBotToBotReply('Maya Chen', 'Leo Park', 'photos', pairScore, 'Thoughts on golden hour?');
    assert.match(deepReply, /Maya/);
    assert.match(deepReply, /#photos/i);
    assert.ok(deepReply.length > 35);

    // Prototype pollution guard
    const safeMl = recordBotSocialEvent(ml, { kind: 'user_engage_bot', actorBotId: '__proto__', tags: ['constructor'] });
    assert.equal(Object.prototype.hasOwnProperty.call(safeMl.userTopics, 'constructor'), false);
  });

  it('classifies Reels at <= 30s and keeps other videos up to 3 minutes (180s)', () => {
    assert.equal(REEL_MAX_DURATION_SEC, 30);
    assert.equal(STANDARD_VIDEO_MAX_DURATION_SEC, 180);
    assert.deepEqual(classifyVideoDuration(15), { kind: 'reel', isReel: true, maxAllowedSec: 30 });
    assert.deepEqual(classifyVideoDuration(30), { kind: 'reel', isReel: true, maxAllowedSec: 30 });
    assert.deepEqual(classifyVideoDuration(31), { kind: 'video', isReel: false, maxAllowedSec: 180 });
    assert.deepEqual(classifyVideoDuration(180), { kind: 'video', isReel: false, maxAllowedSec: 180 });
    assert.deepEqual(classifyVideoDuration(181), { kind: 'too_long', isReel: false, maxAllowedSec: 180 });
  });

  it('assigns a different peaceful calming piano song to each Reel slide', () => {
    assert.equal(REEL_PIANO_SONGS.length, 10);
    const titles = new Set(REEL_PIANO_SONGS.map((s) => s.title));
    assert.equal(titles.size, REEL_PIANO_SONGS.length);
    assert.equal(midiToFreq(69), 440);
    for (let i = 0; i < 20; i++) {
      const a = getReelPianoSong(i, 3);
      const b = getReelPianoSong(i + 1, 3);
      assert.notEqual(a.id, b.id);
      assert.ok(a.bpm >= 50 && a.bpm <= 80);
      a.chords.flat().forEach((n) => assert.ok(n >= 36 && n <= 84));
      a.melody.flat().forEach((n) => assert.ok(n >= 60 && n <= 88));
    }
  });
});
