import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_PERSONAS, DEFAULT_PRIVACY_SETTINGS, SEED_POSTS } from '../src/data/seed.ts';
import {
  calculateSparkScore,
  deriveSparkSignals,
  parseFreshnessScore,
  rankFeedPosts,
  SPARK_ENGINE_VERSION,
} from '../src/engine/sparkEngine.ts';

const eligible = {
  safetyApproved: true,
  privacyAllowed: true,
  ageAppropriate: true,
  blocked: false,
};

describe('Spark Engine v1.1 — Personalized Content Ranking', () => {
  it('computes the exact weighted Spark Score formula rounded to 2 decimals', () => {
    const score = calculateSparkScore(
      {
        interest: 100,
        connection: 80,
        quality: 60,
        engagement: 50,
        freshness: 90,
        discovery: 40,
      },
      eligible,
    );
    // 30 + 20 + 9 + 5 + 9 + 4 = 77
    assert.equal(score, 77);

    const fractional = calculateSparkScore(
      {
        interest: 83,
        connection: 71,
        quality: 67,
        engagement: 59,
        freshness: 43,
        discovery: 61,
      },
      eligible,
    );
    // 24.9 + 17.75 + 10.05 + 5.9 + 4.3 + 6.1 = 69
    assert.equal(fractional, 69);
  });

  it('clamps out-of-range and non-finite signals cleanly to 0..100', () => {
    const score = calculateSparkScore(
      {
        interest: 250,
        connection: -40,
        quality: Number.NaN,
        engagement: Number.POSITIVE_INFINITY,
        freshness: 100,
        discovery: 0,
      },
      eligible,
    );
    // 100*0.30 + 0 + 0 + 0 + 100*0.10 + 0 = 40
    assert.equal(score, 40);
  });

  it('enforces all four Spark Shield eligibility gates and fails closed on null', () => {
    const signals = {
      interest: 100,
      connection: 100,
      quality: 100,
      engagement: 100,
      freshness: 100,
      discovery: 100,
    };
    assert.equal(calculateSparkScore(signals, null), null);
    assert.equal(calculateSparkScore(signals, { ...eligible, safetyApproved: false }), null);
    assert.equal(calculateSparkScore(signals, { ...eligible, privacyAllowed: false }), null);
    assert.equal(calculateSparkScore(signals, { ...eligible, ageAppropriate: false }), null);
    assert.equal(calculateSparkScore(signals, { ...eligible, blocked: true }), null);
  });

  it('ranks feed posts descending and filters blocked authors via Spark Shield', () => {
    const ranked = rankFeedPosts(SEED_POSTS, {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set(['circle-builders', 'circle-cosmos']),
      blockedUserIds: new Set(['user-kai']),
      mutedUserIds: new Set(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    assert.equal(ranked.some((r) => r.post.authorId === 'user-kai'), false);
    assert.ok(ranked.length > 0);
    for (let i = 1; i < ranked.length; i += 1) {
      assert.ok(ranked[i - 1].score >= ranked[i].score);
    }
  });

  it('exposes version 1.1 and computes strictly monotonic freshness across m/h/d/w', () => {
    assert.equal(SPARK_ENGINE_VERSION, '1.1');
    const labels = ['Just now', '5m ago', '30m ago', '1h ago', '6h ago', 'Yesterday', '2d ago', '5d ago', '1w ago', '3w ago'];
    const scores = labels.map(parseFreshnessScore);
    for (let i = 1; i < scores.length; i += 1) {
      assert.ok(scores[i - 1] > scores[i], `${labels[i - 1]}=${scores[i - 1]} should exceed ${labels[i]}=${scores[i]}`);
    }
  });

  it('normalizes unnormalized or invalid custom weights safely', () => {
    const s = calculateSparkScore(
      { interest: 100, connection: 0, quality: 0, engagement: 50, freshness: 0, discovery: 0 },
      eligible,
      { interest: 3, engagement: 1, connection: 0, quality: 0, freshness: 0, discovery: 0 },
    );
    assert.equal(s, 87.5);
    const fb = calculateSparkScore(
      { interest: 80, connection: 80, quality: 80, engagement: 80, freshness: 80, discovery: 80 },
      eligible,
      { interest: -2, connection: Number.NaN },
    );
    assert.equal(fb, 80);
  });

  it('boosts connection signal for approved friends inside deriveSparkSignals', () => {
    const target = SEED_POSTS.find((p) => p.authorId !== DEMO_PERSONAS[0].id)!;
    const base = deriveSparkSignals(target, {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set(),
      blockedUserIds: new Set(),
      mutedUserIds: new Set(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    const asFriend = deriveSparkSignals(target, {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set(),
      blockedUserIds: new Set(),
      mutedUserIds: new Set(),
      friendUserIds: new Set([target.authorId]),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    assert.ok(asFriend.connection >= 92);
    assert.ok(asFriend.connection > base.connection);
  });
});
