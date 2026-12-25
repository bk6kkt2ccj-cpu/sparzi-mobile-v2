import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_PERSONAS } from '../src/data/seed.ts';
import { basePalette, highContrastPalette } from '../src/design/tokens.ts';
import { localDemoRepository } from '../src/services/api.ts';
import {
  computeInitials,
  contrastRatio,
  defaultSettingsForAgeBand,
  formatDuration,
  normalizeHandle,
  parseTags,
  sanitizeText,
  validatePoll,
  validatePostBody,
  validateRegistration,
} from '../src/utils/safety.ts';

describe('Sparzi Mobile 2.0 — safety, contrast & parsing utilities', () => {
  it('sanitizes control characters and angle brackets', () => {
    assert.equal(sanitizeText('<b>Hi\u0007 Spark!</b>'), 'bHi Spark!/b');
  });

  it('normalizes handles and parses unique tags capped at 4', () => {
    assert.equal(normalizeHandle('@@Sparzi_Dev!!'), 'sparzi_dev');
    assert.deepEqual(parseTags('#Space, space #Design #A11y #Music #Extra'), [
      'space',
      'design',
      'a11y',
      'music',
    ]);
  });

  it('computes initials and formats durations cleanly', () => {
    assert.equal(computeInitials('Maya Lin'), 'ML');
    assert.equal(computeInitials('Sparzi'), 'SP');
    assert.equal(formatDuration(58), '0:58');
    assert.equal(formatDuration(125), '2:05');
  });

  it('enforces WCAG AA contrast for primary text and accent buttons', () => {
    assert.ok(contrastRatio(basePalette.textPrimary, basePalette.baseBg) >= 7);
    assert.ok(contrastRatio(basePalette.textPrimary, basePalette.cardSurface) >= 7);
    assert.ok(contrastRatio(basePalette.textOnAccent, basePalette.emerald) >= 4.5);
    assert.ok(contrastRatio(highContrastPalette.textPrimary, highContrastPalette.cardSurface) >= 10);
  });

  it('blocks under-13 registration and enforces teen defaults', () => {
    const blocked = validateRegistration({
      displayName: 'Kid User',
      handle: 'kid.demo',
      ageBand: 'under_13',
      acceptedSafetyPledge: true,
    });
    assert.equal(blocked.valid, false);
    assert.match(blocked.error ?? '', /13 or older/i);

    const teen = defaultSettingsForAgeBand('teen_13_15');
    assert.equal(teen.youthSafetyMode, true);
    assert.equal(teen.dmPolicy, 'friends_only');
    assert.equal(teen.contentFilter, 'strict');
    assert.equal(teen.audioMutedByDefault, true);
  });

  it('validates post body and optional poll definitions', () => {
    assert.equal(validatePostBody(' ').valid, false);
    assert.equal(validatePoll('Best?', ['Only one']).valid, false);
    assert.equal(validatePoll('Next feature?', ['Polls', 'Circles']).valid, true);
  });
});

describe('Sparzi Mobile 2.0 — repository state flows', () => {
  it('registers, logs in personas, publishes a poll post, and votes cleanly', () => {
    const s0 = localDemoRepository.bootstrap();
    assert.equal(localDemoRepository.mode, 'demo_local');

    const reg = localDemoRepository.registerDemo(s0, {
      displayName: 'Jordan Spark',
      handle: 'jordan.demo',
      ageBand: 'teen_16_17',
      acceptedSafetyPledge: true,
    });
    assert.equal(reg.error, undefined);
    assert.equal(reg.state.settings.youthSafetyMode, true);

    const login = localDemoRepository.loginDemo(s0, DEMO_PERSONAS[0].id);
    assert.equal(login.error, undefined);

    const pub = localDemoRepository.publishPost(login.state, {
      body: 'Testing v2 polls!',
      audience: 'circles',
      circleId: 'circle-builders',
      tags: ['v2', 'polls'],
      mediaTone: 'aurora',
      pollQuestion: 'Favorite accent?',
      pollOptions: ['Emerald', 'Royal Blue'],
    });
    assert.equal(pub.error, undefined);
    const created = pub.state.posts[0];
    assert.equal(created.circleName, 'Indie Builders');
    assert.equal(created.poll?.options.length, 2);

    const opt0 = created.poll!.options[0].id;
    const opt1 = created.poll!.options[1].id;
    const voted0 = localDemoRepository.votePoll(pub.state, created.id, opt0);
    assert.equal(voted0.posts[0].poll?.options[0].votes, 1);

    const switched = localDemoRepository.votePoll(voted0, created.id, opt1);
    assert.equal(switched.posts[0].poll?.options[0].votes, 0);
    assert.equal(switched.posts[0].poll?.options[1].votes, 1);
  });

  it('supports likes, re-sparks, saves, pin, comments, and story seen tracking', () => {
    const login = localDemoRepository.loginDemo(localDemoRepository.bootstrap(), DEMO_PERSONAS[0].id);
    const pid = login.state.posts[1].id;

    const liked = localDemoRepository.togglePostLike(login.state, pid);
    assert.equal(liked.posts[1].likedByMe, true);

    const resparked = localDemoRepository.togglePostRespark(liked, pid);
    assert.equal(resparked.posts[1].resparkedByMe, true);

    const pinned = localDemoRepository.pinPost(resparked, pid);
    assert.equal(pinned.currentUser?.pinnedPostId, pid);

    const commented = localDemoRepository.addComment(pinned, pid, 'Great shot!');
    assert.equal(commented.error, undefined);
    assert.equal(commented.state.posts[1].comments.length, 1);

    const seen = localDemoRepository.markStorySeen(commented.state, 'st-1');
    assert.equal(seen.stories[0].seen, true);
  });

  it('handles circles, watch follow, DM reactions, simulated replies, reports & export', () => {
    const login = localDemoRepository.loginDemo(localDemoRepository.bootstrap(), DEMO_PERSONAS[2].id);

    const joined = localDemoRepository.toggleCircleJoin(login.state, 'circle-soundlab');
    const soundlab = joined.circles.find((c) => c.id === 'circle-soundlab');
    assert.equal(soundlab?.isJoined, true);

    const followed = localDemoRepository.toggleWatchFollow(joined, 'w-2');
    assert.equal(followed.watchItems[1].followingCreator, true);

    const sent = localDemoRepository.sendMessage(followed, 'cv-1', 'Looking forward to it!');
    assert.equal(sent.error, undefined);
    const replied = localDemoRepository.appendSimulatedReply(sent.state, 'cv-1');
    const latestMsg = replied.conversations[0].messages.at(-1)!;
    assert.equal(latestMsg.status, 'simulated_reply');

    const reacted = localDemoRepository.toggleMessageReaction(replied, 'cv-1', latestMsg.id, '💚');
    assert.equal(reacted.conversations[0].messages.at(-1)?.reactions[0].emoji, '💚');

    const updated = localDemoRepository.updateProfile(reacted, { bio: 'Updated demo bio.' });
    assert.equal(updated.currentUser?.bio, 'Updated demo bio.');

    const reported = localDemoRepository.submitReport(updated, 'post', 'post-202', 'Elena post', 'Spam');
    assert.equal(reported.reports.length, 1);
    assert.equal(reported.reports[0].simulated, true);

    const json = JSON.parse(localDemoRepository.exportDemoSummary(reported));
    assert.equal(json.mode, 'demo_local_only');
    assert.equal(json.reportsCount, 1);
  });
});
