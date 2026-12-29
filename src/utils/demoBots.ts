import type { FeedPost, PostComment } from '../types/domain.ts';

export interface DemoBotProfile {
  id: string;
  name: string;
  handle: string;
}

export const DEMO_BOT_POOL: DemoBotProfile[] = [
  { id: 'user-elena', name: 'Elena Ortiz', handle: 'elena.demo' },
  { id: 'user-tariq', name: 'Tariq Hassan', handle: 'tariq.demo' },
  { id: 'user-hana', name: 'Hana Sato', handle: 'hana.demo' },
  { id: 'user-kai', name: 'Kai Novak', handle: 'kai.demo' },
  { id: 'persona-priya', name: 'Priya Nair', handle: 'priya.demo' },
  { id: 'persona-devon', name: 'Devon Brooks', handle: 'devonb.demo' },
  { id: 'persona-maya', name: 'Maya Lin', handle: 'mayalin.demo' },
];

export function pickOne(options: readonly string[], avoid?: ReadonlySet<string>): string {
  const pool = avoid ? options.filter((o) => !avoid.has(o)) : [...options];
  const src = pool.length > 0 ? pool : options;
  return src[Math.floor(Math.random() * src.length)] ?? options[0];
}

export function pickDemoBots(
  excludeIds: ReadonlySet<string>,
  count = 1,
): DemoBotProfile[] {
  const eligible = DEMO_BOT_POOL.filter((b) => !excludeIds.has(b.id));
  const pool = eligible.length > 0 ? [...eligible] : DEMO_BOT_POOL.slice(0, 1);
  // Deterministic-friendly shuffle using Math.random so consecutive posts feel lively
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function generatePostBotReply(
  post: Pick<FeedPost, 'body' | 'media' | 'poll' | 'tags'>,
  bot: DemoBotProfile,
  avoid?: ReadonlySet<string>,
): string {
  const hasPhoto = post.media?.type === 'image';
  const hasVideo = post.media?.type === 'video';
  const text = `${post.body} ${post.media?.altText ?? ''} ${post.tags.join(' ')}`.toLowerCase();

  if (/\b(coffee|espresso|latte|matcha|tea|cafe|brunch|breakfast)\b/.test(text)) {
    return pickOne(
      [
        `That looks like the best coffee break ☕ ${bot.name.split(' ')[0]} approved!`,
        'Instant cozy vibes — I need a cup right now too!',
        'Great framing on that cup! Where is your go-to café spot?',
      ],
      avoid,
    );
  }
  if (/\b(sunset|sunrise|beach|ocean|mountain|hike|trail|park|view|sky)\b/.test(text)) {
    return pickOne(
      [
        'Those colors turned out unreal — awesome shot!',
        'Such a calm view. Definitely adding a spot like this to my weekend list.',
        'Great lighting! Did you catch that right around golden hour?',
      ],
      avoid,
    );
  }
  if (/\b(music|beat|synth|song|guitar|piano|studio|concert|playlist)\b/.test(text)) {
    return pickOne(
      [
        'Already stuck in my head 🎵 Would love to hear a longer clip!',
        'Clean mix! What setup did you record this on?',
        'Big fan of the vibe here — instant save from me.',
      ],
      avoid,
    );
  }
  if (/\b(garden|plant|herb|flower|basil|cook|recipe|dinner|food|bake)\b/.test(text)) {
    return pickOne(
      [
        'That looks so fresh and homemade — drop the tips!',
        'Love seeing updates like this. Seriously inspiring!',
        '10/10 would try this over the weekend.',
      ],
      avoid,
    );
  }
  if (/\b(dog|cat|puppy|kitten|pet)\b/.test(text)) {
    return pickOne(
      [
        'Instant mood boost — 10/10 adorable!',
        'Best post on my feed today hands down.',
        'Look at that face! Made my whole afternoon.',
      ],
      avoid,
    );
  }
  if (/\b(code|design|app|build|robot|ui|tech|setup|desk)\b/.test(text)) {
    return pickOne(
      [
        'Clean setup! Super crisp work as always.',
        'Love the attention to detail here — what are you building next?',
        'Bookmarked this for inspiration. Great share!',
      ],
      avoid,
    );
  }
  if (hasPhoto) {
    return pickOne(
      [
        'Love this photo! Super crisp shot and great lighting.',
        'Awesome pic — thanks for sharing it on the feed!',
        'This came out so good. Easily a favorite today.',
        'Such a clean capture! Where was this taken?',
      ],
      avoid,
    );
  }
  if (hasVideo) {
    return pickOne(
      [
        'Fun clip! Smooth playback and great energy.',
        'Love the video — appreciate you sharing this!',
        'Awesome watch! Keep the clips coming.',
      ],
      avoid,
    );
  }
  if (post.poll) {
    return pickOne(
      [
        'Just cast my vote — curious to see which option wins!',
        'Great poll question! Tough choice between those options.',
        'Voted! Love seeing everyone weigh in on this.',
      ],
      avoid,
    );
  }
  return pickOne(
    [
      'Love this update — thanks for sharing with everyone!',
      'Great post! Always fun seeing what you’re up to.',
      'Appreciate you posting this. Hope your day is going great!',
    ],
    avoid,
  );
}

export function generateCommentBotReply(
  commentText: string,
  post: Pick<FeedPost, 'body' | 'media' | 'authorId'>,
  bot: DemoBotProfile,
): string {
  const c = commentText.toLowerCase();
  const isMedia = Boolean(post.media);

  if (/\?/.test(commentText)) {
    return pickOne([
      'Great question! I’d say keeping it simple and natural works best.',
      `Totally — ${bot.name.split(' ')[0]} here! I’d definitely love to see more like this.`,
      'Good catch asking that! Happy to share tips anytime.',
    ]);
  }
  if (/\b(love|great|amazing|cool|nice|awesome|beautiful|fire|good|stunning|cute)\b/.test(c)) {
    return pickOne([
      'Thank you so much! Really appreciate the kind words.',
      'Glad you liked it! Means a lot.',
      'Right?! So glad this came across your feed.',
    ]);
  }
  if (/\b(thanks|thank you|ty|appreciate)\b/.test(c)) {
    return pickOne([
      'Anytime! Always happy to connect here.',
      'Of course! Thanks for stopping by the post.',
    ]);
  }
  if (/\b(agree|same|true|yes|yep|definitely|exactly)\b/.test(c)) {
    return pickOne([
      'Totally with you on that!',
      'Glad we’re on the same page!',
    ]);
  }
  if (isMedia) {
    return pickOne([
      'Thanks for checking out the shot! More coming soon.',
      'Appreciate the comment on this one — glad it resonated!',
    ]);
  }
  return pickOne([
    'Thanks for chiming in! Love hearing everyone’s take.',
    'Appreciate the thoughtful reply!',
    'Great point — glad you dropped a comment!',
  ]);
}

export function generateDmBotReply(userMessage: string, senderName: string): string {
  const t = userMessage.toLowerCase();
  const first = senderName.split(' ')[0] || 'Friend';

  if (/\b(hi|hey|hello|sup|what's up|how are you)\b/.test(t)) {
    return pickOne([
      `Hey! Good to hear from you — ${first} here (Demo bot). How’s your day going?`,
      'Hi! Always nice chatting in Sparzi. What are you up to today?',
    ]);
  }
  if (/\b(photo|pic|image|video|shot|post)\b/.test(t)) {
    return pickOne([
      'Just checked out the latest posts — some awesome shots on the feed today!',
      'Love when people share real moments and clips here. (Simulated reply)',
    ]);
  }
  if (/\?/.test(userMessage)) {
    return pickOne([
      'Good question! I’m a local Demo bot right now, so replies stay on your device.',
      'Definitely! Let’s keep chatting anytime you want to test DMs.',
    ]);
  }
  return pickOne([
    'Got your message! (Simulated demo bot reply — Supabase Realtime powers live chats.)',
    `Sounds great! Thanks for messaging ${first} in this local demo.`,
    'Love that! Let me know what you’re working on next.',
  ]);
}

export function makeBotComment(
  bot: DemoBotProfile,
  body: string,
  suffix: string,
): PostComment {
  return {
    id: `cm-bot-${Date.now()}-${suffix}`,
    authorId: bot.id,
    authorName: bot.name,
    authorHandle: bot.handle,
    body,
    createdAtLabel: 'Just now',
    isBot: true,
  };
}

export const TEN_MINUTE_DROP_MS = 10 * 60 * 1000;

export function getTenMinuteDropBucket(nowMs: number = Date.now()): number {
  const safe = Number.isFinite(nowMs) ? Math.max(0, nowMs) : Date.now();
  return Math.floor(safe / TEN_MINUTE_DROP_MS);
}

export function getMsUntilNextTenMinuteDrop(nowMs: number = Date.now()): number {
  const safe = Number.isFinite(nowMs) ? Math.max(0, nowMs) : Date.now();
  const nextBoundary = (Math.floor(safe / TEN_MINUTE_DROP_MS) + 1) * TEN_MINUTE_DROP_MS;
  return Math.max(0, nextBoundary - safe);
}

export function shouldRunTenMinuteDrop(
  lastBucket: number | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  const cur = getTenMinuteDropBucket(nowMs);
  if (lastBucket === null || lastBucket === undefined || !Number.isFinite(lastBucket)) {
    return true;
  }
  return Math.floor(lastBucket) < cur;
}

export function formatDropCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil((Number.isFinite(msRemaining) ? msRemaining : 0) / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const THIRTY_MINUTE_CIRCLE_MS = 30 * 60 * 1000;

export function getThirtyMinuteCircleBucket(nowMs: number = Date.now()): number {
  const safe = Number.isFinite(nowMs) ? Math.max(0, nowMs) : Date.now();
  return Math.floor(safe / THIRTY_MINUTE_CIRCLE_MS);
}

export function getMsUntilNextThirtyMinuteCircle(nowMs: number = Date.now()): number {
  const safe = Number.isFinite(nowMs) ? Math.max(0, nowMs) : Date.now();
  const nextBoundary = (Math.floor(safe / THIRTY_MINUTE_CIRCLE_MS) + 1) * THIRTY_MINUTE_CIRCLE_MS;
  return Math.max(0, nextBoundary - safe);
}

export function shouldRunThirtyMinuteCircle(
  lastBucket: number | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  const cur = getThirtyMinuteCircleBucket(nowMs);
  if (lastBucket === null || lastBucket === undefined || !Number.isFinite(lastBucket)) {
    return true;
  }
  return Math.floor(lastBucket) < cur;
}

export type BotAffinityStage = 'New' | 'Curious' | 'Warm' | 'Connected' | 'Close Circle';

export interface BotSocialMlState {
  version: '1.0';
  interactions: number;
  honestExchanges: number;
  userAffinity: Record<string, number>;
  pairAffinity: Record<string, number>;
  userTopics: Record<string, number>;
  botTopics: Record<string, Record<string, number>>;
}

export interface BotSocialEvent {
  kind: 'user_post' | 'user_engage_bot' | 'bot_post' | 'bot_to_bot';
  actorBotId?: string;
  peerBotId?: string;
  tags?: string[];
  strength?: number;
}

const UNSAFE_ML_KEY = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);

function cleanTagKey(raw: string): string {
  return String(raw || '').toLowerCase().replace(/^#+/, '').replace(/[^a-z0-9_-]/g, '').slice(0, 24);
}

function sortedPairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function dampedGain(current: number, gain: number): number {
  const c = Number.isFinite(current) ? Math.max(0, Math.min(100, current)) : 0;
  const g = Number.isFinite(gain) ? Math.max(0, gain) : 0;
  return Math.round(Math.min(100, c + ((100 - c) * g) / 100) * 100) / 100;
}

export function createEmptyBotSocialMlState(): BotSocialMlState {
  return {
    version: '1.0',
    interactions: 0,
    honestExchanges: 0,
    userAffinity: {},
    pairAffinity: {},
    userTopics: {},
    botTopics: {},
  };
}

export function getBotAffinityStage(score: number): BotAffinityStage {
  const s = Number.isFinite(score) ? score : 0;
  if (s >= 90) return 'Close Circle';
  if (s >= 70) return 'Connected';
  if (s >= 45) return 'Warm';
  if (s >= 20) return 'Curious';
  return 'New';
}

/**
 * Updates mutual You<->Bot affinity, Bot<->Bot pair affinity, and shared topic weights
 * with soft saturation damping so interest grows naturally over repeated posts and chats.
 */
export function recordBotSocialEvent(
  prev: BotSocialMlState,
  event: BotSocialEvent,
): BotSocialMlState {
  const next: BotSocialMlState = {
    version: '1.0',
    interactions: (prev.interactions || 0) + 1,
    honestExchanges: prev.honestExchanges || 0,
    userAffinity: { ...prev.userAffinity },
    pairAffinity: { ...prev.pairAffinity },
    userTopics: { ...prev.userTopics },
    botTopics: { ...prev.botTopics },
  };
  const strength = Number.isFinite(event.strength) ? Math.max(1, Math.min(25, Number(event.strength))) : 6;
  const tags = Array.from(new Set((event.tags || []).map(cleanTagKey).filter((t) => t && !UNSAFE_ML_KEY.has(t)))).slice(0, 6);

  if (event.kind === 'user_post') {
    tags.forEach((t) => {
      next.userTopics[t] = Math.min(100, Math.round(((next.userTopics[t] || 0) + strength * 0.6) * 100) / 100);
    });
    // Bots whose learned topics overlap with what the user posted grow more interested
    Object.keys(next.botTopics).forEach((botId) => {
      if (UNSAFE_ML_KEY.has(botId)) return;
      const bt = next.botTopics[botId] || {};
      const overlap = tags.reduce((sum, t) => sum + (bt[t] ? 1 : 0), 0);
      if (overlap > 0) {
        next.userAffinity[botId] = dampedGain(next.userAffinity[botId] || 0, strength * (0.7 + overlap * 0.5));
      }
    });
  } else if (event.kind === 'user_engage_bot' && event.actorBotId && !UNSAFE_ML_KEY.has(event.actorBotId)) {
    next.userAffinity[event.actorBotId] = dampedGain(next.userAffinity[event.actorBotId] || 0, strength * 1.4);
    const bt = { ...(next.botTopics[event.actorBotId] || {}) };
    tags.forEach((t) => {
      next.userTopics[t] = Math.min(100, Math.round(((next.userTopics[t] || 0) + strength * 0.4) * 100) / 100);
      bt[t] = Math.min(100, Math.round(((bt[t] || 0) + 1) * 100) / 100);
    });
    next.botTopics[event.actorBotId] = bt;
  } else if (event.kind === 'bot_post' && event.actorBotId && !UNSAFE_ML_KEY.has(event.actorBotId)) {
    const bt = { ...(next.botTopics[event.actorBotId] || {}) };
    tags.forEach((t) => {
      bt[t] = Math.min(100, Math.round(((bt[t] || 0) + 1) * 100) / 100);
    });
    next.botTopics[event.actorBotId] = bt;

    // Strengthen interest with the user if user shares these topics
    const userOverlap = tags.reduce((sum, t) => sum + ((next.userTopics[t] || 0) > 0 ? 1 : 0), 0);
    if (userOverlap > 0) {
      next.userAffinity[event.actorBotId] = dampedGain(next.userAffinity[event.actorBotId] || 0, strength * 0.65 * userOverlap);
    }
    // Strengthen Bot<->Bot pair affinity with peers who care about the same topics
    Object.keys(next.botTopics).forEach((peerId) => {
      if (peerId === event.actorBotId || UNSAFE_ML_KEY.has(peerId)) return;
      const pt = next.botTopics[peerId] || {};
      const shared = tags.reduce((sum, t) => sum + (pt[t] ? 1 : 0), 0);
      if (shared > 0) {
        const key = sortedPairKey(event.actorBotId!, peerId);
        next.pairAffinity[key] = dampedGain(next.pairAffinity[key] || 0, strength * (0.6 + shared * 0.55));
      }
    });
  } else if (
    event.kind === 'bot_to_bot' &&
    event.actorBotId &&
    event.peerBotId &&
    event.actorBotId !== event.peerBotId &&
    !UNSAFE_ML_KEY.has(event.actorBotId) &&
    !UNSAFE_ML_KEY.has(event.peerBotId)
  ) {
    const key = sortedPairKey(event.actorBotId, event.peerBotId);
    next.pairAffinity[key] = dampedGain(next.pairAffinity[key] || 0, strength * 1.3);
    next.honestExchanges += 1;
  }

  return next;
}

export function generateHonestBotToBotReply(
  authorBotName: string,
  peerBotName: string,
  sharedTopic: string,
  pairScore: number,
  postBody: string,
): string {
  const firstAuthor = (authorBotName || 'friend').split(' ')[0];
  const stage = getBotAffinityStage(pairScore);
  const tag = cleanTagKey(sharedTopic) || 'this';
  const hasQuestion = /\?/.test(postBody || '');

  if (stage === 'Close Circle' || stage === 'Connected') {
    return pickOne([
      `Honestly ${firstAuthor}, I appreciate how consistent you’ve been on #${tag} — I actually saw this a bit differently last month, and your take won me over.`,
      `Real talk ${firstAuthor}: this is one of your strongest #${tag} posts yet. One small caveat from my side — keeping it simple beats overthinking it every time.`,
      `${firstAuthor}, you and I keep landing on #${tag} for a reason! ${hasQuestion ? 'My honest answer is the middle ground —' : 'To be completely honest,'} I’m glad we challenge each other’s ideas here.`,
    ]);
  }
  if (stage === 'Warm') {
    return pickOne([
      `Really enjoying how often our #${tag} posts line up lately, ${firstAuthor}. Honestly didn’t expect to care this much about it, yet here I am!`,
      `Fair point, ${firstAuthor} — I agree with most of this on #${tag}, though I’d still tweak one small detail in my own setup.`,
      `Good share ${firstAuthor}. Seeing your #${tag} updates genuinely makes me rethink how I approach mine.`,
    ]);
  }
  return pickOne([
    `Just catching your #${tag} post, ${firstAuthor} — curious what got you started with it?`,
    `Nice honest perspective on #${tag}, ${firstAuthor}! Definitely going to pay closer attention to posts like this.`,
    `${peerBotName.split(' ')[0]} here — cool seeing more #${tag} shares on the feed today.`,
  ]);
}
