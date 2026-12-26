import { DEMO_PERSONAS, createSeedState } from '../data/seed.ts';
import type {
  AppState,
  CreatePostPayload,
  FeedPost,
  RegistrationPayload,
  SafetyReport,
} from '../types/domain.ts';
import { generateDmBotReply } from '../utils/demoBots.ts';
import {
  MAX_BIO_LENGTH,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_POST_LENGTH,
  canDmUser,
  checkMessageSafety,
  computeInitials,
  defaultSettingsForAgeBand,
  normalizeHandle,
  sanitizeText,
  validateMessageBody,
  validatePoll,
  validatePostBody,
  validateRegistration,
} from '../utils/safety.ts';

/**
 * Supabase-ready repository contract.
 * Currently backed by local in-memory simulation only (zero network / zero PII).
 */
export interface SparziRepository {
  readonly mode: 'demo_local' | 'supabase_live';
  bootstrap(): AppState;
  registerDemo(state: AppState, payload: RegistrationPayload): { state: AppState; error?: string };
  loginDemo(state: AppState, personaId: string): { state: AppState; error?: string };
  publishPost(state: AppState, payload: CreatePostPayload): { state: AppState; error?: string };
  votePoll(state: AppState, postId: string, optionId: string): AppState;
  togglePostLike(state: AppState, postId: string): AppState;
  togglePostRespark(state: AppState, postId: string): AppState;
  togglePostSave(state: AppState, postId: string): AppState;
  pinPost(state: AppState, postId: string): AppState;
  addComment(state: AppState, postId: string, body: string): { state: AppState; error?: string };
  markStorySeen(state: AppState, storyId: string): AppState;
  toggleCircleJoin(state: AppState, circleId: string): AppState;
  toggleWatchLike(state: AppState, watchId: string): AppState;
  toggleWatchSave(state: AppState, watchId: string): AppState;
  toggleWatchFollow(state: AppState, watchId: string): AppState;
  sendMessage(state: AppState, convId: string, body: string): { state: AppState; error?: string };
  appendSimulatedReply(state: AppState, convId: string): AppState;
  toggleMessageReaction(state: AppState, convId: string, msgId: string, emoji: string): AppState;
  updateProfile(state: AppState, patch: { displayName?: string; bio?: string; interests?: string[] }): AppState;
  submitReport(
    state: AppState,
    targetType: SafetyReport['targetType'],
    targetId: string,
    targetLabel: string,
    reason: string,
  ): AppState;
  exportDemoSummary(state: AppState): string;
}

export const localDemoRepository: SparziRepository = {
  mode: 'demo_local',

  bootstrap(): AppState {
    return createSeedState();
  },

  registerDemo(state, payload) {
    const check = validateRegistration(payload);
    if (!check.valid || payload.ageBand === 'under_13') {
      return { state, error: check.error };
    }
    const displayName = sanitizeText(payload.displayName, MAX_NAME_LENGTH);
    const handle = normalizeHandle(payload.handle);
    return {
      state: {
        ...state,
        isAuthenticated: true,
        currentUser: {
          id: `demo-${Date.now()}`,
          displayName,
          handle,
          bio: 'Exploring Sparzi 2.0 in Demo Mode. Sharing positive sparks.',
          initials: computeInitials(displayName),
          avatarColor: '#16A34A',
          locationLabel: 'Local Preview Only',
          interests: ['Community', 'Design', 'Safety'],
          ageBand: payload.ageBand,
          followersCount: 1,
          followingCount: 3,
          sparksCount: 0,
          isDemoAccount: true,
        },
        settings: defaultSettingsForAgeBand(payload.ageBand),
        activeTab: 'home',
        activeScreen: 'home',
        toastText: 'Demo account created locally — no real data saved.',
      },
    };
  },

  loginDemo(state, personaId) {
    const persona = DEMO_PERSONAS.find((p) => p.id === personaId);
    if (!persona) {
      return { state, error: 'Demo persona not found.' };
    }
    return {
      state: {
        ...state,
        isAuthenticated: true,
        currentUser: { ...persona, interests: [...persona.interests] },
        settings: defaultSettingsForAgeBand(persona.ageBand),
        activeTab: 'home',
        activeScreen: 'home',
        toastText: `Signed in as ${persona.displayName} (fictional demo account).`,
      },
    };
  },

  publishPost(state, payload) {
    if (!state.currentUser) {
      return { state, error: 'Sign in to a demo persona first.' };
    }
    const hasMedia = Boolean(payload.media?.uri);
    const trimmedBody = payload.body.trim();
    if (!hasMedia || trimmedBody.length > 0) {
      const bodyCheck = validatePostBody(payload.body);
      if (!bodyCheck.valid) return { state, error: bodyCheck.error };
    }

    const pollCheck = validatePoll(payload.pollQuestion, payload.pollOptions);
    if (!pollCheck.valid) return { state, error: pollCheck.error };

    const circle = payload.circleId
      ? state.circles.find((c) => c.id === payload.circleId)
      : undefined;

    const cleanOptions = (payload.pollOptions ?? [])
      .map((o) => sanitizeText(o, 48))
      .filter(Boolean);

    const media = payload.media?.uri
      ? {
          ...payload.media,
          altText: payload.media.altText
            ? sanitizeText(payload.media.altText, 140)
            : undefined,
        }
      : undefined;

    const post: FeedPost = {
      id: `post-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      authorId: state.currentUser.id,
      authorName: state.currentUser.displayName,
      authorHandle: state.currentUser.handle,
      authorInitials: state.currentUser.initials,
      authorColor: state.currentUser.avatarColor,
      circleId: circle?.id,
      circleName: circle?.name,
      body: trimmedBody
        ? sanitizeText(payload.body, MAX_POST_LENGTH)
        : media?.type === 'video'
          ? 'Shared a demo video.'
          : 'Shared a demo photo.',
      tags: payload.tags ?? [],
      mediaTone: media ? undefined : payload.mediaTone,
      mediaLabel: media
        ? undefined
        : payload.mediaTone
          ? (payload.mediaLabel ?? 'Simulated Artwork')
          : undefined,
      media,
      poll:
        payload.pollQuestion && cleanOptions.length >= 2
          ? {
              question: sanitizeText(payload.pollQuestion, 120),
              options: cleanOptions.map((label, idx) => ({
                id: `opt-${idx}-${Date.now()}`,
                label,
                votes: 0,
              })),
            }
          : undefined,
      audience: payload.audience,
      createdAtLabel: 'Just now',
      likesCount: 0,
      likedByMe: false,
      resparkCount: 0,
      resparkedByMe: false,
      savedByMe: false,
      comments: [],
      isUserCreated: true,
    };

    return {
      state: {
        ...state,
        posts: [post, ...state.posts],
        currentUser: {
          ...state.currentUser,
          sparksCount: state.currentUser.sparksCount + 1,
        },
        notifications: [
          {
            id: `nt-${Date.now()}`,
            category: 'circle',
            group: 'Today',
            title: 'Spark published locally',
            body: 'Visible only inside your Sparzi 2.0 demo feed.',
            createdAtLabel: 'Just now',
            read: false,
            targetScreen: 'home',
          },
          ...state.notifications,
        ],
        activeTab: 'home',
        activeScreen: 'home',
        toastText: 'Spark published to your local demo feed!',
      },
    };
  },

  votePoll(state, postId, optionId) {
    return {
      ...state,
      posts: state.posts.map((post) => {
        if (post.id !== postId || !post.poll) return post;
        const previous = post.poll.votedOptionId;
        if (previous === optionId) return post;
        return {
          ...post,
          poll: {
            ...post.poll,
            votedOptionId: optionId,
            options: post.poll.options.map((opt) => {
              if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
              if (opt.id === previous) return { ...opt, votes: Math.max(0, opt.votes - 1) };
              return opt;
            }),
          },
        };
      }),
      toastText: 'Poll vote saved locally (simulated).',
    };
  },

  togglePostLike(state, postId) {
    return {
      ...state,
      posts: state.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likesCount: Math.max(0, p.likesCount + (p.likedByMe ? -1 : 1)),
            }
          : p,
      ),
    };
  },

  togglePostRespark(state, postId) {
    return {
      ...state,
      posts: state.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              resparkedByMe: !p.resparkedByMe,
              resparkCount: Math.max(0, p.resparkCount + (p.resparkedByMe ? -1 : 1)),
            }
          : p,
      ),
      toastText: 'Updated Re-Spark state (demo).',
    };
  },

  togglePostSave(state, postId) {
    return {
      ...state,
      posts: state.posts.map((p) => (p.id === postId ? { ...p, savedByMe: !p.savedByMe } : p)),
      toastText: 'Updated saved sparks.',
    };
  },

  pinPost(state, postId) {
    if (!state.currentUser) return state;
    return {
      ...state,
      currentUser: { ...state.currentUser, pinnedPostId: postId },
      toastText: 'Pinned spark to My Space.',
    };
  },

  addComment(state, postId, body) {
    if (!state.currentUser) return { state, error: 'Sign in first.' };
    const check = validateMessageBody(body);
    if (!check.valid) return { state, error: check.error };
    const safetyErr = checkMessageSafety(body);
    if (safetyErr) return { state, error: safetyErr };
    const user = state.currentUser;
    const clean = sanitizeText(body, 280);
    return {
      state: {
        ...state,
        posts: state.posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: `cm-${Date.now()}`,
                    authorId: user.id,
                    authorName: user.displayName,
                    authorHandle: user.handle,
                    body: clean,
                    createdAtLabel: 'Just now',
                  },
                ],
              }
            : p,
        ),
        toastText: 'Reply added (simulated).',
      },
    };
  },

  markStorySeen(state, storyId) {
    return {
      ...state,
      stories: state.stories.map((s) => (s.id === storyId ? { ...s, seen: true } : s)),
    };
  },

  toggleCircleJoin(state, circleId) {
    const target = state.circles.find((c) => c.id === circleId);
    const nextJoined = target ? !target.isJoined : false;
    return {
      ...state,
      circles: state.circles.map((c) =>
        c.id === circleId
          ? {
              ...c,
              isJoined: !c.isJoined,
              memberCount: Math.max(0, c.memberCount + (c.isJoined ? -1 : 1)),
            }
          : c,
      ),
      toastText: target
        ? `${nextJoined ? 'Joined' : 'Left'} ${target.name} (demo).`
        : state.toastText,
    };
  },

  toggleWatchLike(state, watchId) {
    return {
      ...state,
      watchItems: state.watchItems.map((w) =>
        w.id === watchId
          ? {
              ...w,
              likedByMe: !w.likedByMe,
              likesCount: Math.max(0, w.likesCount + (w.likedByMe ? -1 : 1)),
            }
          : w,
      ),
    };
  },

  toggleWatchSave(state, watchId) {
    return {
      ...state,
      watchItems: state.watchItems.map((w) =>
        w.id === watchId ? { ...w, savedByMe: !w.savedByMe } : w,
      ),
    };
  },

  toggleWatchFollow(state, watchId) {
    const item = state.watchItems.find((w) => w.id === watchId);
    return {
      ...state,
      watchItems: state.watchItems.map((w) =>
        w.id === watchId ? { ...w, followingCreator: !w.followingCreator } : w,
      ),
      toastText: item
        ? `${item.followingCreator ? 'Unfollowed' : 'Following'} ${item.creatorName} (demo).`
        : state.toastText,
    };
  },

  sendMessage(state, convId, body) {
    if (!state.currentUser) return { state, error: 'Sign in first.' };
    const targetConv = state.conversations.find((cv) => cv.id === convId);
    if (targetConv) {
      const dmCheck = canDmUser(
        state.settings,
        state.blockedUserIds,
        state.friendIds,
        targetConv.participantId,
        targetConv.participantName,
      );
      if (!dmCheck.allowed) return { state, error: dmCheck.reason };
    }
    const check = validateMessageBody(body);
    if (!check.valid) return { state, error: check.error };
    const safetyErr = checkMessageSafety(body);
    if (safetyErr) return { state, error: safetyErr };
    const clean = sanitizeText(body, MAX_MESSAGE_LENGTH);
    return {
      state: {
        ...state,
        conversations: state.conversations.map((cv) =>
          cv.id === convId
            ? {
                ...cv,
                unreadCount: 0,
                lastMessagePreview: clean,
                lastUpdatedLabel: 'Just now',
                messages: [
                  ...cv.messages,
                  {
                    id: `m-${Date.now()}`,
                    conversationId: convId,
                    senderId: state.currentUser!.id,
                    body: clean,
                    createdAtLabel: 'Just now',
                    status: 'sent',
                    reactions: [],
                  },
                ],
              }
            : cv,
        ),
      },
    };
  },

  appendSimulatedReply(state, convId) {
    const conv = state.conversations.find((cv) => cv.id === convId);
    const lastUserMsg = conv?.messages.at(-1)?.body ?? '';
    const replyText = generateDmBotReply(lastUserMsg, conv?.participantName ?? 'Sparzi Bot');
    return {
      ...state,
      conversations: state.conversations.map((cv) =>
        cv.id === convId
          ? {
              ...cv,
              lastMessagePreview: replyText,
              lastUpdatedLabel: 'Just now',
              messages: [
                ...cv.messages,
                {
                  id: `mr-${Date.now()}`,
                  conversationId: convId,
                  senderId: cv.participantId,
                  body: replyText,
                  createdAtLabel: 'Just now',
                  status: 'simulated_reply',
                  reactions: [],
                },
              ],
            }
          : cv,
      ),
    };
  },

  toggleMessageReaction(state, convId, msgId, emoji) {
    return {
      ...state,
      conversations: state.conversations.map((cv) =>
        cv.id !== convId
          ? cv
          : {
              ...cv,
              messages: cv.messages.map((m) => {
                if (m.id !== msgId) return m;
                const existing = m.reactions.find((r) => r.emoji === emoji);
                if (!existing) {
                  return {
                    ...m,
                    reactions: [...m.reactions, { emoji, count: 1, reactedByMe: true }],
                  };
                }
                const next = existing.reactedByMe
                  ? m.reactions
                      .map((r) =>
                        r.emoji === emoji ? { ...r, count: r.count - 1, reactedByMe: false } : r,
                      )
                      .filter((r) => r.count > 0)
                  : m.reactions.map((r) =>
                      r.emoji === emoji ? { ...r, count: r.count + 1, reactedByMe: true } : r,
                    );
                return { ...m, reactions: next };
              }),
            },
      ),
    };
  },

  updateProfile(state, patch) {
    if (!state.currentUser) return state;
    const displayName = patch.displayName
      ? sanitizeText(patch.displayName, MAX_NAME_LENGTH) || state.currentUser.displayName
      : state.currentUser.displayName;
    const bio =
      patch.bio !== undefined ? sanitizeText(patch.bio, MAX_BIO_LENGTH) : state.currentUser.bio;
    return {
      ...state,
      currentUser: {
        ...state.currentUser,
        displayName,
        initials: computeInitials(displayName),
        bio,
        interests: patch.interests ?? state.currentUser.interests,
      },
      toastText: 'Profile updated locally.',
    };
  },

  submitReport(state, targetType, targetId, targetLabel, reason) {
    const report: SafetyReport = {
      id: `rep-${Date.now()}`,
      targetType,
      targetId,
      targetLabel: sanitizeText(targetLabel, 60),
      reason: sanitizeText(reason, 120) || 'Community guideline review',
      createdAtIso: new Date().toISOString(),
      simulated: true,
    };
    return {
      ...state,
      reports: [report, ...state.reports],
      notifications: [
        {
          id: `nt-rep-${Date.now()}`,
          category: 'safety',
          group: 'Today',
          title: 'Safety report queued (Simulated)',
          body: `Logged for “${report.reason}” on ${report.targetLabel}.`,
          createdAtLabel: 'Just now',
          read: false,
          targetScreen: 'settings',
        },
        ...state.notifications,
      ],
      toastText: 'Safety report recorded locally (simulated moderation).',
    };
  },

  exportDemoSummary(state) {
    return JSON.stringify(
      {
        mode: 'demo_local_only',
        exportedAt: new Date().toISOString(),
        userHandle: state.currentUser?.handle ?? null,
        sparksCount: state.posts.filter((p) => p.isUserCreated).length,
        joinedCircles: state.circles.filter((c) => c.isJoined).map((c) => c.name),
        settings: state.settings,
        blockedCount: state.blockedUserIds.length,
        reportsCount: state.reports.length,
      },
      null,
      2,
    );
  },
};
