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

  it('exposes version 1.7 and computes strictly monotonic freshness across m/h/d/w/mo/y and full words', () => {
    assert.equal(SPARK_ENGINE_VERSION, '1.7');
    const labels = ['Just now', '5m ago', '30m ago', '1h ago', '6h ago', 'Recent', 'Yesterday', '2d ago', '5d ago', '1w ago', '3w ago', '2mo ago', '1y ago'];
    const scores = labels.map(parseFreshnessScore);
    for (let i = 1; i < scores.length; i += 1) {
      assert.ok(scores[i - 1] > scores[i], `${labels[i - 1]}=${scores[i - 1]} should exceed ${labels[i]}=${scores[i]}`);
    }
    assert.ok(parseFreshnessScore('unknown label') < parseFreshnessScore('Yesterday'));
    assert.equal(parseFreshnessScore('2 years ago'), 1);
    assert.equal(parseFreshnessScore('3 months ago'), 1);
    assert.equal(parseFreshnessScore('-5h ago'), 18);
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

  it('fails closed on null signals, blocks case-insensitive mature tags, and ignores empty tags', () => {
    assert.equal(calculateSparkScore(null as unknown as Parameters<typeof calculateSparkScore>[0], eligible), null);
    const sample = { ...SEED_POSTS[0], body: 'Plain note', circleName: '', tags: ['', '   '] };
    const noMatch = deriveSparkSignals(sample, {
      currentUser: { ...DEMO_PERSONAS[0], interests: ['Photography'] },
      joinedCircleIds: new Set(),
      blockedUserIds: new Set(),
      mutedUserIds: new Set(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    assert.equal(noMatch.interest, 38);

    const upperTagged = { ...sample, tags: ['#PHOTOGRAPHY'] };
    const matched = deriveSparkSignals(upperTagged, {
      currentUser: { ...DEMO_PERSONAS[0], interests: ['Photography'] },
      joinedCircleIds: new Set(),
      blockedUserIds: new Set(),
      mutedUserIds: new Set(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    assert.ok(matched.interest >= 80);

    const youthCtx = {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set<string>(),
      blockedUserIds: new Set<string>(),
      mutedUserIds: new Set<string>(),
      settings: { ...DEFAULT_PRIVACY_SETTINGS, youthSafetyMode: true },
    };
    for (const badTag of ['Mature', '#NSFW', '18+', 'EXPLICIT']) {
      const res = rankFeedPosts([{ ...sample, tags: [badTag] }], youthCtx);
      assert.equal(res.length, 0, `Expected ${badTag} to be filtered in youthSafetyMode`);
    }
  });

  it('uses word-boundary interest matching and enforces friends-only privacy gating', () => {
    const basePost = {
      ...SEED_POSTS[0],
      authorId: 'user-stranger',
      circleId: undefined,
      circleName: '',
      body: 'Start a smart party on earth while raining daily',
      tags: ['party', 'daily'],
      audience: 'public' as const,
    };
    const noFalsePos = deriveSparkSignals(basePost, {
      currentUser: { ...DEMO_PERSONAS[0], interests: ['art', 'ai'] },
      joinedCircleIds: new Set(),
      blockedUserIds: new Set(),
      mutedUserIds: new Set(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    assert.equal(noFalsePos.interest, 38);

    const trueMatch = deriveSparkSignals(
      { ...basePost, body: 'Exploring digital art today', tags: ['art'] },
      {
        currentUser: { ...DEMO_PERSONAS[0], interests: ['art'] },
        joinedCircleIds: new Set(),
        blockedUserIds: new Set(),
        mutedUserIds: new Set(),
        settings: DEFAULT_PRIVACY_SETTINGS,
      },
    );
    assert.ok(trueMatch.interest >= 80);

    const privatePost = { ...basePost, audience: 'friends' as const };
    const blockedNonFriend = rankFeedPosts([privatePost], {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set(),
      blockedUserIds: new Set(),
      mutedUserIds: new Set(),
      friendUserIds: new Set(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    assert.equal(blockedNonFriend.length, 0);

    const allowedFriend = rankFeedPosts([privatePost], {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set(),
      blockedUserIds: new Set(),
      mutedUserIds: new Set(),
      friendUserIds: new Set(['user-stranger']),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    assert.equal(allowedFriend.length, 1);
  });

  it('supports v1.4 seconds/today/overflow-safe freshness and case-insensitive audience', () => {
    assert.ok(parseFreshnessScore('15s ago') >= 95);
    assert.equal(parseFreshnessScore('today'), 62);
    assert.ok(parseFreshnessScore('today') > parseFreshnessScore('yesterday'));
    assert.ok(Number.isFinite(parseFreshnessScore('999999999999d ago')));
    assert.equal(parseFreshnessScore('999999999999d ago'), 8);

    const upperPublic = {
      ...SEED_POSTS[0],
      authorId: 'user-stranger',
      circleId: undefined,
      audience: 'PUBLIC' as unknown as 'public',
    };
    const res = rankFeedPosts([upperPublic], {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set(),
      blockedUserIds: new Set(),
      mutedUserIds: new Set(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    });
    assert.equal(res.length, 1);
  });

  it('safely skips null posts, clamps NaN counts, and boosts posts with comment likes (v1.5)', () => {
    const basePost = {
      ...SEED_POSTS[0],
      likesCount: Number.NaN,
      resparkCount: -5,
      comments: [{ id: 'c1', authorId: 'user-tariq', authorName: 'Tariq', authorHandle: 'tariq.demo', body: 'Nice!', createdAtLabel: '1m ago', likes: 0 }],
    };
    const likedPost = {
      ...basePost,
      comments: [{ id: 'c1', authorId: 'user-tariq', authorName: 'Tariq', authorHandle: 'tariq.demo', body: 'Nice!', createdAtLabel: '1m ago', likes: 8 }],
    };
    const ctx = {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set(['c-build']),
      blockedUserIds: new Set<string>(),
      mutedUserIds: new Set<string>(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    };
    const sigBase = deriveSparkSignals(basePost, ctx);
    const sigLiked = deriveSparkSignals(likedPost, ctx);
    assert.ok(Number.isFinite(sigBase.engagement) && sigBase.engagement >= 0);
    assert.ok(sigLiked.engagement > sigBase.engagement);
    const ranked = rankFeedPosts([null as unknown as typeof basePost, basePost, likedPost], ctx);
    assert.equal(ranked.length, 2);
  });

  it('applies bounded Bot Social ML affinity boost and resists malformed context/labels (v1.6)', () => {
    const post = { ...SEED_POSTS[0], authorId: 'user-elena', audience: 'public' as const, circleId: 'c-other' };
    const baseCtx = {
      currentUser: { ...DEMO_PERSONAS[0], interests: null as unknown as string[] },
      joinedCircleIds: null as unknown as Set<string>,
      blockedUserIds: new Set<string>(),
      mutedUserIds: new Set<string>(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    };
    const sigNoAff = deriveSparkSignals(post, baseCtx);
    const sigHighAff = deriveSparkSignals(post, { ...baseCtx, botAffinityMap: { 'user-elena': 95 } });
    assert.ok(sigHighAff.connection > sigNoAff.connection);
    assert.ok(sigHighAff.connection <= sigNoAff.connection + 12);
    assert.ok(sigHighAff.connection <= 100);
    assert.equal(parseFreshnessScore('x'.repeat(500)), 18);
  });

  it('rewards multi-comment conversation depth and dampens repeated authors (v1.7)', () => {
    const pSingle = {
      ...SEED_POSTS[0],
      id: 'p-single',
      authorId: 'user-elena',
      audience: 'public' as const,
      circleId: 'c-other',
      likesCount: 10,
      resparkCount: 0,
      createdAtLabel: '2m ago',
      comments: [{ id: 'c1', authorId: 'user-tariq', authorName: 'Tariq', authorHandle: 'tariq.demo', body: 'Nice!', createdAtLabel: '1m ago', likes: 0 }],
    };
    const pThread = {
      ...pSingle,
      id: 'p-thread',
      comments: [
        { id: 'c1', authorId: 'user-tariq', authorName: 'Tariq', authorHandle: 'tariq.demo', body: 'Nice!', createdAtLabel: '1m ago', likes: 2 },
        { id: 'c2', authorId: 'user-hana', authorName: 'Hana', authorHandle: 'hana.demo', body: 'Totally agree!', createdAtLabel: 'Just now', likes: 1 },
      ],
    };
    const pRepeatAuthor = { ...pThread, id: 'p-repeat', authorId: 'user-elena' };
    const pDiverseAuthor = { ...pThread, id: 'p-diverse', authorId: 'user-kai' };
    const ctx = {
      currentUser: DEMO_PERSONAS[0],
      joinedCircleIds: new Set(['c-build']),
      blockedUserIds: new Set<string>(),
      mutedUserIds: new Set<string>(),
      settings: DEFAULT_PRIVACY_SETTINGS,
    };
    assert.ok(deriveSparkSignals(pThread, ctx).engagement > deriveSparkSignals(pSingle, ctx).engagement + 10);
    const ranked = rankFeedPosts([pThread, pRepeatAuthor, pDiverseAuthor], ctx);
    assert.equal(ranked.length, 3);
    // Repeated author gets dampened below the diverse author's fresh top score
    assert.notEqual(ranked[0].post.authorId, ranked[1].post.authorId);
    const repeatEntry = ranked.find((r) => r.post.id === 'p-repeat');
    const diverseEntry = ranked.find((r) => r.post.id === 'p-diverse');
    assert.ok(repeatEntry && diverseEntry && repeatEntry.score < diverseEntry.score);
  });
});
