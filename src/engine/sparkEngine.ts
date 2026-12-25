// Sparzi Technologies
// Spark Engine v1.0
// Personalized Content Ranking

import type { FeedPost, PrivacySettings, UserProfile } from '../types/domain.ts';

export interface SparkSignals {
  interest: number;
  connection: number;
  quality: number;
  engagement: number;
  freshness: number;
  discovery: number;
}

export interface Eligibility {
  safetyApproved: boolean;
  privacyAllowed: boolean;
  ageAppropriate: boolean;
  blocked: boolean;
}

function normalize(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function calculateSparkScore(
  signals: SparkSignals,
  eligibility: Eligibility
): number | null {

  // Spark Shield eligibility checks
  if (
    !eligibility.safetyApproved ||
    !eligibility.privacyAllowed ||
    !eligibility.ageAppropriate ||
    eligibility.blocked
  ) {
    return null;
  }

  // Spark Engine ranking formula
  const score =
    normalize(signals.interest) * 0.30 +
    normalize(signals.connection) * 0.25 +
    normalize(signals.quality) * 0.15 +
    normalize(signals.engagement) * 0.10 +
    normalize(signals.freshness) * 0.10 +
    normalize(signals.discovery) * 0.10;

  return Math.round(score * 100) / 100;
}

export interface RankedPost {
  post: FeedPost;
  score: number;
  signals: SparkSignals;
  eligibility: Eligibility;
}

function parseFreshnessScore(label: string): number {
  const lower = label.trim().toLowerCase();
  if (lower.includes('just now')) return 100;
  const minsMatch = lower.match(/(\d+)\s*m\b/);
  if (minsMatch) {
    const mins = Number(minsMatch[1]);
    return Math.max(20, 100 - mins * 1.1);
  }
  const hrsMatch = lower.match(/(\d+)\s*h\b/);
  if (hrsMatch) {
    const hrs = Number(hrsMatch[1]);
    return Math.max(15, 78 - hrs * 14);
  }
  if (lower.includes('yesterday')) return 24;
  return 40;
}

export interface RankContext {
  currentUser: UserProfile | null;
  joinedCircleIds: Set<string>;
  blockedUserIds: Set<string>;
  mutedUserIds: Set<string>;
  settings: PrivacySettings;
}

/**
 * Derives Spark Engine v1.0 signals from real demo user context and post metadata.
 */
export function deriveSparkSignals(post: FeedPost, ctx: RankContext): SparkSignals {
  const interests = (ctx.currentUser?.interests ?? []).map((i) => i.toLowerCase());
  const haystack = `${post.body} ${post.circleName ?? ''} ${post.tags.join(' ')}`.toLowerCase();
  const interestMatches = interests.filter((term) => haystack.includes(term)).length;
  const tagBonus = post.tags.some((t) => interests.some((i) => i.includes(t) || t.includes(i))) ? 20 : 0;
  const interest = Math.min(100, 38 + interestMatches * 22 + tagBonus);

  const inJoinedCircle = Boolean(post.circleId && ctx.joinedCircleIds.has(post.circleId));
  const isOwnPost = Boolean(ctx.currentUser && post.authorId === ctx.currentUser.id);
  const connection = isOwnPost
    ? 96
    : inJoinedCircle
      ? post.audience === 'friends'
        ? 92
        : 84
      : post.audience === 'friends'
        ? 78
        : 44;

  const quality = Math.min(
    100,
    50 +
      (post.mediaTone || post.media ? 16 : 0) +
      (post.poll ? 14 : 0) +
      (post.tags.length > 0 ? 10 : 0) +
      (post.body.length >= 60 ? 10 : 0),
  );

  const pollVotes = post.poll ? post.poll.options.reduce((sum, o) => sum + o.votes, 0) : 0;
  const engagementRaw = post.likesCount * 0.45 + post.resparkCount * 1.4 + post.comments.length * 10 + pollVotes * 0.25;
  const engagement = Math.min(100, Math.round(engagementRaw));

  const freshness = Math.round(parseFreshnessScore(post.createdAtLabel));

  // Reward safe, helpful discovery outside the user's immediate joined Circles
  const discovery = inJoinedCircle ? 42 : post.audience === 'public' ? 88 : 55;

  return {
    interest: normalize(Math.round(interest)),
    connection: normalize(Math.round(connection)),
    quality: normalize(Math.round(quality)),
    engagement: normalize(Math.round(engagement)),
    freshness: normalize(freshness),
    discovery: normalize(Math.round(discovery)),
  };
}

/**
 * Evaluates Spark Shield eligibility gates for a post in the live demo.
 */
export function deriveEligibility(post: FeedPost, ctx: RankContext): Eligibility {
  const blocked = ctx.blockedUserIds.has(post.authorId) || ctx.mutedUserIds.has(post.authorId);
  const inJoinedCircle = Boolean(post.circleId && ctx.joinedCircleIds.has(post.circleId));
  const isOwnPost = Boolean(ctx.currentUser && post.authorId === ctx.currentUser.id);
  const privacyAllowed =
    post.audience === 'public' || isOwnPost || inJoinedCircle || post.audience === 'friends';
  const safetyApproved = true;
  const ageAppropriate = !ctx.settings.youthSafetyMode || !post.tags.includes('mature');

  return {
    safetyApproved,
    privacyAllowed,
    ageAppropriate,
    blocked,
  };
}

/**
 * Ranks eligible posts descending by Spark Engine v1.0 score.
 * Posts failing any Spark Shield check return `null` from `calculateSparkScore` and are excluded.
 */
export function rankFeedPosts(posts: FeedPost[], ctx: RankContext): RankedPost[] {
  const ranked: RankedPost[] = [];
  for (const post of posts) {
    const signals = deriveSparkSignals(post, ctx);
    const eligibility = deriveEligibility(post, ctx);
    const score = calculateSparkScore(signals, eligibility);
    if (score !== null) {
      ranked.push({ post, score, signals, eligibility });
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}
