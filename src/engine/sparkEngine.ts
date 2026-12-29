// Sparzi Technologies
// Spark Engine v1.7
// Personalized Content Ranking

import type { FeedPost, PrivacySettings, UserProfile } from '../types/domain.ts';

export const SPARK_ENGINE_VERSION = '1.7';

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
  const lower = String(label ?? '').slice(0, 120).trim().toLowerCase();
  if (!lower || lower.includes('just now') || lower === 'now') return 100;
  if (/(^|\s)-\d+/.test(lower)) return 18;
  const secsMatch = lower.match(/(?:^|\s)(\d+)\s*(?:s|sec|secs|second|seconds)\b/);
  if (secsMatch) {
    const secs = Number(secsMatch[1]);
    return Number.isFinite(secs) ? Math.max(95, Math.round(100 - Math.min(60, secs) * 0.08)) : 18;
  }
  const minsMatch = lower.match(/(?:^|\s)(\d+)\s*(?:m|min|mins|minute|minutes)\b/);
  if (minsMatch) {
    const mins = Number(minsMatch[1]);
    return Number.isFinite(mins) ? Math.max(58, Math.round(100 - Math.min(mins, 1000) * 0.7)) : 18;
  }
  const hrsMatch = lower.match(/(?:^|\s)(\d+)\s*(?:h|hr|hrs|hour|hours)\b/);
  if (hrsMatch) {
    const hrs = Number(hrsMatch[1]);
    return Number.isFinite(hrs) ? Math.max(24, Math.round(58 - Math.min(hrs, 1000) * 1.4)) : 18;
  }
  if (lower === 'today' || lower.includes('earlier today')) return 62;
  if (lower.includes('recent')) return 28;
  if (lower.includes('yesterday')) return 20;
  const daysMatch = lower.match(/(?:^|\s)(\d+)\s*(?:d|day|days)\b/);
  if (daysMatch) {
    const days = Number(daysMatch[1]);
    return Number.isFinite(days) ? Math.max(8, Math.round(20 - Math.max(0, Math.min(days, 1000) - 1) * 2.5)) : 8;
  }
  const wksMatch = lower.match(/(?:^|\s)(\d+)\s*(?:w|wk|wks|week|weeks)\b/);
  if (wksMatch) {
    const wks = Number(wksMatch[1]);
    return Number.isFinite(wks) ? Math.max(3, Math.round(10 - Math.min(wks, 1000) * 2)) : 3;
  }
  const mosMatch = lower.match(/(?:^|\s)(\d+)\s*(?:mo|mos|month|months)\b/);
  if (mosMatch) {
    const mos = Number(mosMatch[1]);
    return Number.isFinite(mos) ? Math.max(1, 4 - Math.min(mos, 1000)) : 1;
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
  /** Optional Bot Social ML mutual affinity map (0..100 per authorId). */
  botAffinityMap?: Record<string, number> | null;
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
 * Derives Spark Engine v1.6 signals from user context, post metadata, and optional Bot Social ML affinity.
 */
export function deriveSparkSignals(post: FeedPost, ctx: RankContext): SparkSignals {
  const safeInterests = Array.isArray(ctx?.currentUser?.interests) ? ctx.currentUser.interests : [];
  const interests = safeInterests.map(normalizeTag).filter(Boolean);
  const rawTags = Array.isArray(post.tags) ? post.tags : [];
  const tags = rawTags.map(normalizeTag).filter(Boolean);
  const body = String(post.body || '');
  const haystack = `${body} ${post.circleName ?? ''} ${tags.join(' ')}`.toLowerCase();
  const interestMatches = interests.filter((term) => matchesInterestTerm(haystack, term)).length;
  const tagBonus = tags.some((t) => interests.some((i) => tagsMatchInterest(t, i))) ? 20 : 0;
  const rawAff = ctx?.botAffinityMap && typeof ctx.botAffinityMap === 'object' && Object.prototype.hasOwnProperty.call(ctx.botAffinityMap, post.authorId)
    ? Number(ctx.botAffinityMap[post.authorId])
    : 0;
  const affinityBonus = Number.isFinite(rawAff) && rawAff > 0 ? Math.min(12, Math.round(rawAff * 0.12)) : 0;
  const interest = Math.min(100, 38 + interestMatches * 22 + tagBonus);

  const inJoinedCircle = Boolean(post.circleId && ctx?.joinedCircleIds && typeof ctx.joinedCircleIds.has === 'function' && ctx.joinedCircleIds.has(post.circleId));
  const isFriend = Boolean(ctx?.friendUserIds && typeof ctx.friendUserIds.has === 'function' && ctx.friendUserIds.has(post.authorId));
  const isOwnPost = Boolean(ctx?.currentUser && post.authorId === ctx.currentUser.id);
  const baseConnection = isOwnPost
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
  const connection = Math.min(100, baseConnection + (isOwnPost ? 0 : affinityBonus));

  const quality = Math.min(
    100,
    50 +
      (post.mediaTone || post.media ? 16 : 0) +
      (post.poll ? 14 : 0) +
      (tags.length > 0 ? 10 : 0) +
      (body.length >= 60 ? 10 : 0),
  );

  const pollVotes =
    post.poll && Array.isArray(post.poll.options)
      ? post.poll.options.reduce((sum, o) => sum + Math.max(0, Number.isFinite(Number(o?.votes)) ? Number(o.votes) : 0), 0)
      : 0;
  const cmts = Array.isArray(post.comments) ? post.comments : [];
  const commentLikes = cmts.reduce((sum, c) => sum + Math.max(0, Number.isFinite(Number((c as { likes?: number })?.likes)) ? Number((c as { likes?: number }).likes) : 0), 0);
  const safeLikes = Math.max(0, Number.isFinite(Number(post.likesCount)) ? Number(post.likesCount) : 0);
  const safeResparts = Math.max(0, Number.isFinite(Number(post.resparkCount)) ? Number(post.resparkCount) : 0);
  // Spark Engine v1.7: reward genuine multi-comment conversations (capped +8)
  const uniqueCommenters = new Set(cmts.map((c) => String(c?.authorId || c?.authorName || '')).filter(Boolean)).size;
  const depthBonus = cmts.length >= 2 ? Math.min(8, uniqueCommenters * 2 + (commentLikes > 0 ? 2 : 0)) : 0;
  const engagementRaw =
    safeLikes * 0.45 +
    safeResparts * 1.4 +
    cmts.length * 10 +
    commentLikes * 1.5 +
    pollVotes * 0.25 +
    depthBonus;
  const engagement = Math.min(100, Math.round(engagementRaw));

  const freshness = Math.round(parseFreshnessScore(post.createdAtLabel));

  // Reward safe, helpful discovery outside the user's immediate joined Circles & friends
  const discovery = inJoinedCircle || isFriend ? 42 : String(post.audience || '').trim().toLowerCase() === 'public' ? 88 : 55;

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
  const blocked =
    Boolean(ctx.blockedUserIds && ctx.blockedUserIds.has(post.authorId)) ||
    Boolean(ctx.mutedUserIds && ctx.mutedUserIds.has(post.authorId));
  const inJoinedCircle = Boolean(post.circleId && ctx.joinedCircleIds && ctx.joinedCircleIds.has(post.circleId));
  const isFriend = Boolean(ctx.friendUserIds && ctx.friendUserIds.has(post.authorId));
  const isOwnPost = Boolean(ctx.currentUser && post.authorId === ctx.currentUser.id);
  const audience = String(post.audience || '').trim().toLowerCase();
  const privacyAllowed =
    audience === 'public' ||
    isOwnPost ||
    inJoinedCircle ||
    (audience === 'friends' && (isFriend || isOwnPost));
  const safetyApproved = true;
  const normTags = (Array.isArray(post.tags) ? post.tags : []).map(normalizeTag).filter(Boolean);
  const ageAppropriate = !ctx.settings?.youthSafetyMode || !normTags.some((t) => YOUTH_BLOCKED_TAGS.has(t));

  return {
    safetyApproved,
    privacyAllowed,
    ageAppropriate,
    blocked,
  };
}

/**
 * Ranks eligible posts descending by Spark Engine v1.7 score with gentle author diversity dampening.
 * Posts failing any Spark Shield check return `null` from `calculateSparkScore` and are excluded.
 */
export function rankFeedPosts(posts: FeedPost[], ctx: RankContext): RankedPost[] {
  if (!Array.isArray(posts)) return [];
  const ranked: RankedPost[] = [];
  for (const post of posts) {
    if (!post || typeof post !== 'object') continue;
    const signals = deriveSparkSignals(post, ctx);
    const eligibility = deriveEligibility(post, ctx);
    const score = calculateSparkScore(signals, eligibility, ctx.customWeights);
    if (score !== null) {
      ranked.push({ post, score, signals, eligibility });
    }
  }
  ranked.sort((a, b) => b.score - a.score);
  // Spark Engine v1.7: bounded author diversity dampening (-3 per repeated author, max -12, skips own posts)
  const seenAuthor = new Map<string, number>();
  const ownId = ctx?.currentUser?.id || '';
  return ranked
    .map((item) => {
      const aid = String(item.post.authorId || '');
      if (!aid || aid === ownId) return item;
      const prior = seenAuthor.get(aid) ?? 0;
      seenAuthor.set(aid, prior + 1);
      if (prior === 0) return item;
      const penalty = Math.min(12, prior * 3);
      return {
        ...item,
        score: Math.round(Math.max(0, item.score - penalty) * 100) / 100,
      };
    })
    .sort((a, b) => b.score - a.score);
}
