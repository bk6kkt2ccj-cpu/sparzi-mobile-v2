import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import { generateDemoPostBatch } from '../data/demoFeedGenerator.ts';
import { findDemoDirectoryProfile } from '../data/demoUsers.ts';
import { getPalette, type SparziPalette } from '../design/tokens.ts';
import { localDemoRepository } from '../services/api.ts';
import { getStoredToken, setStoredToken, sparziApi } from '../services/httpClient.ts';
import { isSupabaseConfigured } from '../services/supabaseClient.ts';
import { supabaseRepository } from '../services/supabaseRepository.ts';
import { THEME_VERSION } from '../data/seed.ts';
import {
  DEMO_BOT_POOL,
  generateCommentBotReply,
  generatePostBotReply,
  makeBotComment,
  pickDemoBots,
} from '../utils/demoBots.ts';
import { sanitizeMediaForStorage } from '../utils/mediaPicker.ts';
import { canDmUser } from '../utils/safety.ts';
import type {
  AppScreen,
  AppState,
  CreatePostPayload,
  PostComment,
  PrivacySettings,
  RegistrationPayload,
  SafetyReport,
  TabScreen,
} from '../types/domain.ts';

export type BackendMode = 'checking' | 'supabase' | 'live_api' | 'local_demo';

type Action =
  | { type: 'HYDRATE'; snapshot: AppState; toast?: string }
  | { type: 'NAVIGATE'; screen: AppScreen }
  | { type: 'BACK_FROM_OVERLAY' }
  | { type: 'OPEN_CONVERSATION'; id: string | null }
  | { type: 'OPEN_CIRCLE'; id: string | null }
  | { type: 'OPEN_PROFILE'; userId: string }
  | { type: 'TOGGLE_FRIEND'; userId: string }
  | { type: 'DECLINE_FRIEND'; userId: string }
  | { type: 'START_DM'; userId: string }
  | { type: 'REGISTER'; payload: RegistrationPayload }
  | { type: 'LOGIN'; personaId: string }
  | { type: 'LOGOUT' }
  | { type: 'PUBLISH_POST'; payload: CreatePostPayload }
  | { type: 'LOAD_MORE_DEMO_POSTS'; count?: number }
  | { type: 'VOTE_POLL'; postId: string; optionId: string }
  | { type: 'TOGGLE_LIKE'; postId: string }
  | { type: 'TOGGLE_RESPARK'; postId: string }
  | { type: 'TOGGLE_SAVE'; postId: string }
  | { type: 'PIN_POST'; postId: string }
  | { type: 'ADD_COMMENT'; postId: string; body: string }
  | { type: 'MARK_STORY_SEEN'; storyId: string }
  | { type: 'TOGGLE_CIRCLE_JOIN'; circleId: string }
  | { type: 'TOGGLE_WATCH_LIKE'; watchId: string }
  | { type: 'TOGGLE_WATCH_SAVE'; watchId: string }
  | { type: 'TOGGLE_WATCH_FOLLOW'; watchId: string }
  | { type: 'SEND_MESSAGE'; convId: string; body: string }
  | { type: 'SIM_REPLY'; convId: string }
  | { type: 'BOT_POST_REACT'; postId: string; comment: PostComment; addLike?: boolean; notifTitle: string; notifBody: string }
  | { type: 'BOT_COMMENT_REPLY'; postId: string; comment: PostComment; notifTitle: string; notifBody: string }
  | { type: 'REACT_MESSAGE'; convId: string; msgId: string; emoji: string }
  | { type: 'MARK_NOTIF_READ'; id: string }
  | { type: 'MARK_ALL_NOTIFS_READ' }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<PrivacySettings> }
  | { type: 'UPDATE_PROFILE'; patch: { displayName?: string; bio?: string; interests?: string[] } }
  | { type: 'BLOCK_USER'; userId: string }
  | { type: 'UNBLOCK_USER'; userId: string }
  | { type: 'MUTE_USER'; userId: string }
  | { type: 'UNMUTE_USER'; userId: string }
  | { type: 'REPORT'; targetType: SafetyReport['targetType']; targetId: string; targetLabel: string; reason: string }
  | { type: 'TOAST'; text: string | null }
  | { type: 'RESET_DEMO' };

const TABS: TabScreen[] = ['home', 'watch', 'create', 'circles', 'my_space'];

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'HYDRATE':
      return {
        ...action.snapshot,
        activeScreen: state.isAuthenticated ? state.activeScreen : action.snapshot.activeScreen,
        activeTab: state.isAuthenticated ? state.activeTab : action.snapshot.activeTab,
        selectedConversationId: state.selectedConversationId,
        selectedCircleId: state.selectedCircleId,
        toastText: action.toast !== undefined ? action.toast : state.toastText,
      };
    case 'NAVIGATE':
      return {
        ...state,
        activeScreen: action.screen,
        activeTab: TABS.includes(action.screen as TabScreen)
          ? (action.screen as TabScreen)
          : state.activeTab,
        selectedConversationId: action.screen === 'messages' ? state.selectedConversationId : null,
        selectedCircleId: action.screen === 'circles' ? state.selectedCircleId : null,
      };
    case 'BACK_FROM_OVERLAY':
      return {
        ...state,
        activeScreen: state.activeTab,
        selectedConversationId: null,
      };
    case 'OPEN_CONVERSATION':
      return {
        ...state,
        selectedConversationId: action.id,
        conversations: action.id
          ? state.conversations.map((cv) =>
              cv.id === action.id ? { ...cv, unreadCount: 0 } : cv,
            )
          : state.conversations,
      };
    case 'OPEN_CIRCLE':
      return { ...state, selectedCircleId: action.id };
    case 'OPEN_PROFILE': {
      if (state.currentUser && action.userId === state.currentUser.id) {
        return { ...state, activeScreen: 'my_space', activeTab: 'my_space', selectedProfileId: null };
      }
      return { ...state, selectedProfileId: action.userId, activeScreen: 'user_profile' };
    }
    case 'TOGGLE_FRIEND': {
      if (state.currentUser && action.userId === state.currentUser.id) return state;
      const profile = findDemoDirectoryProfile(action.userId);
      const name = profile?.displayName ?? 'this member';
      const isAlreadyFriend = state.friendIds.includes(action.userId);
      const wasIncoming = state.incomingFriendIds.includes(action.userId);
      if (isAlreadyFriend) {
        return {
          ...state,
          friendIds: state.friendIds.filter((id) => id !== action.userId),
          conversations: state.conversations.map((cv) =>
            cv.participantId === action.userId ? { ...cv, relationship: 'Circle Member' } : cv,
          ),
          toastText: `Removed ${name} from friends (demo).`,
        };
      }
      return {
        ...state,
        friendIds: [...state.friendIds, action.userId],
        incomingFriendIds: state.incomingFriendIds.filter((id) => id !== action.userId),
        blockedUserIds: state.blockedUserIds.filter((id) => id !== action.userId),
        conversations: state.conversations.map((cv) =>
          cv.participantId === action.userId ? { ...cv, relationship: 'Friend' } : cv,
        ),
        toastText: wasIncoming
          ? `Accepted ${name}'s friend request (demo)!`
          : `Added ${name} as a friend (demo)!`,
      };
    }
    case 'DECLINE_FRIEND': {
      const profile = findDemoDirectoryProfile(action.userId);
      return {
        ...state,
        incomingFriendIds: state.incomingFriendIds.filter((id) => id !== action.userId),
        toastText: `Declined ${profile?.displayName ?? 'friend'}'s request (demo).`,
      };
    }
    case 'START_DM': {
      const targetProfile = findDemoDirectoryProfile(action.userId);
      const dmCheck = canDmUser(
        state.settings,
        state.blockedUserIds,
        state.friendIds,
        action.userId,
        targetProfile?.displayName,
      );
      if (!dmCheck.allowed) {
        return { ...state, toastText: dmCheck.reason ?? 'Direct messages are restricted.' };
      }
      const existing = state.conversations.find((cv) => cv.participantId === action.userId);
      if (existing) {
        return {
          ...state,
          selectedConversationId: existing.id,
          activeScreen: 'messages',
          conversations: state.conversations.map((cv) =>
            cv.id === existing.id ? { ...cv, unreadCount: 0 } : cv,
          ),
        };
      }
      if (!targetProfile) return state;
      const profile = targetProfile;
      const newConvId = `conv-${profile.id}`;
      const isFriend = state.friendIds.includes(profile.id);
      return {
        ...state,
        conversations: [
          {
            id: newConvId,
            participantId: profile.id,
            participantName: profile.displayName,
            participantHandle: profile.handle,
            participantInitials: profile.initials,
            participantColor: profile.avatarColor,
            relationship: isFriend ? 'Friend' : 'Circle Member',
            onlineLabel: 'Active in demo',
            unreadCount: 0,
            lastMessagePreview: 'Say hello to start a demo conversation!',
            lastUpdatedLabel: 'Now',
            messages: [],
          },
          ...state.conversations,
        ],
        selectedConversationId: newConvId,
        activeScreen: 'messages',
      };
    }
    case 'REGISTER':
      return localDemoRepository.registerDemo(state, action.payload).state;
    case 'LOGIN':
      return localDemoRepository.loginDemo(state, action.personaId).state;
    case 'LOGOUT':
      return {
        ...state,
        isAuthenticated: false,
        currentUser: null,
        selectedConversationId: null,
        selectedCircleId: null,
        selectedProfileId: null,
        activeTab: 'home',
        activeScreen: 'welcome',
        toastText: 'Signed out.',
      };
    case 'PUBLISH_POST':
      return localDemoRepository.publishPost(state, action.payload).state;
    case 'LOAD_MORE_DEMO_POSTS': {
      const existingIds = new Set(state.posts.map((p) => p.id));
      const batch = generateDemoPostBatch(state.posts.length, action.count ?? 4, existingIds);
      return {
        ...state,
        posts: [...state.posts, ...batch],
      };
    }
    case 'VOTE_POLL':
      return localDemoRepository.votePoll(state, action.postId, action.optionId);
    case 'TOGGLE_LIKE':
      return localDemoRepository.togglePostLike(state, action.postId);
    case 'TOGGLE_RESPARK':
      return localDemoRepository.togglePostRespark(state, action.postId);
    case 'TOGGLE_SAVE':
      return localDemoRepository.togglePostSave(state, action.postId);
    case 'PIN_POST':
      return localDemoRepository.pinPost(state, action.postId);
    case 'ADD_COMMENT': {
      const res = localDemoRepository.addComment(state, action.postId, action.body);
      return res.error ? { ...res.state, toastText: res.error } : res.state;
    }
    case 'MARK_STORY_SEEN':
      return localDemoRepository.markStorySeen(state, action.storyId);
    case 'TOGGLE_CIRCLE_JOIN':
      return localDemoRepository.toggleCircleJoin(state, action.circleId);
    case 'TOGGLE_WATCH_LIKE':
      return localDemoRepository.toggleWatchLike(state, action.watchId);
    case 'TOGGLE_WATCH_SAVE':
      return localDemoRepository.toggleWatchSave(state, action.watchId);
    case 'TOGGLE_WATCH_FOLLOW':
      return localDemoRepository.toggleWatchFollow(state, action.watchId);
    case 'SEND_MESSAGE': {
      const res = localDemoRepository.sendMessage(state, action.convId, action.body);
      return res.error ? { ...res.state, toastText: res.error } : res.state;
    }
    case 'SIM_REPLY':
      return localDemoRepository.appendSimulatedReply(state, action.convId);
    case 'BOT_POST_REACT': {
      if (state.settings.autoBotReplies === false) return state;
      if (state.blockedUserIds.includes(action.comment.authorId) || state.mutedUserIds.includes(action.comment.authorId)) {
        return state;
      }
      const target = state.posts.find((p) => p.id === action.postId);
      if (!target) return state;
      if (target.comments.some((c) => c.id === action.comment.id)) return state;
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.postId
            ? {
                ...p,
                likesCount: p.likesCount + (action.addLike ? 1 : 0),
                comments: [...p.comments, action.comment],
              }
            : p,
        ),
        notifications: [
          {
            id: `nt-bot-${Date.now()}-${Math.floor(Math.random() * 999)}`,
            category: 'comment',
            group: 'Today',
            title: action.notifTitle,
            body: action.notifBody,
            createdAtLabel: 'Just now',
            read: false,
            targetScreen: 'home',
          },
          ...state.notifications,
        ],
      };
    }
    case 'BOT_COMMENT_REPLY': {
      if (state.settings.autoBotReplies === false) return state;
      if (state.blockedUserIds.includes(action.comment.authorId) || state.mutedUserIds.includes(action.comment.authorId)) {
        return state;
      }
      const target = state.posts.find((p) => p.id === action.postId);
      if (!target) return state;
      if (target.comments.some((c) => c.id === action.comment.id)) return state;
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.postId ? { ...p, comments: [...p.comments, action.comment] } : p,
        ),
        notifications: [
          {
            id: `nt-botr-${Date.now()}-${Math.floor(Math.random() * 999)}`,
            category: 'comment',
            group: 'Today',
            title: action.notifTitle,
            body: action.notifBody,
            createdAtLabel: 'Just now',
            read: false,
            targetScreen: 'home',
          },
          ...state.notifications,
        ],
      };
    }
    case 'REACT_MESSAGE':
      return localDemoRepository.toggleMessageReaction(state, action.convId, action.msgId, action.emoji);
    case 'MARK_NOTIF_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) =>
          n.id === action.id ? { ...n, read: true } : n,
        ),
      };
    case 'MARK_ALL_NOTIFS_READ':
      return {
        ...state,
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
        toastText: 'All notifications marked read.',
      };
    case 'UPDATE_SETTINGS':
      return {
        ...state,
        settings: { ...state.settings, ...action.patch },
        toastText: 'Privacy & accessibility preferences updated.',
      };
    case 'UPDATE_PROFILE':
      return localDemoRepository.updateProfile(state, action.patch);
    case 'BLOCK_USER':
      if (state.blockedUserIds.includes(action.userId)) return state;
      return {
        ...state,
        blockedUserIds: [...state.blockedUserIds, action.userId],
        selectedConversationId: null,
        toastText: 'Account blocked.',
      };
    case 'UNBLOCK_USER':
      return {
        ...state,
        blockedUserIds: state.blockedUserIds.filter((id) => id !== action.userId),
        toastText: 'Account unblocked.',
      };
    case 'MUTE_USER':
      if (state.mutedUserIds.includes(action.userId)) return state;
      return {
        ...state,
        mutedUserIds: [...state.mutedUserIds, action.userId],
        toastText: 'Account muted.',
      };
    case 'UNMUTE_USER':
      return {
        ...state,
        mutedUserIds: state.mutedUserIds.filter((id) => id !== action.userId),
        toastText: 'Account unmuted.',
      };
    case 'REPORT':
      return localDemoRepository.submitReport(
        state,
        action.targetType,
        action.targetId,
        action.targetLabel,
        action.reason,
      );
    case 'TOAST':
      return { ...state, toastText: action.text || null };
    case 'RESET_DEMO':
      return { ...localDemoRepository.bootstrap(), toastText: 'Local demo data reset.' };
  }
}

interface StoreContextValue {
  state: AppState;
  palette: SparziPalette;
  backendMode: BackendMode;
  authBusy: boolean;
  unreadMessagesCount: number;
  unreadNotificationsCount: number;
  dispatch: (action: Action) => void;
  navigate: (screen: AppScreen) => void;
  goBackFromOverlay: () => void;
  showToast: (text: string) => void;
  exportDemoJson: () => string;
  loginWithPassword: (handle: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerWithPassword: (
    payload: RegistrationPayload & { password: string },
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteAccount: () => Promise<void>;
}

const STATE_STORAGE_KEY = 'sparzi_app_state_v2';
const SYNC_CHANNEL_NAME = 'sparzi_demo_sync';
const TAB_ID = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function postSyncMessage(): void {
  try {
    if (typeof globalThis !== 'undefined' && 'BroadcastChannel' in globalThis) {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ source: TAB_ID, at: Date.now() });
      ch.close();
    }
  } catch {}
}

function loadPersistedState(): AppState {
  const base = localDemoRepository.bootstrap();
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis) || !globalThis.localStorage) {
      return base;
    }
    const raw = globalThis.localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const validAuth = Boolean(parsed.isAuthenticated && parsed.currentUser);
    const needsMigration = parsed.themeVersion !== THEME_VERSION;
    const upgradedUser =
      validAuth && parsed.currentUser
        ? parsed.currentUser.id === 'persona-devon' && parsed.currentUser.ageBand !== 'adult_18_plus'
          ? {
              ...parsed.currentUser,
              ageBand: 'adult_18_plus' as const,
              bio: 'Robotics mentor & synth tinkerer. Always building projects with local makers.',
              locationLabel: 'Indie Builders · Demo',
            }
          : parsed.currentUser
        : null;
    const preservedUserPosts = needsMigration && Array.isArray(parsed.posts)
      ? parsed.posts.filter((p) => p.isUserCreated)
      : null;

    return {
      ...base,
      ...(needsMigration ? {} : parsed),
      isAuthenticated: validAuth,
      currentUser: upgradedUser,
      posts: needsMigration
        ? [...(preservedUserPosts ?? []), ...base.posts]
        : Array.isArray(parsed.posts)
          ? parsed.posts
          : base.posts,
      activeScreen:
        validAuth && parsed.activeScreen !== 'user_profile'
          ? (parsed.activeScreen ?? 'home')
          : validAuth
            ? 'home'
            : 'welcome',
      settings: {
        ...base.settings,
        ...(parsed.settings ?? {}),
        autoBotReplies: parsed.settings?.autoBotReplies ?? true,
      },
      blockedUserIds: Array.isArray(parsed.blockedUserIds) ? parsed.blockedUserIds : base.blockedUserIds,
      mutedUserIds: Array.isArray(parsed.mutedUserIds) ? parsed.mutedUserIds : base.mutedUserIds,
      friendIds: Array.isArray(parsed.friendIds) ? parsed.friendIds : base.friendIds,
      incomingFriendIds: Array.isArray(parsed.incomingFriendIds)
        ? parsed.incomingFriendIds
        : base.incomingFriendIds,
      reports: Array.isArray(parsed.reports) ? parsed.reports : base.reports,
      toastText: null,
      selectedConversationId: null,
      selectedCircleId: null,
      selectedProfileId: null,
      themeVersion: THEME_VERSION,
    };
  } catch {
    return base;
  }
}

function savePersistedState(state: AppState, broadcast = true): void {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis) || !globalThis.localStorage) {
      return;
    }
    let keptInf = 0;
    const compactPosts = state.posts.filter((p) => {
      if (!p.id.startsWith('demo-inf-')) return true;
      const interacted =
        p.likedByMe ||
        p.resparkedByMe ||
        p.savedByMe ||
        p.comments.length > 0 ||
        Boolean(p.poll?.votedOptionId) ||
        state.currentUser?.pinnedPostId === p.id;
      if (interacted) return true;
      keptInf += 1;
      return keptInf <= 40;
    });
    const sanitizedPosts = compactPosts.map((p) => {
      if (!p.media) return p;
      const safeMedia = sanitizeMediaForStorage(p.media);
      return safeMedia ? { ...p, media: safeMedia } : { ...p, media: undefined };
    });
    const toStore: AppState = {
      ...state,
      posts: sanitizedPosts,
      toastText: null,
      themeVersion: THEME_VERSION,
    };
    try {
      globalThis.localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Fallback: strip embedded media data URLs so posts/friends/settings still persist cleanly
      const textOnlyPosts = sanitizedPosts.map((p) => (p.media ? { ...p, media: undefined } : p));
      globalThis.localStorage.setItem(
        STATE_STORAGE_KEY,
        JSON.stringify({ ...toStore, posts: textOnlyPosts }),
      );
    }
    if (broadcast) postSyncMessage();
  } catch {}
}

function clearPersistedState(): void {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis && globalThis.localStorage) {
      globalThis.localStorage.removeItem(STATE_STORAGE_KEY);
    }
    postSyncMessage();
  } catch {}
}

const SparziStoreContext = createContext<StoreContextValue | null>(null);

export function SparziStoreProvider({ children }: { children: ReactNode }) {
  const [state, rawDispatch] = useReducer(reducer, undefined, loadPersistedState);
  const [backendMode, setBackendMode] = useState<BackendMode>('checking');
  const [authBusy, setAuthBusy] = useState(false);
  const botTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const suppressBroadcastRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const clearBotTimers = useCallback(() => {
    for (const t of botTimersRef.current) clearTimeout(t);
    botTimersRef.current = [];
  }, []);

  useEffect(() => clearBotTimers, [clearBotTimers]);

  // Auto-dismiss transient toast notifications so bottom content stays unobstructed
  useEffect(() => {
    if (!state.toastText) return;
    const t = setTimeout(() => {
      rawDispatch({ type: 'TOAST', text: null });
    }, 2600);
    return () => clearTimeout(t);
  }, [state.toastText]);

  // Persist local mode changes across iPhone/iPad Safari reloads
  useEffect(() => {
    if (backendMode === 'local_demo') {
      const shouldBroadcast = !suppressBroadcastRef.current;
      suppressBroadcastRef.current = false;
      savePersistedState(state, shouldBroadcast);
    }
  }, [state, backendMode]);

  // Sync local_demo state across Android/iPhone dual preview frames and tabs
  useEffect(() => {
    if (backendMode !== 'local_demo' || typeof globalThis === 'undefined') return undefined;
    const reloadFromStorage = () => {
      const next = loadPersistedState();
      const cur = stateRef.current;
      const keepAuthScreen =
        !next.isAuthenticated &&
        !cur.isAuthenticated &&
        (cur.activeScreen === 'login' || cur.activeScreen === 'registration');
      suppressBroadcastRef.current = true;
      rawDispatch({
        type: 'HYDRATE',
        snapshot: keepAuthScreen ? { ...next, activeScreen: cur.activeScreen } : next,
      });
    };
    let ch: BroadcastChannel | null = null;
    if ('BroadcastChannel' in globalThis) {
      try {
        ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
        ch.onmessage = (ev: MessageEvent) => {
          if (ev?.data?.source === TAB_ID) return;
          reloadFromStorage();
        };
      } catch {
        ch = null;
      }
    }
    const win = typeof window !== 'undefined' ? window : null;
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STATE_STORAGE_KEY) reloadFromStorage();
    };
    win?.addEventListener('storage', onStorage);
    return () => {
      ch?.close();
      win?.removeEventListener('storage', onStorage);
    };
  }, [backendMode]);

  // Detect Supabase -> SQLite API -> localStorage demo mode on startup
  useEffect(() => {
    let active = true;
    (async () => {
      if (isSupabaseConfigured()) {
        setBackendMode('supabase');
        const userId = await supabaseRepository.getSessionUserId();
        if (!active || !userId) return;
        const snapshot = await supabaseRepository.hydrate(userId);
        if (!active || !snapshot) return;
        rawDispatch({
          type: 'HYDRATE',
          snapshot,
          toast: 'Connected to live multi-user Sparzi (Supabase).',
        });
        return;
      }

      const health = await sparziApi.health();
      if (!active) return;
      if (health.ok) {
        setBackendMode('live_api');
        if (getStoredToken()) {
          const boot = await sparziApi.bootstrap();
          if (!active) return;
          if (boot.ok && boot.data?.state) {
            rawDispatch({ type: 'HYDRATE', snapshot: boot.data.state, toast: 'Session restored from Sparzi SQLite backend.' });
          } else {
            setStoredToken(null);
          }
        }
      } else {
        setBackendMode('local_demo');
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const hydrateFromResult = useCallback(
    (res: { ok: boolean; data?: { state: AppState }; error?: string }, successToast?: string) => {
      if (res.ok && res.data?.state) {
        rawDispatch({ type: 'HYDRATE', snapshot: res.data.state, toast: successToast });
      } else if (res.error) {
        rawDispatch({ type: 'TOAST', text: res.error });
      }
    },
    [],
  );

  // Intercepts actions to sync transparently with Supabase or SQLite API when connected
  const dispatch = useCallback(
    (action: Action) => {
      if (action.type === 'LOAD_MORE_DEMO_POSTS' && backendMode !== 'local_demo') {
        return;
      }
      if (backendMode === 'supabase') {
        const uid = state.currentUser?.id;
        if (action.type === 'LOGOUT') {
          void supabaseRepository.signOut().finally(() => rawDispatch({ type: 'LOGOUT' }));
          return;
        }
        rawDispatch(action);
        if (!uid) return;
        const sync = (promise: Promise<AppState | null>, toast?: string) => {
          void promise
            .then((next) => {
              if (next) rawDispatch({ type: 'HYDRATE', snapshot: next, toast });
            })
            .catch((err) => {
              rawDispatch({
                type: 'TOAST',
                text: err instanceof Error ? err.message : 'Supabase sync failed.',
              });
            });
        };
        switch (action.type) {
          case 'PUBLISH_POST':
            sync(supabaseRepository.createPost(uid, action.payload), 'Spark shared live to Supabase!');
            break;
          case 'TOGGLE_LIKE':
            sync(supabaseRepository.togglePostTable('post_likes', uid, action.postId));
            break;
          case 'TOGGLE_RESPARK':
            sync(supabaseRepository.togglePostTable('post_resparks', uid, action.postId));
            break;
          case 'TOGGLE_SAVE':
            sync(supabaseRepository.togglePostTable('post_saves', uid, action.postId));
            break;
          case 'ADD_COMMENT':
            sync(supabaseRepository.addComment(uid, action.postId, action.body), 'Reply shared live!');
            break;
          case 'TOGGLE_CIRCLE_JOIN':
            sync(supabaseRepository.toggleCircleJoin(uid, action.circleId));
            break;
          case 'UPDATE_SETTINGS':
            sync(supabaseRepository.updateSettings(uid, action.patch));
            break;
          case 'UPDATE_PROFILE':
            sync(supabaseRepository.updateProfile(uid, action.patch), 'Profile saved to Supabase.');
            break;
          case 'REPORT':
            sync(
              supabaseRepository.submitReport(uid, action.targetType, action.targetId, action.targetLabel, action.reason),
              'Safety report saved to Supabase.',
            );
            break;
          case 'RESET_DEMO':
            sync(supabaseRepository.hydrate(uid), 'Refreshed live feed from Supabase.');
            break;
          default:
            break;
        }
        return;
      }

      if (backendMode !== 'live_api') {
        if (action.type === 'RESET_DEMO') {
          clearBotTimers();
          clearPersistedState();
          rawDispatch(action);
          return;
        }
        if (action.type === 'LOGOUT') {
          clearBotTimers();
          rawDispatch(action);
          return;
        }
        const prevTopId = stateRef.current.posts[0]?.id;
        rawDispatch(action);

        if (
          backendMode === 'local_demo' &&
          stateRef.current.settings.autoBotReplies !== false &&
          stateRef.current.currentUser
        ) {
          if (action.type === 'PUBLISH_POST') {
            const currentUid = stateRef.current.currentUser.id;
            const excluded = new Set([
              currentUid,
              ...stateRef.current.blockedUserIds,
              ...stateRef.current.mutedUserIds,
            ]);
            const bots = pickDemoBots(excluded, 2);
            const usedReplies = new Set<string>();
            bots.forEach((bot, idx) => {
              const replyText = generatePostBotReply(
                {
                  body: action.payload.body,
                  media: action.payload.media,
                  poll: action.payload.pollQuestion
                    ? {
                        question: action.payload.pollQuestion,
                        options: (action.payload.pollOptions ?? []).map((label, i) => ({
                          id: String(i),
                          label,
                          votes: 0,
                        })),
                      }
                    : undefined,
                  tags: action.payload.tags ?? [],
                },
                bot,
                usedReplies,
              );
              usedReplies.add(replyText);
              const timer = setTimeout(() => {
                const latestPost = stateRef.current.posts[0];
                if (!latestPost || latestPost.id === prevTopId || !latestPost.isUserCreated) return;
                rawDispatch({
                  type: 'BOT_POST_REACT',
                  postId: latestPost.id,
                  comment: makeBotComment(bot, replyText, `${idx}`),
                  addLike: true,
                  notifTitle: `${bot.name} (Demo bot) commented`,
                  notifBody: `“${replyText}”`,
                });
              }, 1350 + idx * 1200);
              botTimersRef.current.push(timer);
            });
          } else if (action.type === 'ADD_COMMENT') {
            const targetPost = stateRef.current.posts.find((p) => p.id === action.postId);
            const resCheck = localDemoRepository.addComment(stateRef.current, action.postId, action.body);
            if (targetPost && !resCheck.error) {
              const currentUid = stateRef.current.currentUser.id;
              const excluded = new Set([
                currentUid,
                ...stateRef.current.blockedUserIds,
                ...stateRef.current.mutedUserIds,
              ]);
              const authorBot = DEMO_BOT_POOL.find(
                (b) => b.id === targetPost.authorId && !excluded.has(b.id),
              );
              const bot = authorBot ?? pickDemoBots(excluded, 1)[0];
              if (bot) {
                const replyText = generateCommentBotReply(action.body, targetPost, bot);
                const timer = setTimeout(() => {
                  rawDispatch({
                    type: 'BOT_COMMENT_REPLY',
                    postId: action.postId,
                    comment: makeBotComment(bot, replyText, 'reply'),
                    notifTitle: `${bot.name} (Demo bot) replied`,
                    notifBody: `“${replyText}”`,
                  });
                }, 1150);
                botTimersRef.current.push(timer);
              }
            }
          }
        }
        return;
      }

      if (action.type === 'LOGIN') {
        setAuthBusy(true);
        void sparziApi.demoLogin(action.personaId).then((res) => {
          setAuthBusy(false);
          if (res.ok && res.data) {
            setStoredToken(res.data.token);
            rawDispatch({
              type: 'HYDRATE',
              snapshot: res.data.state,
              toast: `Signed in as ${res.data.state.currentUser?.displayName ?? 'member'} (SQLite session).`,
            });
          } else {
            rawDispatch({ type: 'TOAST', text: res.error || 'Could not sign in.' });
          }
        });
        return;
      }

      if (action.type === 'LOGOUT') {
        void sparziApi.logout().finally(() => {
          setStoredToken(null);
          rawDispatch({ type: 'LOGOUT' });
        });
        return;
      }

      // Optimistic local state update for snappy UI, then persist to SQLite
      rawDispatch(action);

      switch (action.type) {
        case 'PUBLISH_POST':
          void sparziApi.createPost(action.payload).then((r) => hydrateFromResult(r, 'Spark saved to SQLite database!'));
          break;
        case 'VOTE_POLL':
          void sparziApi.votePoll(action.postId, action.optionId).then((r) => hydrateFromResult(r));
          break;
        case 'TOGGLE_LIKE':
          void sparziApi.postToggle(action.postId, 'like').then((r) => hydrateFromResult(r));
          break;
        case 'TOGGLE_RESPARK':
          void sparziApi.postToggle(action.postId, 'respark').then((r) => hydrateFromResult(r));
          break;
        case 'TOGGLE_SAVE':
          void sparziApi.postToggle(action.postId, 'save').then((r) => hydrateFromResult(r));
          break;
        case 'PIN_POST':
          void sparziApi.postToggle(action.postId, 'pin').then((r) => hydrateFromResult(r, 'Pinned spark saved.'));
          break;
        case 'ADD_COMMENT':
          void sparziApi.addComment(action.postId, action.body).then((r) => hydrateFromResult(r, 'Reply saved.'));
          break;
        case 'MARK_STORY_SEEN':
          void sparziApi.markStorySeen(action.storyId).then((r) => hydrateFromResult(r));
          break;
        case 'TOGGLE_CIRCLE_JOIN':
          void sparziApi.toggleCircleJoin(action.circleId).then((r) => hydrateFromResult(r));
          break;
        case 'TOGGLE_WATCH_LIKE':
          void sparziApi.watchAction(action.watchId, 'like').then((r) => hydrateFromResult(r));
          break;
        case 'TOGGLE_WATCH_SAVE':
          void sparziApi.watchAction(action.watchId, 'save').then((r) => hydrateFromResult(r));
          break;
        case 'TOGGLE_WATCH_FOLLOW':
          void sparziApi.watchAction(action.watchId, 'follow').then((r) => hydrateFromResult(r));
          break;
        case 'OPEN_CONVERSATION':
          if (action.id) void sparziApi.markConversationRead(action.id).then((r) => hydrateFromResult(r));
          break;
        case 'SEND_MESSAGE':
          void sparziApi.sendMessage(action.convId, action.body).then((r) => hydrateFromResult(r));
          break;
        case 'REACT_MESSAGE':
          void sparziApi.reactMessage(action.convId, action.msgId, action.emoji).then((r) => hydrateFromResult(r));
          break;
        case 'MARK_NOTIF_READ':
          void sparziApi.markNotifRead(action.id).then((r) => hydrateFromResult(r));
          break;
        case 'MARK_ALL_NOTIFS_READ':
          void sparziApi.markAllNotifsRead().then((r) => hydrateFromResult(r));
          break;
        case 'UPDATE_SETTINGS':
          void sparziApi.updateSettings(action.patch).then((r) => hydrateFromResult(r));
          break;
        case 'UPDATE_PROFILE':
          void sparziApi.updateProfile(action.patch).then((r) => hydrateFromResult(r, 'Profile saved.'));
          break;
        case 'BLOCK_USER':
          void sparziApi.blockUser(action.userId).then((r) => hydrateFromResult(r, 'Account blocked.'));
          break;
        case 'UNBLOCK_USER':
          void sparziApi.unblockUser(action.userId).then((r) => hydrateFromResult(r, 'Account unblocked.'));
          break;
        case 'MUTE_USER':
          void sparziApi.muteUser(action.userId).then((r) => hydrateFromResult(r, 'Account muted.'));
          break;
        case 'UNMUTE_USER':
          void sparziApi.unmuteUser(action.userId).then((r) => hydrateFromResult(r, 'Account unmuted.'));
          break;
        case 'REPORT':
          void sparziApi
            .submitReport(action.targetType, action.targetId, action.targetLabel, action.reason)
            .then((r) => hydrateFromResult(r, 'Safety report saved to SQLite database.'));
          break;
        case 'RESET_DEMO':
          void sparziApi.bootstrap().then((r) => hydrateFromResult(r, 'Refreshed from live SQLite backend.'));
          break;
        default:
          break;
      }
    },
    [backendMode, hydrateFromResult, state.currentUser?.id],
  );

  const loginWithPassword = useCallback(async (handle: string, password: string) => {
    if (backendMode === 'supabase') {
      setAuthBusy(true);
      const res = await supabaseRepository.signIn(handle, password);
      setAuthBusy(false);
      if (!res.ok || !res.state) {
        return { ok: false, error: res.error || 'Invalid credentials.' };
      }
      rawDispatch({
        type: 'HYDRATE',
        snapshot: res.state,
        toast: `Welcome back, ${res.state.currentUser?.displayName ?? 'member'}! (Live Supabase)`,
      });
      return { ok: true };
    }
    if (backendMode !== 'live_api') {
      return { ok: false, error: 'Live backend is offline. Use a fictional persona below.' };
    }
    setAuthBusy(true);
    const res = await sparziApi.login(handle, password);
    setAuthBusy(false);
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error || 'Invalid handle or password.' };
    }
    setStoredToken(res.data.token);
    rawDispatch({
      type: 'HYDRATE',
      snapshot: res.data.state,
      toast: `Welcome back, ${res.data.state.currentUser?.displayName ?? 'member'}!`,
    });
    return { ok: true };
  }, [backendMode]);

  const registerWithPassword = useCallback(async (payload: RegistrationPayload & { password: string }) => {
    if (backendMode === 'supabase') {
      setAuthBusy(true);
      const res = await supabaseRepository.signUp(payload);
      setAuthBusy(false);
      if (!res.ok || !res.state) {
        return { ok: false, error: res.error || 'Could not create Supabase account.' };
      }
      rawDispatch({
        type: 'HYDRATE',
        snapshot: res.state,
        toast: 'Account created live on Supabase!',
      });
      return { ok: true };
    }
    if (backendMode !== 'live_api') {
      rawDispatch({ type: 'REGISTER', payload });
      return { ok: true };
    }
    setAuthBusy(true);
    const res = await sparziApi.register(payload);
    setAuthBusy(false);
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error || 'Could not create account.' };
    }
    setStoredToken(res.data.token);
    rawDispatch({
      type: 'HYDRATE',
      snapshot: res.data.state,
      toast: 'Account created and saved in SQLite database!',
    });
    return { ok: true };
  }, [backendMode]);

  const deleteAccount = useCallback(async () => {
    if (backendMode === 'live_api') {
      await sparziApi.deleteAccount();
    }
    setStoredToken(null);
    rawDispatch({ type: 'LOGOUT' });
  }, [backendMode]);

  const value = useMemo<StoreContextValue>(() => {
    const blocked = new Set(state.blockedUserIds);
    const unreadMessagesCount = state.conversations.reduce(
      (sum, cv) => sum + (blocked.has(cv.participantId) ? 0 : cv.unreadCount),
      0,
    );
    const unreadNotificationsCount = state.notifications.filter((n) => !n.read).length;

    return {
      state,
      palette: getPalette(state.settings.highContrastBoost),
      backendMode,
      authBusy,
      unreadMessagesCount,
      unreadNotificationsCount,
      dispatch,
      navigate: (screen) => rawDispatch({ type: 'NAVIGATE', screen }),
      goBackFromOverlay: () => rawDispatch({ type: 'BACK_FROM_OVERLAY' }),
      showToast: (text) => rawDispatch({ type: 'TOAST', text }),
      exportDemoJson: () => localDemoRepository.exportDemoSummary(state),
      loginWithPassword,
      registerWithPassword,
      deleteAccount,
    };
  }, [state, backendMode, authBusy, dispatch, loginWithPassword, registerWithPassword, deleteAccount]);

  return <SparziStoreContext.Provider value={value}>{children}</SparziStoreContext.Provider>;
}

export function useSparziStore(): StoreContextValue {
  const ctx = useContext(SparziStoreContext);
  if (!ctx) throw new Error('useSparziStore must be used inside SparziStoreProvider');
  return ctx;
}
