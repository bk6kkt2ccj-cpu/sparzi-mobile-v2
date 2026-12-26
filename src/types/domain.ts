export type AgeBand = 'under_13' | 'teen_13_15' | 'teen_16_17' | 'adult_18_plus';
export type Audience = 'public' | 'circles' | 'friends';
export type DmPolicy = 'friends_only' | 'circles_and_friends' | 'off';
export type ContentFilterLevel = 'strict' | 'standard' | 'relaxed';
export type ArtworkTone = 'orbital' | 'forest' | 'cobalt' | 'studio' | 'aurora';

export type AuthScreen = 'welcome' | 'registration' | 'login';
export type TabScreen = 'home' | 'watch' | 'create' | 'circles' | 'my_space';
export type OverlayScreen = 'messages' | 'notifications' | 'settings' | 'people' | 'user_profile';
export type AppScreen = AuthScreen | TabScreen | OverlayScreen;

export interface UserProfile {
  id: string;
  displayName: string;
  handle: string;
  bio: string;
  initials: string;
  avatarColor: string;
  locationLabel: string;
  interests: string[];
  ageBand: Exclude<AgeBand, 'under_13'>;
  followersCount: number;
  followingCount: number;
  sparksCount: number;
  pinnedPostId?: string;
  isDemoAccount: boolean;
  isVerifiedDemo?: boolean;
}

export interface SparkStory {
  id: string;
  authorId: string;
  authorName: string;
  initials: string;
  color: string;
  title: string;
  body: string;
  tone: ArtworkTone;
  createdAtLabel: string;
  seen: boolean;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface PostPoll {
  question: string;
  options: PollOption[];
  votedOptionId?: string;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  body: string;
  createdAtLabel: string;
  isBot?: boolean;
}

export interface PostMedia {
  type: 'image' | 'video';
  uri: string;
  mimeType: string;
  fileName?: string;
  altText?: string;
  ephemeral?: boolean;
}

export interface FeedPost {
  id: string;
  authorId: string;
  authorName: string;
  authorHandle: string;
  authorInitials: string;
  authorColor: string;
  circleId?: string;
  circleName?: string;
  body: string;
  tags: string[];
  mediaLabel?: string;
  mediaTone?: ArtworkTone;
  media?: PostMedia;
  poll?: PostPoll;
  audience: Audience;
  createdAtLabel: string;
  likesCount: number;
  likedByMe: boolean;
  resparkCount: number;
  resparkedByMe: boolean;
  savedByMe: boolean;
  comments: PostComment[];
  isUserCreated?: boolean;
}

export interface CircleChannel {
  id: string;
  name: string;
  topic: string;
}

export interface SparziCircle {
  id: string;
  name: string;
  category: string;
  description: string;
  memberCount: number;
  isJoined: boolean;
  isYouthSafeModerated: boolean;
  accentTone: ArtworkTone;
  rules: string[];
  channels: CircleChannel[];
}

export interface WatchItem {
  id: string;
  title: string;
  creatorId: string;
  creatorName: string;
  creatorHandle: string;
  durationSec: number;
  durationLabel: string;
  category: string;
  caption: string;
  likesCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  followingCreator: boolean;
  viewsLabel: string;
  tone: ArtworkTone;
}

export interface MessageReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAtLabel: string;
  status: 'sent' | 'simulated_reply';
  reactions: MessageReaction[];
}

export interface Conversation {
  id: string;
  participantId: string;
  participantName: string;
  participantHandle: string;
  participantInitials: string;
  participantColor: string;
  relationship: 'Friend' | 'Circle Member';
  onlineLabel: string;
  unreadCount: number;
  lastMessagePreview: string;
  lastUpdatedLabel: string;
  messages: ChatMessage[];
}

export type NotificationCategory = 'circle' | 'like' | 'comment' | 'message' | 'safety';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  group: 'Today' | 'Earlier';
  title: string;
  body: string;
  createdAtLabel: string;
  read: boolean;
  targetScreen?: TabScreen | 'messages' | 'settings';
}

export interface PrivacySettings {
  privateProfile: boolean;
  dmPolicy: DmPolicy;
  contentFilter: ContentFilterLevel;
  restrictUnknownMentions: boolean;
  hideOnlineStatus: boolean;
  screenTimeReminderMins: number | null;
  reducedMotion: boolean;
  highContrastBoost: boolean;
  captionsAlwaysOn: boolean;
  youthSafetyMode: boolean;
  audioMutedByDefault: boolean;
  autoBotReplies?: boolean;
}

export interface SafetyReport {
  id: string;
  targetType: 'post' | 'user' | 'message' | 'circle' | 'video';
  targetId: string;
  targetLabel: string;
  reason: string;
  createdAtIso: string;
  simulated: true;
}

export interface AppState {
  isAuthenticated: boolean;
  currentUser: UserProfile | null;
  stories: SparkStory[];
  posts: FeedPost[];
  circles: SparziCircle[];
  watchItems: WatchItem[];
  conversations: Conversation[];
  notifications: NotificationItem[];
  settings: PrivacySettings;
  blockedUserIds: string[];
  mutedUserIds: string[];
  friendIds: string[];
  incomingFriendIds: string[];
  reports: SafetyReport[];
  activeScreen: AppScreen;
  activeTab: TabScreen;
  selectedConversationId: string | null;
  selectedCircleId: string | null;
  selectedProfileId: string | null;
  toastText: string | null;
  lastResetAtIso: string;
  themeVersion?: string;
}

export interface RegistrationPayload {
  displayName: string;
  handle: string;
  ageBand: AgeBand;
  acceptedSafetyPledge: boolean;
}

export interface CreatePostPayload {
  body: string;
  audience: Audience;
  circleId?: string;
  mediaTone?: ArtworkTone;
  mediaLabel?: string;
  media?: PostMedia;
  tags?: string[];
  pollQuestion?: string;
  pollOptions?: string[];
}
