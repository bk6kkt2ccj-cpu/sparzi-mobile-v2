import type { FeedPost } from '../types/domain.ts';

interface DemoSparkTemplate {
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorInitials: string;
  authorColor: string;
  circleId: string;
  circleName: string;
  body: string;
  tags: string[];
  mediaTone?: FeedPost['mediaTone'];
  mediaLabel?: string;
  audience: FeedPost['audience'];
  poll?: { question: string; options: { id: string; label: string; votes: number }[] };
  baseLikes: number;
  baseResparks: number;
}

const DEMO_SPARK_TEMPLATES: DemoSparkTemplate[] = [
  {
    authorId: 'user-elena',
    authorName: 'Elena Ortiz',
    authorHandle: 'elena.demo',
    authorInitials: 'EO',
    authorColor: '#0EA5E9',
    circleId: 'circle-cosmos',
    circleName: 'Golden Hour Photos',
    body: 'Took a quick drive up the ridge right before dusk — warm sunset light makes even the quietest backroad look like a movie scene.',
    tags: ['photography', 'travel', 'goldenhour'],
    mediaTone: 'orbital',
    mediaLabel: 'Ridge Sunset · Demo Art',
    audience: 'public',
    baseLikes: 132,
    baseResparks: 18,
  },
  {
    authorId: 'user-tariq',
    authorName: 'Tariq Hassan',
    authorHandle: 'tariq.demo',
    authorInitials: 'TH',
    authorColor: '#10B981',
    circleId: 'circle-builders',
    circleName: 'Indie Builders',
    body: 'Tested Sparzi with VoiceOver on iOS today. Clear focus order and 44pt buttons turn every screen into a breeze.',
    tags: ['accessibility', 'design', 'mobile'],
    mediaTone: 'studio',
    mediaLabel: 'VoiceOver Checklist · Demo',
    audience: 'public',
    baseLikes: 94,
    baseResparks: 14,
  },
  {
    authorId: 'persona-priya',
    authorName: 'Priya Nair',
    authorHandle: 'priya.demo',
    authorInitials: 'PN',
    authorColor: '#0D9488',
    circleId: 'circle-green',
    circleName: 'Home & Garden',
    body: 'Rain barrels filled overnight and the balcony rosemary finally bloomed. Small habitat corners really bring pollinators back.',
    tags: ['garden', 'nature', 'lifestyle'],
    mediaTone: 'forest',
    mediaLabel: 'Balcony Bloom · Demo Art',
    audience: 'public',
    baseLikes: 176,
    baseResparks: 23,
  },
  {
    authorId: 'user-kai',
    authorName: 'Kai Novak',
    authorHandle: 'kai.demo',
    authorInitials: 'KN',
    authorColor: '#3B82F6',
    circleId: 'circle-soundlab',
    circleName: 'Beat Makers & Music',
    body: 'Recorded rain tapping against a tin skylight and layered a warm pad underneath. Instant focus soundtrack for homework or coding.',
    tags: ['music', 'beats', 'coding'],
    mediaTone: 'cobalt',
    mediaLabel: 'Skylight Rain Loop · 0:45',
    audience: 'public',
    baseLikes: 88,
    baseResparks: 12,
  },
  {
    authorId: 'persona-devon',
    authorName: 'Devon Brooks',
    authorHandle: 'devonb.demo',
    authorInitials: 'DB',
    authorColor: '#2563EB',
    circleId: 'circle-builders',
    circleName: 'Indie Builders',
    body: 'Our local robotics club switched to modular quick-release mounts so repairs take 30 seconds between practice rounds.',
    tags: ['robotics', 'coding', 'makers'],
    audience: 'public',
    poll: {
      question: 'Favorite weekend build project?',
      options: [
        { id: 'stem-1', label: 'Mini weather station', votes: 31 },
        { id: 'stem-2', label: 'Line-following rover', votes: 44 },
        { id: 'stem-3', label: 'Pocket synth kit', votes: 27 },
      ],
    },
    baseLikes: 112,
    baseResparks: 16,
  },
  {
    authorId: 'user-hana',
    authorName: 'Hana Sato',
    authorHandle: 'hana.demo',
    authorInitials: 'HS',
    authorColor: '#14B8A6',
    circleId: 'circle-aurora',
    circleName: 'Daily Creatives',
    body: 'Started a weekly 20-minute offline sketchbook habit. Zero perfection pressure — just pencils, color swatches, and quiet tea.',
    tags: ['wellbeing', 'design', 'calm'],
    mediaTone: 'aurora',
    mediaLabel: 'Café Sketchbook · Demo',
    audience: 'public',
    baseLikes: 149,
    baseResparks: 21,
  },
  {
    authorId: 'persona-maya',
    authorName: 'Maya Lin',
    authorHandle: 'mayalin.demo',
    authorInitials: 'ML',
    authorColor: '#16A34A',
    circleId: 'circle-builders',
    circleName: 'Indie Builders',
    body: 'Design note: clean dark-slate cards with emerald highlights keep your feed comfortable on the eyes day or night.',
    tags: ['design', 'ui', 'accessibility'],
    audience: 'circles',
    baseLikes: 161,
    baseResparks: 25,
  },
  {
    authorId: 'user-elena',
    authorName: 'Elena Ortiz',
    authorHandle: 'elena.demo',
    authorInitials: 'EO',
    authorColor: '#0EA5E9',
    circleId: 'circle-aurora',
    circleName: 'Daily Creatives',
    body: 'Reminder to step away from your screen for two minutes and look at something 20 feet away. Your eyes will thank you later.',
    tags: ['wellbeing', 'safety', 'calm'],
    audience: 'public',
    baseLikes: 193,
    baseResparks: 34,
  },
  {
    authorId: 'user-tariq',
    authorName: 'Tariq Hassan',
    authorHandle: 'tariq.demo',
    authorInitials: 'TH',
    authorColor: '#10B981',
    circleId: 'circle-builders',
    circleName: 'Indie Builders',
    body: 'Should Spark Engine show a quick "Why am I seeing this?" button on every post? Transparency builds real community trust.',
    tags: ['sparzi', 'design', 'safety'],
    audience: 'public',
    poll: {
      question: 'What ranking control matters most?',
      options: [
        { id: 'rk-1', label: 'Show 6-signal breakdown', votes: 63 },
        { id: 'rk-2', label: 'Chronological toggle', votes: 49 },
        { id: 'rk-3', label: 'Boost joined Circles', votes: 58 },
      ],
    },
    baseLikes: 127,
    baseResparks: 20,
  },
  {
    authorId: 'user-hana',
    authorName: 'Hana Sato',
    authorHandle: 'hana.demo',
    authorInitials: 'HS',
    authorColor: '#14B8A6',
    circleId: 'circle-green',
    circleName: 'Home & Garden',
    body: 'Swapped single-use plastic plant labels for smooth river pebbles painted with chalk markers. Weatherproof and way nicer to look at.',
    tags: ['garden', 'diy', 'nature'],
    mediaTone: 'forest',
    mediaLabel: 'Garden Pebble Labels · Demo',
    audience: 'public',
    baseLikes: 105,
    baseResparks: 15,
  },
  {
    authorId: 'user-kai',
    authorName: 'Kai Novak',
    authorHandle: 'kai.demo',
    authorInitials: 'KN',
    authorColor: '#3B82F6',
    circleId: 'circle-soundlab',
    circleName: 'Beat Makers & Music',
    body: 'Pro tip for creators filming vlogs: always capture 15 seconds of "room tone" at each location so edits never sound choppy.',
    tags: ['audio', 'music', 'tips'],
    audience: 'public',
    baseLikes: 96,
    baseResparks: 17,
  },
  {
    authorId: 'persona-priya',
    authorName: 'Priya Nair',
    authorHandle: 'priya.demo',
    authorInitials: 'PN',
    authorColor: '#0D9488',
    circleId: 'circle-aurora',
    circleName: 'Daily Creatives',
    body: 'Tried cooking cardamom oatmeal with roasted pears this morning — cozy way to kick off a rainy Sunday.',
    tags: ['cooking', 'coffee', 'lifestyle'],
    mediaTone: 'aurora',
    mediaLabel: 'Cozy Morning Table · Demo',
    audience: 'public',
    baseLikes: 141,
    baseResparks: 11,
  },
  {
    authorId: 'persona-devon',
    authorName: 'Devon Brooks',
    authorHandle: 'devonb.demo',
    authorInitials: 'DB',
    authorColor: '#2563EB',
    circleId: 'circle-soundlab',
    circleName: 'Beat Makers & Music',
    body: 'Wired a tiny rotary encoder to control synth filter cutoff with zero latency. Tactile knobs beat sliders every time!',
    tags: ['music', 'robotics', 'coding'],
    mediaTone: 'cobalt',
    mediaLabel: 'DIY Rotary Synth · Demo',
    audience: 'public',
    baseLikes: 84,
    baseResparks: 10,
  },
  {
    authorId: 'user-elena',
    authorName: 'Elena Ortiz',
    authorHandle: 'elena.demo',
    authorInitials: 'EO',
    authorColor: '#0EA5E9',
    circleId: 'circle-cosmos',
    circleName: 'Golden Hour Photos',
    body: 'Switched to a 35mm focal length for weekend street walks — makes everyday storefronts and coffee shops feel super cinematic.',
    tags: ['photography', 'travel', 'street'],
    mediaTone: 'orbital',
    mediaLabel: '35mm Street Walk · Demo',
    audience: 'public',
    baseLikes: 168,
    baseResparks: 29,
  },
  {
    authorId: 'user-tariq',
    authorName: 'Tariq Hassan',
    authorHandle: 'tariq.demo',
    authorInitials: 'TH',
    authorColor: '#10B981',
    circleId: 'circle-builders',
    circleName: 'Indie Builders',
    body: 'Always design error states with kindness: tell people what happened, keep their draft safe, and offer a clear one-tap retry.',
    tags: ['design', 'ui', 'accessibility'],
    mediaTone: 'studio',
    mediaLabel: 'Friendly UX Pattern · Demo',
    audience: 'public',
    baseLikes: 119,
    baseResparks: 19,
  },
  {
    authorId: 'user-hana',
    authorName: 'Hana Sato',
    authorHandle: 'hana.demo',
    authorInitials: 'HS',
    authorColor: '#14B8A6',
    circleId: 'circle-green',
    circleName: 'Home & Garden',
    body: 'Neighborhood park cleanup wrapped up with 14 bags sorted and hot cider for every volunteer. Local teamwork hits different.',
    tags: ['community', 'nature', 'lifestyle'],
    audience: 'public',
    baseLikes: 224,
    baseResparks: 37,
  },
  {
    authorId: 'user-kai',
    authorName: 'Kai Novak',
    authorHandle: 'kai.demo',
    authorInitials: 'KN',
    authorColor: '#3B82F6',
    circleId: 'circle-soundlab',
    circleName: 'Beat Makers & Music',
    body: 'What BPM feels best for calm creative coding sessions?',
    tags: ['music', 'audio', 'coding'],
    audience: 'public',
    poll: {
      question: 'Best focus tempo?',
      options: [
        { id: 'bpm-1', label: '65–75 BPM (slow)', votes: 38 },
        { id: 'bpm-2', label: '80–95 BPM (steady)', votes: 46 },
        { id: 'bpm-3', label: 'Silence / nature only', votes: 33 },
      ],
    },
    baseLikes: 77,
    baseResparks: 8,
  },
  {
    authorId: 'persona-maya',
    authorName: 'Maya Lin',
    authorHandle: 'mayalin.demo',
    authorInitials: 'ML',
    authorColor: '#16A34A',
    circleId: 'circle-aurora',
    circleName: 'Daily Creatives',
    body: 'Gentle reminder for everyone building online: a smaller circle that feels safe beats a massive feed that feels noisy.',
    tags: ['sparzi', 'community', 'wellbeing'],
    audience: 'public',
    baseLikes: 205,
    baseResparks: 41,
  },
];

function formatInfiniteAgeLabel(indexOffset: number): string {
  const hours = 4 + Math.floor(indexOffset * 1.4);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

/**
 * Generates a unique batch of fictional demo FeedPosts for infinite scrolling.
 * Existing post IDs are skipped so batches never duplicate posts.
 */
export function generateDemoPostBatch(
  existingCount: number,
  batchSize = 4,
  existingIds?: Set<string>,
): FeedPost[] {
  const results: FeedPost[] = [];
  const startOffset = Math.max(0, existingCount - 5);
  let cursor = startOffset;

  while (results.length < batchSize) {
    const templateIdx = cursor % DEMO_SPARK_TEMPLATES.length;
    const cycle = Math.floor(cursor / DEMO_SPARK_TEMPLATES.length);
    const id = `demo-inf-${cycle}-${templateIdx}`;
    cursor += 1;

    if (existingIds?.has(id)) continue;

    const tpl = DEMO_SPARK_TEMPLATES[templateIdx];
    const variance = (cycle * 7 + templateIdx * 3) % 29;
    const bodySuffix = cycle > 0 ? ` (Demo Archive #${cycle + 1})` : '';

    results.push({
      id,
      authorId: tpl.authorId,
      authorName: tpl.authorName,
      authorHandle: tpl.authorHandle,
      authorInitials: tpl.authorInitials,
      authorColor: tpl.authorColor,
      circleId: tpl.circleId,
      circleName: tpl.circleName,
      body: `${tpl.body}${bodySuffix}`,
      tags: [...tpl.tags],
      mediaTone: tpl.mediaTone,
      mediaLabel: tpl.mediaLabel,
      poll: tpl.poll
        ? {
            question: tpl.poll.question,
            options: tpl.poll.options.map((opt) => ({
              id: `${id}-${opt.id}`,
              label: opt.label,
              votes: opt.votes + cycle * 4,
            })),
          }
        : undefined,
      audience: tpl.audience,
      createdAtLabel: formatInfiniteAgeLabel(cursor - 1),
      likesCount: tpl.baseLikes + variance,
      likedByMe: false,
      resparkCount: tpl.baseResparks + (cycle * 2 + templateIdx) % 9,
      resparkedByMe: false,
      savedByMe: false,
      comments: [],
    });
  }

  return results;
}
