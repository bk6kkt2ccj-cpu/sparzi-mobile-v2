import type { ArtworkTone, UserProfile } from '../types/domain.ts';
import { DEMO_PERSONAS } from './seed.ts';

export interface DemoDirectoryProfile extends UserProfile {
  bannerTone: ArtworkTone;
  mutualCircleIds: string[];
  joinedLabel: string;
}

const COMMUNITY_MEMBERS: DemoDirectoryProfile[] = [
  {
    id: 'user-elena',
    displayName: 'Elena Ortiz',
    handle: 'elena.demo',
    bio: 'Backyard astrophotographer chasing crescent moons, ISS flyovers, and dark-sky parks.',
    initials: 'EO',
    avatarColor: '#0EA5E9',
    locationLabel: 'Orbital & Night Sky · Demo',
    interests: ['Space', 'Astronomy', 'Photography', 'NightSky'],
    ageBand: 'adult_18_plus',
    followersCount: 642,
    followingCount: 158,
    sparksCount: 41,
    isDemoAccount: true,
    isVerifiedDemo: true,
    bannerTone: 'orbital',
    mutualCircleIds: ['circle-cosmos', 'circle-aurora'],
    joinedLabel: 'Joined Jan 2026',
  },
  {
    id: 'user-tariq',
    displayName: 'Tariq Hassan',
    handle: 'tariq.demo',
    bio: 'Design systems nerd focused on WCAG contrast, OLED dark mode, and effortless VoiceOver flows.',
    initials: 'TH',
    avatarColor: '#10B981',
    locationLabel: 'Indie Builders · Demo',
    interests: ['Design', 'Accessibility', 'Mobile', 'UI'],
    ageBand: 'adult_18_plus',
    followersCount: 518,
    followingCount: 194,
    sparksCount: 36,
    isDemoAccount: true,
    bannerTone: 'studio',
    mutualCircleIds: ['circle-builders'],
    joinedLabel: 'Joined Feb 2026',
  },
  {
    id: 'user-hana',
    displayName: 'Hana Sato',
    handle: 'hana.demo',
    bio: 'Rooftop herb grower, park cleanup volunteer, and weekend sketchbook journalist.',
    initials: 'HS',
    avatarColor: '#14B8A6',
    locationLabel: 'Green Horizon · Demo',
    interests: ['Garden', 'Nature', 'Climate', 'Wellbeing'],
    ageBand: 'adult_18_plus',
    followersCount: 724,
    followingCount: 210,
    sparksCount: 52,
    isDemoAccount: true,
    bannerTone: 'forest',
    mutualCircleIds: ['circle-green', 'circle-aurora'],
    joinedLabel: 'Joined Feb 2026',
  },
  {
    id: 'user-kai',
    displayName: 'Kai Novak',
    handle: 'kai.demo',
    bio: 'Ambient sound designer crafting calm 72 BPM focus loops and cozy field recordings.',
    initials: 'KN',
    avatarColor: '#3B82F6',
    locationLabel: 'Spark Sound Lab · Demo',
    interests: ['Music', 'Audio', 'Ambient', 'Coding'],
    ageBand: 'teen_16_17',
    followersCount: 391,
    followingCount: 127,
    sparksCount: 29,
    isDemoAccount: true,
    bannerTone: 'cobalt',
    mutualCircleIds: ['circle-soundlab'],
    joinedLabel: 'Joined Mar 2026',
  },
  {
    id: 'user-samira',
    displayName: 'Samira Patel',
    handle: 'samira.demo',
    bio: 'Planetarium volunteer sharing beginner telescope tips and constellation myths for everyone.',
    initials: 'SP',
    avatarColor: '#6366F1',
    locationLabel: 'Orbital & Night Sky · Demo',
    interests: ['Space', 'Science', 'Astronomy', 'Writing'],
    ageBand: 'teen_16_17',
    followersCount: 287,
    followingCount: 103,
    sparksCount: 18,
    isDemoAccount: true,
    bannerTone: 'orbital',
    mutualCircleIds: ['circle-cosmos'],
    joinedLabel: 'Joined Apr 2026',
  },
  {
    id: 'user-leo',
    displayName: 'Leo Martinez',
    handle: 'leo.demo',
    bio: 'Trail runner & community compost coordinator mapping green bike paths across the city.',
    initials: 'LM',
    avatarColor: '#059669',
    locationLabel: 'Green Horizon · Demo',
    interests: ['Climate', 'Nature', 'Community', 'Photography'],
    ageBand: 'adult_18_plus',
    followersCount: 412,
    followingCount: 149,
    sparksCount: 24,
    isDemoAccount: true,
    bannerTone: 'forest',
    mutualCircleIds: ['circle-green'],
    joinedLabel: 'Joined May 2026',
  },
  {
    id: 'user-nora',
    displayName: 'Nora Kim',
    handle: 'nora.demo',
    bio: 'Indie game artist exploring cozy palettes, safe teen communities, and readable typography.',
    initials: 'NK',
    avatarColor: '#22C55E',
    locationLabel: 'Calm Creators · Demo',
    interests: ['Design', 'Coding', 'Accessibility', 'Wellbeing'],
    ageBand: 'adult_18_plus',
    followersCount: 605,
    followingCount: 176,
    sparksCount: 33,
    isDemoAccount: true,
    isVerifiedDemo: true,
    bannerTone: 'aurora',
    mutualCircleIds: ['circle-builders', 'circle-aurora'],
    joinedLabel: 'Joined Jun 2026',
  },
];

const PERSONA_EXTRA: Record<string, { bannerTone: ArtworkTone; mutualCircleIds: string[]; joinedLabel: string }> = {
  'persona-maya': {
    bannerTone: 'aurora',
    mutualCircleIds: ['circle-builders', 'circle-cosmos'],
    joinedLabel: 'Founding Demo Member',
  },
  'persona-devon': {
    bannerTone: 'cobalt',
    mutualCircleIds: ['circle-builders', 'circle-soundlab'],
    joinedLabel: 'Joined Jan 2026',
  },
  'persona-priya': {
    bannerTone: 'forest',
    mutualCircleIds: ['circle-green', 'circle-aurora'],
    joinedLabel: 'Joined Jan 2026',
  },
};

export const DEMO_DIRECTORY: DemoDirectoryProfile[] = [
  ...DEMO_PERSONAS.map((persona) => ({
    ...persona,
    bannerTone: PERSONA_EXTRA[persona.id]?.bannerTone ?? 'aurora',
    mutualCircleIds: PERSONA_EXTRA[persona.id]?.mutualCircleIds ?? ['circle-builders'],
    joinedLabel: PERSONA_EXTRA[persona.id]?.joinedLabel ?? 'Demo Member',
  })),
  ...COMMUNITY_MEMBERS,
];

export function findDemoDirectoryProfile(userId: string): DemoDirectoryProfile | null {
  return DEMO_DIRECTORY.find((u) => u.id === userId) ?? null;
}

export function searchDemoUsers(
  query: string,
  excludeUserId?: string | null,
): DemoDirectoryProfile[] {
  const q = query.trim().toLowerCase().replace(/^@+/, '');
  return DEMO_DIRECTORY.filter((u) => {
    if (excludeUserId && u.id === excludeUserId) return false;
    if (!q) return true;
    const hay = `${u.displayName} ${u.handle} ${u.bio} ${u.locationLabel} ${u.interests.join(' ')}`.toLowerCase();
    return hay.includes(q);
  });
}
