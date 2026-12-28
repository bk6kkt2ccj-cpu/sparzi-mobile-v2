// Sparzi Technologies
// Spark Engine v1.3
// Personalized Content Ranking

import type { FeedPost, PrivacySettings, UserProfile } from '../types/domain.ts';

export const SPARK_ENGINE_VERSION = '1.3';

export interface SparkSignals {
  interest: number;
  connection: number;
  quality: number;
  engagement: number;
  freshness: number;
  discovery: number;
}

export type SparkWeights = Record<keyof SparkSignals, number>;

export const DEFAULT_SPARK_WEIGHTS: SparkWeights = {
  interest: 0.30,
  connection: 0.25,
  quality: 0.15,
  engagement: 0.10,
  freshness: 0.10,
  discovery: 0.10,
};

export interface Eligibility {
  safetyApproved: boolean;
  privacyAllowed: boolean;
  ageAppropriate: boolean;
  blocked: boolean;
}

function normalize(value: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeSparkWeights(customWeights?: Partial<SparkWeights> | null): SparkWeights {
  if (!customWeights || typeof customWeights !== 'object') {
    return DEFAULT_SPARK_WEIGHTS;
  }
  const keys = Object.keys(DEFAULT_SPARK_WEIGHTS) as Array<keyof SparkSignals>;
  const vals = keys.map((k) => {
    const v = Number(customWeights[k]);
    return Number.isFinite(v) && v > 0 ? v : 0;
  });
  const sum = vals.reduce((a, b) => a + b, 0);
  if (sum <= 0) return DEFAULT_SPARK_WEIGHTS;
  const out = { ...DEFAULT_SPARK_WEIGHTS };
  keys.forEach((k, i) => {
    out[k] = vals[i] / sum;
  });
  return out;
}

export function calculateSparkScore(
  signals: SparkSignals,
  eligibility: Eligibility | null | undefined,
  customWeights?: Partial<SparkWeights> | null,
): number | null {
  // Spark Shield fail-closed eligibility checks
  if (
    !signals ||
    typeof signals !== 'object' ||
    !eligibility ||
    !eligibility.safetyApproved ||
    !eligibility.privacyAllowed ||
    !eligibility.ageAppropriate ||
    eligibility.blocked
  ) {
    return null;
  }

  const w = normalizeSparkWeights(customWeights);

  // Spark Engine v1.3 ranking formula (normalized weights, clamped 0..100)
  const score =
    normalize(signals.interest) * w.interest +
    normalize(signals.connection) * w.connection +
    normalize(signals.quality) * w.quality +
    normalize(signals.engagement) * w.engagement +
    normalize(signals.freshness) * w.freshness +
    normalize(signals.discovery) * w.discovery;

  if (!Number.isFinite(score)) return 0;
  return Math.round(Math.max(0, Math.min(100, score)) * 100) / 100;
}

export interface RankedPost {
  post: FeedPost;
  score: number;
  signals: SparkSignals;
  eligibility: Eligibility;
}

export function parseFreshnessScore(label: string): number {
  const lower = String(label || '').trim().toLowerCase();
  if (!lower || lower.includes('just now') || lower === 'now') return 100;
  if (/(^|\s)-\d+/.test(lower)) return 18;
  const minsMatch = lower.match(/(?:^|\s)(\d+)\s*(?:m|min|mins|minute|minutes)\b/);
  if (minsMatch) {
    const mins = Number(minsMatch[1]);
    return Math.max(58, Math.round(100 - mins * 0.7));
  }
  const hrsMatch = lower.match(/(?:^|\s)(\d+)\s*(?:h|hr|hrs|hour|hours)\b/);
  if (hrsMatch) {
    const hrs = Number(hrsMatch[1]);
    return Math.max(24, Math.round(58 - hrs * 1.4));
  }
  if (lower.includes('recent')) return 28;
  if (lower.includes('yesterday')) return 20;
  const daysMatch = lower.match(/(?:^|\s)(\d+)\s*(?:d|day|days)\b/);
  if (daysMatch) {
    const days = Number(daysMatch[1]);
    return Math.max(8, Math.round(20 - Math.max(0, days - 1) * 2.5));
  }
  const wksMatch = lower.match(/(?:^|\s)(\d+)\s*(?:w|wk|wks|week|weeks)\b/);
  if (wksMatch) {
    const wks = Number(wksMatch[1]);
    return Math.max(3, Math.round(10 - wks * 2));
  }
  const mosMatch = lower.match(/(?:^|\s)(\d+)\s*(?:mo|mos|month|months)\b/);
  if (mosMatch) {
    const mos = Number(mosMatch[1]);
    return Math.max(1, 4 - mos);
  }
  if (/(?:^|\s)\d+\s*(?:y|yr|yrs|year|years)\b/.test(lower)) return 1;
  return 18;
}

export interface RankContext {
  currentUser: UserProfile | null;
  joinedCircleIds: Set<string>;
  blockedUserIds: Set<string>;
  mutedUserIds: Set<string>;
  friendUserIds?: Set<string>;
  customWeights?: Partial<SparkWeights> | null;
  settings: PrivacySettings;
}

const YOUTH_BLOCKED_TAGS = new Set(['mature', 'nsfw', 'adult', '18+', 'explicit']);

function normalizeTag(raw: unknown): string {
  return String(raw ?? '').trim().toLowerCase().replace(/^#+/, '');
}

function matchesInterestTerm(haystack: string, term: string): boolean {
  if (!term || !haystack) return false;
  if (term.length <= 3) {
    return new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i').test(haystack);
  }
  return new RegExp(`\\b${escapeRegExp(term)}`, 'i').test(haystack);
}

function tagsMatchInterest(tag: string, interest: string): boolean {
  if (!tag || !interest) return false;
  if (tag === interest) return true;
  if (tag.length >= 4 && interest.length >= 4) {
    return tag.startsWith(interest) || interest.startsWith(tag);
  }
  return false;
}

/**
 * Derives Spark Engine v1.3 signals from real demo user context and post metadata.
 */
export function deriveSparkSignals(post: FeedPost, ctx: RankContext): SparkSignals {
  const interests = (ctx.currentUser?.interests ?? []).map(normalizeTag).filter(Boolean);
  const rawTags = Array.isArray(post.tags) ? post.tags : [];
  const tags = rawTags.map(normalizeTag).filter(Boolean);
  const body = String(post.body || '');
  const haystack = `${body} ${post.circleName ?? ''} ${tags.join(' ')}`.toLowerCase();
  const interestMatches = interests.filter((term) => matchesInterestTerm(haystack, term)).length;
  const tagBonus = tags.some((t) => interests.some((i) => tagsMatchInterest(t, i))) ? 20 : 0;
  const interest = Math.min(100, 38 + interestMatches * 22 + tagBonus);

  const inJoinedCircle = Boolean(post.circleId && ctx.joinedCircleIds.has(post.circleId));
  const isFriend = Boolean(ctx.friendUserIds && ctx.friendUserIds.has(post.authorId));
  const isOwnPost = Boolean(ctx.currentUser && post.authorId === ctx.currentUser.id);
  const connection = isOwnPost
    ? 96
    : isFriend && inJoinedCircle
      ? 95
      : isFriend
        ? 92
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
      (tags.length > 0 ? 10 : 0) +
      (body.length >= 60 ? 10 : 0),
  );

  const pollVotes = post.poll ? post.poll.options.reduce((sum, o) => sum + o.votes, 0) : 0;
  const engagementRaw =
    (post.likesCount || 0) * 0.45 +
    (post.resparkCount || 0) * 1.4 +
    (post.comments?.length || 0) * 10 +
    pollVotes * 0.25;
  const engagement = Math.min(100, Math.round(engagementRaw));

  const freshness = Math.round(parseFreshnessScore(post.createdAtLabel));

  // Reward safe, helpful discovery outside the user's immediate joined Circles & friends
  const discovery = inJoinedCircle || isFriend ? 42 : post.audience === 'public' ? 88 : 55;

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
 * Evaluates Spark Shield eligibility gates for a post.
 */
export function deriveEligibility(post: FeedPost, ctx: RankContext): Eligibility {
  const blocked = ctx.blockedUserIds.has(post.authorId) || ctx.mutedUserIds.has(post.authorId);
  const inJoinedCircle = Boolean(post.circleId && ctx.joinedCircleIds.has(post.circleId));
  const isFriend = Boolean(ctx.friendUserIds && ctx.friendUserIds.has(post.authorId));
  const isOwnPost = Boolean(ctx.currentUser && post.authorId === ctx.currentUser.id);
  const privacyAllowed =
    post.audience === 'public' ||
    isOwnPost ||
    inJoinedCircle ||
    (post.audience === 'friends' && (isFriend || isOwnPost));
  const safetyApproved = true;
  const normTags = (Array.isArray(post.tags) ? post.tags : []).map(normalizeTag).filter(Boolean);
  const ageAppropriate = !ctx.settings.youthSafetyMode || !normTags.some((t) => YOUTH_BLOCKED_TAGS.has(t));

  return {
    safetyApproved,
    privacyAllowed,
    ageAppropriate,
    blocked,
  };
}

/**
 * Ranks eligible posts descending by Spark Engine v1.3 score.
 * Posts failing any Spark Shield check return `null` from `calculateSparkScore` and are excluded.
 */
export function rankFeedPosts(posts: FeedPost[], ctx: RankContext): RankedPost[] {
  const ranked: RankedPost[] = [];
  for (const post of posts) {
    const signals = deriveSparkSignals(post, ctx);
    const eligibility = deriveEligibility(post, ctx);
    const score = calculateSparkScore(signals, eligibility, ctx.customWeights);
    if (score !== null) {
      ranked.push({ post, score, signals, eligibility });
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}
