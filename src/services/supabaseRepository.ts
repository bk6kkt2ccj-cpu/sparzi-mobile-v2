import { createSeedState } from '../data/seed.ts';
import type {
  AgeBand,
  AppState,
  CreatePostPayload,
  FeedPost,
  PrivacySettings,
  RegistrationPayload,
  SafetyReport,
  SparziCircle,
  UserProfile,
} from '../types/domain.ts';
import {
  MAX_BIO_LENGTH,
  MAX_NAME_LENGTH,
  MAX_POST_LENGTH,
  computeInitials,
  defaultSettingsForAgeBand,
  normalizeHandle,
  sanitizeText,
  validateRegistration,
} from '../utils/safety.ts';
import { getSupabaseClient } from './supabaseClient.ts';

function toAuthEmail(handleOrEmail: string): string {
  const trimmed = handleOrEmail.trim().toLowerCase();
  if (trimmed.includes('@')) return trimmed;
  return `${normalizeHandle(trimmed)}@sparzi.app`;
}

function relativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 172800) return 'Yesterday';
  return `${Math.floor(diffSec / 86400)}d ago`;
}

interface ProfileRow {
  id: string;
  display_name: string;
  handle: string;
  bio: string;
  initials: string;
  avatar_color: string;
  interests: string[] | null;
  age_band: Exclude<AgeBand, 'under_13'>;
  pinned_post_id: string | null;
}

interface SettingsRow {
  private_profile: boolean;
  dm_policy: PrivacySettings['dmPolicy'];
  content_filter: PrivacySettings['contentFilter'];
  restrict_unknown_mentions: boolean;
  hide_online_status: boolean;
  screen_time_reminder_mins: number | null;
  reduced_motion: boolean;
  high_contrast_boost: boolean;
  captions_always_on: boolean;
  youth_safety_mode: boolean;
  audio_muted_by_default: boolean;
}

interface CircleRow {
  id: string;
  name: string;
  category: string;
  description: string;
  is_youth_safe_moderated: boolean;
  accent_tone: SparziCircle['accentTone'];
  rules: string[] | null;
  channels: SparziCircle['channels'] | null;
}

interface PostRow {
  id: string;
  author_id: string;
  circle_id: string | null;
  body: string;
  tags: string[] | null;
  media_tone: FeedPost['mediaTone'] | null;
  media_label: string | null;
  audience: FeedPost['audience'];
  created_at: string;
}

interface CommentRow {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export const supabaseRepository = {
  async getSessionUserId(): Promise<string | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session?.user?.id ?? null;
  },

  async signUp(
    payload: RegistrationPayload & { password: string; email?: string },
  ): Promise<{ ok: boolean; state?: AppState; error?: string }> {
    const sb = getSupabaseClient();
    if (!sb) return { ok: false, error: 'Supabase is not configured in this build.' };

    const check = validateRegistration(payload);
    if (!check.valid || payload.ageBand === 'under_13') {
      return { ok: false, error: check.error };
    }
    if (payload.password.length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters.' };
    }

    const handle = normalizeHandle(payload.handle);
    const displayName = sanitizeText(payload.displayName, MAX_NAME_LENGTH);
    const email = toAuthEmail(payload.email || handle);

    const { data, error } = await sb.auth.signUp({
      email,
      password: payload.password,
      options: {
        data: {
          display_name: displayName,
          handle,
          age_band: payload.ageBand,
        },
      },
    });
    if (error || !data.user) {
      return { ok: false, error: error?.message || 'Could not create Supabase account.' };
    }

    if (!data.session) {
      return {
        ok: false,
        error: 'Account created! Please check your email to confirm before signing in.',
      };
    }

    const ensured = await this.ensureProfileFromSession(data.user.id, {
      displayName,
      handle,
      ageBand: payload.ageBand,
    });
    if (!ensured.ok) {
      return { ok: false, error: ensured.error };
    }

    const state = await this.hydrate(data.user.id);
    return state ? { ok: true, state } : { ok: false, error: 'Could not load profile after signup.' };
  },

  async ensureProfileFromSession(
    userId: string,
    fallback?: { displayName: string; handle: string; ageBand: Exclude<AgeBand, 'under_13'> },
  ): Promise<{ ok: boolean; error?: string }> {
    const sb = getSupabaseClient();
    if (!sb) return { ok: false, error: 'Supabase is not configured in this build.' };

    const { data: existing } = await sb
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle();
    if (existing) return { ok: true };

    const { data: userRes } = await sb.auth.getUser();
    const meta = (userRes.user?.user_metadata ?? {}) as Record<string, unknown>;
    const rawEmailHandle = userRes.user?.email?.split('@')[0] || `spark${userId.slice(0, 6)}`;
    const handleCandidate =
      fallback?.handle || (typeof meta.handle === 'string' ? meta.handle : rawEmailHandle);
    const handle = normalizeHandle(handleCandidate).slice(0, 24) || `spark${userId.slice(0, 6)}`;
    const displayName = sanitizeText(
      fallback?.displayName || (typeof meta.display_name === 'string' ? meta.display_name : handle),
      MAX_NAME_LENGTH,
    );
    const rawAgeBand = fallback?.ageBand || meta.age_band;
    const ageBand: Exclude<AgeBand, 'under_13'> =
      rawAgeBand === 'teen_13_15' || rawAgeBand === 'teen_16_17' || rawAgeBand === 'adult_18_plus'
        ? rawAgeBand
        : 'teen_16_17';
    const defaults = defaultSettingsForAgeBand(ageBand);

    const { error: profileErr } = await sb.from('profiles').upsert({
      id: userId,
      display_name: displayName.length >= 2 ? displayName : 'Sparzi Member',
      handle: handle.length >= 3 ? handle : `u${userId.slice(0, 7)}`,
      bio: 'Joined Sparzi! Sharing positive sparks.',
      initials: computeInitials(displayName),
      avatar_color: '#16A34A',
      interests: ['Community', 'Design'],
      age_band: ageBand,
    });
    if (profileErr) return { ok: false, error: profileErr.message };

    await sb.from('user_settings').upsert({
      user_id: userId,
      private_profile: defaults.privateProfile,
      dm_policy: defaults.dmPolicy,
      content_filter: defaults.contentFilter,
      restrict_unknown_mentions: defaults.restrictUnknownMentions,
      hide_online_status: defaults.hideOnlineStatus,
      screen_time_reminder_mins: defaults.screenTimeReminderMins,
      reduced_motion: defaults.reducedMotion,
      high_contrast_boost: defaults.highContrastBoost,
      captions_always_on: defaults.captionsAlwaysOn,
      youth_safety_mode: defaults.youthSafetyMode,
      audio_muted_by_default: defaults.audioMutedByDefault,
    });
    return { ok: true };
  },

  async signIn(
    handleOrEmail: string,
    password: string,
  ): Promise<{ ok: boolean; state?: AppState; error?: string }> {
    const sb = getSupabaseClient();
    if (!sb) return { ok: false, error: 'Supabase is not configured in this build.' };

    const { data, error } = await sb.auth.signInWithPassword({
      email: toAuthEmail(handleOrEmail),
      password,
    });
    if (error || !data.user) {
      return { ok: false, error: error?.message || 'Invalid credentials.' };
    }
    const ensured = await this.ensureProfileFromSession(data.user.id);
    if (!ensured.ok) {
      return { ok: false, error: ensured.error };
    }
    const state = await this.hydrate(data.user.id);
    return state ? { ok: true, state } : { ok: false, error: 'Could not load Sparzi profile.' };
  },

  async signOut(): Promise<void> {
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
  },

  async hydrate(userId: string): Promise<AppState | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;

    const [
      profilesRes,
      settingsRes,
      circlesRes,
      membershipsRes,
      postsRes,
      likesRes,
      resparksRes,
      savesRes,
      commentsRes,
      blocksRes,
      mutesRes,
    ] = await Promise.all([
      sb.from('profiles').select('*'),
      sb.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
      sb.from('circles').select('*'),
      sb.from('circle_memberships').select('circle_id,user_id'),
      sb.from('posts').select('*').order('created_at', { ascending: false }).limit(80),
      sb.from('post_likes').select('post_id,user_id'),
      sb.from('post_resparks').select('post_id,user_id'),
      sb.from('post_saves').select('post_id,user_id').eq('user_id', userId),
      sb.from('post_comments').select('*').order('created_at', { ascending: true }),
      sb.from('blocks').select('blocked_id').eq('blocker_id', userId),
      sb.from('mutes').select('muted_id').eq('muter_id', userId),
    ]);

    const base = createSeedState();
    const profileMap = new Map<string, ProfileRow>();
    for (const row of (profilesRes.data ?? []) as ProfileRow[]) {
      profileMap.set(row.id, row);
    }

    const me = profileMap.get(userId);
    if (!me) return null;

    const memberCounts = new Map<string, number>();
    const myCircles = new Set<string>();
    for (const m of (membershipsRes.data ?? []) as { circle_id: string; user_id: string }[]) {
      memberCounts.set(m.circle_id, (memberCounts.get(m.circle_id) ?? 0) + 1);
      if (m.user_id === userId) myCircles.add(m.circle_id);
    }

    const circleRows = (circlesRes.data ?? []) as CircleRow[];
    const circles: SparziCircle[] = circleRows.length
      ? circleRows.map((c) => ({
          id: c.id,
          name: c.name,
          category: c.category,
          description: c.description,
          memberCount: memberCounts.get(c.id) ?? 0,
          isJoined: myCircles.has(c.id),
          isYouthSafeModerated: c.is_youth_safe_moderated,
          accentTone: c.accent_tone || 'orbital',
          rules: c.rules ?? [],
          channels: c.channels ?? [],
        }))
      : base.circles;
    const circleNames = new Map(circles.map((c) => [c.id, c.name]));

    const likeRows = (likesRes.data ?? []) as { post_id: string; user_id: string }[];
    const resparkRows = (resparksRes.data ?? []) as { post_id: string; user_id: string }[];
    const savedSet = new Set(((savesRes.data ?? []) as { post_id: string }[]).map((s) => s.post_id));
    const commentRows = (commentsRes.data ?? []) as CommentRow[];

    const posts: FeedPost[] = ((postsRes.data ?? []) as PostRow[]).map((p) => {
      const author = profileMap.get(p.author_id);
      const pLikes = likeRows.filter((l) => l.post_id === p.id);
      const pResparks = resparkRows.filter((r) => r.post_id === p.id);
      const pComments = commentRows
        .filter((c) => c.post_id === p.id)
        .map((c) => {
          const ca = profileMap.get(c.author_id);
          return {
            id: c.id,
            authorId: c.author_id,
            authorName: ca?.display_name ?? 'Sparzi Member',
            authorHandle: ca?.handle ?? 'member',
            body: c.body,
            createdAtLabel: relativeTime(c.created_at),
          };
        });
      return {
        id: p.id,
        authorId: p.author_id,
        authorName: author?.display_name ?? 'Sparzi Member',
        authorHandle: author?.handle ?? 'member',
        authorInitials: author?.initials ?? 'SP',
        authorColor: author?.avatar_color ?? '#16A34A',
        circleId: p.circle_id ?? undefined,
        circleName: p.circle_id ? circleNames.get(p.circle_id) : undefined,
        body: p.body,
        tags: p.tags ?? [],
        mediaTone: p.media_tone ?? undefined,
        mediaLabel: p.media_label ?? undefined,
        audience: p.audience,
        createdAtLabel: relativeTime(p.created_at),
        likesCount: pLikes.length,
        likedByMe: pLikes.some((l) => l.user_id === userId),
        resparkCount: pResparks.length,
        resparkedByMe: pResparks.some((r) => r.user_id === userId),
        savedByMe: savedSet.has(p.id),
        comments: pComments,
        isUserCreated: p.author_id === userId,
      };
    });

    const sr = settingsRes.data as SettingsRow | null;
    const settings: PrivacySettings = sr
      ? {
          privateProfile: sr.private_profile,
          dmPolicy: sr.dm_policy,
          contentFilter: sr.content_filter,
          restrictUnknownMentions: sr.restrict_unknown_mentions,
          hideOnlineStatus: sr.hide_online_status,
          screenTimeReminderMins: sr.screen_time_reminder_mins,
          reducedMotion: sr.reduced_motion,
          highContrastBoost: sr.high_contrast_boost,
          captionsAlwaysOn: sr.captions_always_on,
          youthSafetyMode: sr.youth_safety_mode,
          audioMutedByDefault: sr.audio_muted_by_default,
        }
      : defaultSettingsForAgeBand(me.age_band);

    const currentUser: UserProfile = {
      id: me.id,
      displayName: me.display_name,
      handle: me.handle,
      bio: me.bio,
      initials: me.initials,
      avatarColor: me.avatar_color,
      locationLabel: 'Sparzi Live Cloud · Supabase',
      interests: me.interests ?? ['Community', 'Design'],
      ageBand: me.age_band,
      followersCount: 0,
      followingCount: 0,
      sparksCount: posts.filter((p) => p.authorId === userId).length,
      pinnedPostId: me.pinned_post_id ?? undefined,
      isDemoAccount: false,
    };

    return {
      ...base,
      isAuthenticated: true,
      currentUser,
      posts,
      circles,
      settings,
      blockedUserIds: ((blocksRes.data ?? []) as { blocked_id: string }[]).map((b) => b.blocked_id),
      mutedUserIds: ((mutesRes.data ?? []) as { muted_id: string }[]).map((m) => m.muted_id),
      activeScreen: 'home',
      activeTab: 'home',
      toastText: null,
    };
  },

  async createPost(userId: string, payload: CreatePostPayload): Promise<AppState | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const { error } = await sb.from('posts').insert({
      author_id: userId,
      circle_id: payload.circleId ?? null,
      body: sanitizeText(payload.body, MAX_POST_LENGTH),
      tags: payload.tags ?? [],
      media_tone: payload.mediaTone ?? null,
      media_label: payload.mediaTone ? payload.mediaLabel ?? 'Sparzi Artwork' : null,
      audience: payload.audience,
      poll_question: payload.pollQuestion ?? null,
    });
    if (error) throw new Error(error.message);
    return this.hydrate(userId);
  },

  async togglePostTable(
    table: 'post_likes' | 'post_resparks' | 'post_saves',
    userId: string,
    postId: string,
  ): Promise<AppState | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const { data } = await sb
      .from(table)
      .select('post_id')
      .eq('post_id', postId)
      .eq('user_id', userId)
      .maybeSingle();
    if (data) {
      await sb.from(table).delete().eq('post_id', postId).eq('user_id', userId);
    } else {
      await sb.from(table).insert({ post_id: postId, user_id: userId });
    }
    return this.hydrate(userId);
  },

  async addComment(userId: string, postId: string, body: string): Promise<AppState | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    await sb.from('post_comments').insert({
      post_id: postId,
      author_id: userId,
      body: sanitizeText(body, 280),
    });
    return this.hydrate(userId);
  },

  async toggleCircleJoin(userId: string, circleId: string): Promise<AppState | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const { data } = await sb
      .from('circle_memberships')
      .select('circle_id')
      .eq('circle_id', circleId)
      .eq('user_id', userId)
      .maybeSingle();
    if (data) {
      await sb.from('circle_memberships').delete().eq('circle_id', circleId).eq('user_id', userId);
    } else {
      await sb.from('circle_memberships').insert({ circle_id: circleId, user_id: userId });
    }
    return this.hydrate(userId);
  },

  async updateSettings(userId: string, patch: Partial<PrivacySettings>): Promise<AppState | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.privateProfile !== undefined) row.private_profile = patch.privateProfile;
    if (patch.dmPolicy !== undefined) row.dm_policy = patch.dmPolicy;
    if (patch.contentFilter !== undefined) row.content_filter = patch.contentFilter;
    if (patch.restrictUnknownMentions !== undefined) row.restrict_unknown_mentions = patch.restrictUnknownMentions;
    if (patch.hideOnlineStatus !== undefined) row.hide_online_status = patch.hideOnlineStatus;
    if (patch.screenTimeReminderMins !== undefined) row.screen_time_reminder_mins = patch.screenTimeReminderMins;
    if (patch.reducedMotion !== undefined) row.reduced_motion = patch.reducedMotion;
    if (patch.highContrastBoost !== undefined) row.high_contrast_boost = patch.highContrastBoost;
    if (patch.captionsAlwaysOn !== undefined) row.captions_always_on = patch.captionsAlwaysOn;
    if (patch.youthSafetyMode !== undefined) row.youth_safety_mode = patch.youthSafetyMode;
    if (patch.audioMutedByDefault !== undefined) row.audio_muted_by_default = patch.audioMutedByDefault;
    await sb.from('user_settings').update(row).eq('user_id', userId);
    return this.hydrate(userId);
  },

  async updateProfile(
    userId: string,
    patch: { displayName?: string; bio?: string; interests?: string[] },
  ): Promise<AppState | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    const row: Record<string, unknown> = {};
    if (patch.displayName) {
      const cleanName = sanitizeText(patch.displayName, MAX_NAME_LENGTH);
      row.display_name = cleanName;
      row.initials = computeInitials(cleanName);
    }
    if (patch.bio !== undefined) row.bio = sanitizeText(patch.bio, MAX_BIO_LENGTH);
    if (patch.interests) row.interests = patch.interests;
    await sb.from('profiles').update(row).eq('id', userId);
    return this.hydrate(userId);
  },

  async submitReport(
    userId: string,
    targetType: SafetyReport['targetType'],
    targetId: string,
    targetLabel: string,
    reason: string,
  ): Promise<AppState | null> {
    const sb = getSupabaseClient();
    if (!sb) return null;
    await sb.from('safety_reports').insert({
      reporter_id: userId,
      target_type: targetType,
      target_id: targetId,
      target_label: sanitizeText(targetLabel, 60),
      reason: sanitizeText(reason, 120),
    });
    return this.hydrate(userId);
  },
};
