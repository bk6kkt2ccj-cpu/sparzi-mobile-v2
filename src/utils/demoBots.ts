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
