import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_PERSONAS, DEFAULT_PRIVACY_SETTINGS, SEED_POSTS } from '../src/data/seed.ts';
import { calculateSparkScore, rankFeedPosts } from '../src/engine/sparkEngine.ts';

const eligible = {
  safetyApproved: true,
  privacyAllowed: true,
  ageAppropriate: true,
  blocked: false,
};

describe('Spark Engine v1.0 — Personalized Content Ranking', () => {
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

  it('enforces all four Spark Shield eligibility gates by returning null', () => {
    const signals = {
      interest: 100,
      connection: 100,
      quality: 100,
      engagement: 100,
      freshness: 100,
      discovery: 100,
    };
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
});
