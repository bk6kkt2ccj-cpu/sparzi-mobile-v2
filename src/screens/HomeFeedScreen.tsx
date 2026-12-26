import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { PostMediaView } from '../components/PostMediaView.tsx';
import { ActionButton, Avatar, OrbitalArt, Pill } from '../components/Primitives.tsx';
import { searchDemoUsers } from '../data/demoUsers.ts';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { rankFeedPosts, type RankedPost } from '../engine/sparkEngine.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { Audience, FeedPost, SparkStory } from '../types/domain.ts';
import { checkMessageSafety, sanitizeText, validateMessageBody } from '../utils/safety.ts';

type FeedFilter = 'for_you' | 'circles' | 'saved' | 'polls';

const FEED_FILTERS: { id: FeedFilter; label: string }[] = [
  { id: 'for_you', label: 'For You' },
  { id: 'circles', label: 'My Circles' },
  { id: 'saved', label: 'Saved' },
  { id: 'polls', label: 'Polls' },
];

const REPORT_REASONS = [
  'Spam or scam',
  'Harassment or unkind',
  'Safety concern',
  'Misleading info',
] as const;

function audienceMeta(audience: Audience): { label: string; tone: 'emerald' | 'info' | 'neutral' } {
  switch (audience) {
    case 'friends':
      return { label: 'Friends', tone: 'emerald' };
    case 'circles':
      return { label: 'Circles', tone: 'info' };
    case 'public':
      return { label: 'Public', tone: 'neutral' };
  }
}

export function HomeFeedScreen() {
  const { state, palette, backendMode, dispatch, navigate, showToast } = useSparziStore();

  const [filter, setFilter] = useState<FeedFilter>('for_you');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeStoryIndex, setActiveStoryIndex] = useState<number | null>(null);
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});
  const [safetyPost, setSafetyPost] = useState<FeedPost | null>(null);
  const [reportReason, setReportReason] = useState<string>(REPORT_REASONS[0]);
  const [reportNote, setReportNote] = useState('');
  const [expandedSparkPostId, setExpandedSparkPostId] = useState<string | null>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [dismissedBreakAt, setDismissedBreakAt] = useState(0);
  const loadingMoreRef = useRef(false);
  const loadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (loadTimerRef.current) clearTimeout(loadTimerRef.current);
    };
  }, []);

  const blockedSet = useMemo(() => new Set(state.blockedUserIds), [state.blockedUserIds]);
  const mutedSet = useMemo(() => new Set(state.mutedUserIds), [state.mutedUserIds]);

  const joinedCircleIds = useMemo(
    () => new Set(state.circles.filter((c) => c.isJoined).map((c) => c.id)),
    [state.circles],
  );

  const visibleStories = useMemo(
    () => state.stories.filter((story) => !blockedSet.has(story.authorId)),
    [state.stories, blockedSet],
  );

  const activeStory: SparkStory | null =
    activeStoryIndex !== null && visibleStories[activeStoryIndex]
      ? visibleStories[activeStoryIndex]
      : null;

  const rankedPosts: RankedPost[] = useMemo(() => {
    const rawQuery = searchQuery.trim().toLowerCase();
    const normalizedTagQuery = rawQuery.replace(/^#+/, '');

    const baseFiltered = state.posts.filter((post) => {
      if (filter === 'circles') {
        if (!post.circleId || !joinedCircleIds.has(post.circleId)) return false;
      } else if (filter === 'saved') {
        if (!post.savedByMe) return false;
      } else if (filter === 'polls') {
        if (!post.poll) return false;
      }

      if (!rawQuery) return true;
      const matchesBody = post.body.toLowerCase().includes(rawQuery);
      const matchesAuthor =
        post.authorName.toLowerCase().includes(rawQuery) ||
        post.authorHandle.toLowerCase().includes(rawQuery);
      const matchesCircle = post.circleName?.toLowerCase().includes(rawQuery) ?? false;
      const matchesTag =
        normalizedTagQuery.length > 0 &&
        post.tags.some((t) => t.toLowerCase().includes(normalizedTagQuery));
      const matchesPoll = post.poll?.question.toLowerCase().includes(rawQuery) ?? false;

      return matchesBody || matchesAuthor || matchesCircle || matchesTag || matchesPoll;
    });

    const ctx = {
      currentUser: state.currentUser,
      joinedCircleIds,
      blockedUserIds: blockedSet,
      mutedUserIds: mutedSet,
      settings: state.settings,
    };

    if (filter === 'saved' || rawQuery.length > 0) {
      return rankFeedPosts(baseFiltered, ctx);
    }

    const primaryPosts = baseFiltered.filter((p) => !p.id.startsWith('demo-inf-'));
    const infinitePosts = baseFiltered.filter((p) => p.id.startsWith('demo-inf-'));
    const rankedPrimary = rankFeedPosts(primaryPosts, ctx);

    const rankedBatches: RankedPost[] = [];
    for (let i = 0; i < infinitePosts.length; i += 4) {
      rankedBatches.push(...rankFeedPosts(infinitePosts.slice(i, i + 4), ctx));
    }

    return [...rankedPrimary, ...rankedBatches];
  }, [
    state.posts,
    state.currentUser,
    state.settings,
    blockedSet,
    mutedSet,
    filter,
    joinedCircleIds,
    searchQuery,
  ]);

  const hiddenCount = state.blockedUserIds.length + state.mutedUserIds.length;
  const animationType = state.settings.reducedMotion ? 'none' : 'fade';
  const matchedPeople = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchDemoUsers(searchQuery, state.currentUser?.id).slice(0, 4);
  }, [searchQuery, state.currentUser?.id]);

  function openStory(index: number) {
    const story = visibleStories[index];
    if (!story) return;
    setActiveStoryIndex(index);
    dispatch({ type: 'MARK_STORY_SEEN', storyId: story.id });
  }

  function stepStory(delta: number) {
    if (activeStoryIndex === null) return;
    const nextIdx = activeStoryIndex + delta;
    if (nextIdx < 0 || nextIdx >= visibleStories.length) {
      setActiveStoryIndex(null);
      return;
    }
    openStory(nextIdx);
  }

  function toggleTagSearch(tag: string) {
    const target = `#${tag}`;
    setSearchQuery((prev) => (prev.trim().toLowerCase() === target.toLowerCase() ? '' : target));
  }

  function handleSubmitComment(postId: string) {
    const raw = commentDrafts[postId] ?? '';
    const check = validateMessageBody(raw);
    if (!check.valid) {
      setCommentErrors((prev) => ({
        ...prev,
        [postId]: check.error ?? 'Write a reply before sending.',
      }));
      return;
    }
    const safetyErr = checkMessageSafety(raw);
    if (safetyErr) {
      setCommentErrors((prev) => ({
        ...prev,
        [postId]: safetyErr,
      }));
      return;
    }
    dispatch({ type: 'ADD_COMMENT', postId, body: raw });
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    setCommentErrors((prev) => {
      const next = { ...prev };
      delete next[postId];
      return next;
    });
  }

  function openSafetyModal(post: FeedPost) {
    setSafetyPost(post);
    setReportReason(REPORT_REASONS[0]);
    setReportNote('');
  }

  function handleMuteAuthor() {
    if (!safetyPost) return;
    dispatch({ type: 'MUTE_USER', userId: safetyPost.authorId });
    setSafetyPost(null);
  }

  function handleBlockAuthor() {
    if (!safetyPost) return;
    dispatch({ type: 'BLOCK_USER', userId: safetyPost.authorId });
    setSafetyPost(null);
  }

  function handleSubmitReport() {
    if (!safetyPost) return;
    const cleanNote = sanitizeText(reportNote, 80);
    const reason = cleanNote ? `${reportReason}: ${cleanNote}` : reportReason;
    dispatch({
      type: 'REPORT',
      targetType: 'post',
      targetId: safetyPost.id,
      targetLabel: `${safetyPost.authorName} post`,
      reason,
    });
    setSafetyPost(null);
  }

  const canInfiniteScroll =
    backendMode === 'local_demo' && filter !== 'saved' && searchQuery.trim().length === 0;

  const triggerLoadMore = useCallback(() => {
    if (!canInfiniteScroll || loadingMoreRef.current) return;
    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    const delayMs = state.settings.reducedMotion ? 60 : 220;
    loadTimerRef.current = setTimeout(() => {
      dispatch({ type: 'LOAD_MORE_DEMO_POSTS', count: 4 });
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }, delayMs);
  }, [canInfiniteScroll, dispatch, state.settings.reducedMotion]);

  const handleFeedScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!canInfiniteScroll || loadingMoreRef.current) return;
      const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
      if (contentSize.height <= layoutMeasurement.height + 40) return;
      const distanceFromBottom = contentSize.height - (layoutMeasurement.height + contentOffset.y);
      if (distanceFromBottom <= 260) {
        triggerLoadMore();
      }
    },
    [canInfiniteScroll, triggerLoadMore],
  );

  const showSparkBreak =
    canInfiniteScroll &&
    rankedPosts.length >= 21 &&
    rankedPosts.length - dismissedBreakAt >= 16;

  return (
    <View style={[styles.root, { backgroundColor: palette.baseBg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onScroll={handleFeedScroll}
        scrollEventThrottle={150}
      >
        {/* Youth Safety compact status pill */}
        {state.settings.youthSafetyMode ? (
          <Pressable
            onPress={() => navigate('settings')}
            accessibilityRole="button"
            accessibilityLabel="Youth Safety Mode active. Tap to review settings."
            style={[
              styles.safetyStrip,
              { backgroundColor: palette.emeraldSoft, borderColor: palette.emeraldBorder },
            ]}
          >
            <Text style={[styles.safetyStripText, { color: palette.emeraldBright }]}>
              ● Youth Safety Shield Active
            </Text>
            <Text style={[styles.safetyStripLink, { color: palette.textSecondary }]}>
              Review →
            </Text>
          </Pressable>
        ) : null}

        {/* Facebook-style top quick-composer card */}
        <View
          style={[
            {
              backgroundColor: palette.cardSurface,
              borderColor: palette.borderSubtle,
              borderWidth: 1,
              borderRadius: radii.lg,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <Pressable
            onPress={() => navigate('create')}
            accessibilityRole="button"
            accessibilityLabel="Create a new post, photo, or video"
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Avatar
              initials={state.currentUser?.initials ?? 'SP'}
              color={state.currentUser?.avatarColor ?? palette.emerald}
              size={40}
              ring
            />
            <View
              style={{
                flex: 1,
                minHeight: 40,
                borderRadius: radii.pill,
                backgroundColor: palette.inputSurface,
                borderWidth: 1,
                borderColor: palette.borderSubtle,
                justifyContent: 'center',
                paddingHorizontal: spacing.md,
              }}
            >
              <Text style={[styles.quickComposerText, { color: palette.textSecondary }]}>
                What&apos;s on your mind?
              </Text>
            </View>
          </Pressable>
          <View
            style={{
              flexDirection: 'row',
              borderTopWidth: 1,
              borderTopColor: palette.borderSubtle,
              paddingTop: spacing.xs + 2,
              justifyContent: 'space-around',
            }}
          >
            {[
              { label: 'Photo', icon: '📷', color: '#4ADE80' },
              { label: 'Video', icon: '🎬', color: '#60A5FA' },
              { label: 'Poll', icon: '📊', color: '#FBBF24' },
            ].map((item) => (
              <Pressable
                key={item.label}
                onPress={() => navigate('create')}
                accessibilityRole="button"
                accessibilityLabel={`Create ${item.label.toLowerCase()} post`}
                style={({ pressed }) => ({
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  minHeight: 36,
                  borderRadius: radii.sm,
                  opacity: pressed ? 0.72 : 1,
                })}
              >
                <Text style={{ fontSize: 15 }}>{item.icon}</Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: item.color }}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Reference-matched solid green pill segment bar right below composer */}
        <View style={styles.controlsBlock}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FEED_FILTERS.map((item) => {
              const selected = filter === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setFilter(item.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Filter feed by ${item.label}`}
                  style={({ pressed }) => [
                    styles.filterChip,
                    {
                      backgroundColor: selected ? palette.emerald : palette.deepSurface,
                      borderColor: selected ? palette.emeraldBright : palette.borderSubtle,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      {
                        color: selected ? palette.textOnAccent : palette.textPrimary,
                        fontWeight: selected ? '800' : '600',
                      },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
            <Pressable
              onPress={() => navigate('people')}
              accessibilityRole="button"
              accessibilityLabel="Find friends and search user profiles"
              style={({ pressed }) => [
                styles.filterChip,
                {
                  backgroundColor: palette.deepSurface,
                  borderColor:
                    state.incomingFriendIds.length > 0
                      ? palette.emeraldBorder
                      : palette.borderSubtle,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text style={[styles.filterChipText, { color: palette.emeraldBright }]}>
                {state.incomingFriendIds.length > 0
                  ? `Friends (${state.incomingFriendIds.length})`
                  : 'Friends'}
              </Text>
            </Pressable>
          </ScrollView>

          <View
            style={[
              styles.searchWrap,
              {
                backgroundColor: palette.inputSurface,
                borderColor: searchQuery ? palette.emeraldBorder : palette.borderSubtle,
              },
            ]}
          >
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search sparks, #tags, or people..."
              placeholderTextColor={palette.textMuted}
              accessibilityLabel="Search feed posts, tags, or authors"
              autoCorrect={false}
              style={[styles.searchInput, { color: palette.textPrimary }]}
            />
            {searchQuery.length > 0 ? (
              <Pressable
                onPress={() => setSearchQuery('')}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                style={styles.clearSearchBtn}
              >
                <Text style={[styles.clearSearchText, { color: palette.textSecondary }]}>✕</Text>
              </Pressable>
            ) : null}
          </View>

          {/* Compact horizontal Sparks stories strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storiesRow}
          >
            {visibleStories.map((story, idx) => (
              <Pressable
                key={story.id}
                onPress={() => openStory(idx)}
                accessibilityRole="button"
                accessibilityLabel={`Open story from ${story.authorName}: ${story.title}${story.seen ? ' (seen)' : ' (new)'}`}
                style={({ pressed }) => [
                  styles.storyCard,
                  { opacity: pressed ? 0.8 : 1 },
                ]}
              >
                <View style={styles.storyAvatarWrap}>
                  <Avatar
                    initials={story.initials}
                    color={story.color}
                    size={48}
                    ring={!story.seen}
                  />
                  {!story.seen ? (
                    <View
                      style={[
                        styles.storyNewDot,
                        { backgroundColor: palette.emeraldBright, borderColor: palette.baseBg },
                      ]}
                    />
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.storyName,
                    { color: story.seen ? palette.textMuted : palette.textPrimary },
                  ]}
                >
                  {story.authorName}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {matchedPeople.length > 0 ? (
            <View
              style={[
                styles.peopleSearchCard,
                { backgroundColor: palette.cardSurface, borderColor: palette.emeraldBorder },
              ]}
            >
              <View style={styles.peopleSearchHeader}>
                <Text style={[styles.peopleSearchTitle, { color: palette.emeraldBright }]}>
                  People matching &ldquo;{searchQuery.trim()}&rdquo;
                </Text>
                <Pressable onPress={() => navigate('people')} accessibilityRole="button">
                  <Text style={[styles.peopleSeeAll, { color: palette.textSecondary }]}>
                    See all
                  </Text>
                </Pressable>
              </View>
              {matchedPeople.map((person) => {
                const isFriend = state.friendIds.includes(person.id);
                return (
                  <View key={person.id} style={styles.peopleMatchRow}>
                    <Pressable
                      onPress={() => dispatch({ type: 'OPEN_PROFILE', userId: person.id })}
                      accessibilityRole="button"
                      accessibilityLabel={`Open profile for ${person.displayName}`}
                      style={styles.peopleMatchInfo}
                    >
                      <Avatar initials={person.initials} color={person.avatarColor} size={38} />
                      <View style={styles.postAuthorMeta}>
                        <Text
                          numberOfLines={1}
                          style={[styles.authorName, { color: palette.textPrimary }]}
                        >
                          {person.displayName}
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[styles.authorHandle, { color: palette.textMuted }]}
                        >
                          @{person.handle}
                        </Text>
                      </View>
                    </Pressable>
                    <ActionButton
                      label={isFriend ? 'Friends ✓' : '+ Add'}
                      variant={isFriend ? 'secondary' : 'primary'}
                      compact
                      onPress={() => dispatch({ type: 'TOGGLE_FRIEND', userId: person.id })}
                    />
                  </View>
                );
              })}
            </View>
          ) : null}

          {hiddenCount > 0 ? (
            <Pressable
              onPress={() => navigate('settings')}
              accessibilityRole="button"
              accessibilityLabel="Manage muted and blocked accounts in Settings"
              style={[
                styles.hiddenNotice,
                { backgroundColor: palette.deepSurface, borderColor: palette.borderSubtle },
              ]}
            >
              <Text style={[styles.hiddenNoticeText, { color: palette.textMuted }]}>
                {hiddenCount} muted or blocked {hiddenCount === 1 ? 'account' : 'accounts'} hidden ·
                Manage in Settings
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Feed posts ranked by Spark Engine v1.0 */}
        {rankedPosts.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              No matching sparks
            </Text>
            <Text style={[styles.emptyBody, { color: palette.textSecondary }]}>
              Try clearing your search or switching back to For You to browse all demo sparks.
            </Text>
            <ActionButton
              label="Reset Filters"
              variant="secondary"
              onPress={() => {
                setFilter('for_you');
                setSearchQuery('');
              }}
              accessibilityLabel="Reset feed search and filters"
            />
          </View>
        ) : (
          rankedPosts.map(({ post, score, signals }) => {
            const isPinned = state.currentUser?.pinnedPostId === post.id;
            const audience = audienceMeta(post.audience);
            const isCommentsOpen = openCommentsPostId === post.id;
            const isSparkOpen = expandedSparkPostId === post.id;
            const totalPollVotes = post.poll
              ? post.poll.options.reduce((sum, opt) => sum + opt.votes, 0)
              : 0;

            return (
              <View
                key={post.id}
                style={[
                  styles.postCard,
                  {
                    backgroundColor: palette.cardSurface,
                    borderColor: isPinned ? palette.emeraldBorder : palette.borderSubtle,
                  },
                ]}
              >
                {/* Pinned / Circle / Spark Engine v1.0 score badges */}
                <View style={styles.metaTopRow}>
                  {isPinned ? <Pill label="Pinned" tone="emerald" /> : null}
                  {post.circleName && post.circleId ? (
                    <Pressable
                      onPress={() => {
                        dispatch({ type: 'OPEN_CIRCLE', id: post.circleId ?? null });
                        navigate('circles');
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`Open circle ${post.circleName}`}
                      style={({ pressed }) => [
                        styles.circleBadgeBtn,
                        { opacity: pressed ? 0.8 : 1 },
                      ]}
                    >
                      <Pill label={post.circleName} tone="info" />
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={() => setExpandedSparkPostId(isSparkOpen ? null : post.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Spark Engine score ${score}. Tap to ${isSparkOpen ? 'hide' : 'view'} ranking breakdown`}
                    style={({ pressed }) => [
                      styles.sparkBadgeBtn,
                      { opacity: pressed ? 0.8 : 1 },
                    ]}
                  >
                    <Pill label={`Spark ${score.toFixed(1)}`} tone="emerald" />
                  </Pressable>
                </View>

                {isSparkOpen ? (
                  <View
                    style={[
                      styles.sparkBreakdown,
                      {
                        backgroundColor: palette.deepSurface,
                        borderColor: palette.emeraldBorder,
                      },
                    ]}
                  >
                    <Text style={[styles.sparkHeading, { color: palette.emeraldBright }]}>
                      Spark Engine v1.0 · Shield Verified ({score.toFixed(2)} / 100)
                    </Text>
                    <Text style={[styles.sparkFormula, { color: palette.textSecondary }]}>
                      Interest (30%): {signals.interest} · Connection (25%): {signals.connection} · Quality (15%): {signals.quality}
                    </Text>
                    <Text style={[styles.sparkFormula, { color: palette.textSecondary }]}>
                      Engagement (10%): {signals.engagement} · Freshness (10%): {signals.freshness} · Discovery (10%): {signals.discovery}
                    </Text>
                  </View>
                ) : null}

                {/* Post header */}
                <View style={styles.postHeader}>
                  <Pressable
                    onPress={() => dispatch({ type: 'OPEN_PROFILE', userId: post.authorId })}
                    accessibilityRole="button"
                    accessibilityLabel={`View profile for ${post.authorName}`}
                    style={({ pressed }) => [
                      styles.postAuthorRow,
                      { opacity: pressed ? 0.8 : 1 },
                    ]}
                  >
                    <Avatar
                      initials={post.authorInitials}
                      color={post.authorColor}
                      size={44}
                      ring={state.friendIds.includes(post.authorId)}
                    />
                    <View style={styles.postAuthorMeta}>
                      <Text
                        numberOfLines={1}
                        style={[styles.authorName, { color: palette.textPrimary }]}
                      >
                        {post.authorName}
                        {state.friendIds.includes(post.authorId) ? ' · Friend' : ''}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.authorHandle, { color: palette.textMuted }]}
                      >
                        @{post.authorHandle} · {post.createdAtLabel}
                      </Text>
                    </View>
                  </Pressable>

                  <View style={styles.postHeaderRight}>
                    <Pill label={audience.label} tone={audience.tone} />
                    <Pressable
                      onPress={() => openSafetyModal(post)}
                      accessibilityRole="button"
                      accessibilityLabel={`Safety options for ${post.authorName}'s post`}
                      style={({ pressed }) => [
                        styles.moreBtn,
                        {
                          backgroundColor: palette.deepSurface,
                          borderColor: palette.borderSubtle,
                          opacity: pressed ? 0.75 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.moreBtnText, { color: palette.textSecondary }]}>⋯</Text>
                    </Pressable>
                  </View>
                </View>

                {/* Post body */}
                <Text style={[styles.postBody, { color: palette.textPrimary }]}>{post.body}</Text>

                {/* Tags */}
                {post.tags.length > 0 ? (
                  <View style={styles.tagsRow}>
                    {post.tags.map((tag) => {
                      const active =
                        searchQuery.trim().toLowerCase() === `#${tag}`.toLowerCase();
                      return (
                        <Pressable
                          key={tag}
                          onPress={() => toggleTagSearch(tag)}
                          accessibilityRole="button"
                          accessibilityLabel={`Filter feed by tag ${tag}`}
                          style={({ pressed }) => [
                            styles.tagChip,
                            {
                              backgroundColor: active
                                ? palette.emeraldSoft
                                : palette.deepSurface,
                              borderColor: active
                                ? palette.emeraldBorder
                                : palette.borderSubtle,
                              opacity: pressed ? 0.8 : 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.tagText,
                              { color: active ? palette.emeraldBright : palette.info },
                            ]}
                          >
                            #{tag}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}

                {/* Uploaded Photo or Video (Local Demo) */}
                {post.media ? (
                  <View style={styles.mediaWrap}>
                    <PostMediaView media={post.media} />
                  </View>
                ) : post.mediaTone ? (
                  <View style={styles.mediaWrap}>
                    <OrbitalArt
                      tone={post.mediaTone}
                      height={172}
                      label={post.mediaLabel}
                    />
                  </View>
                ) : null}

                {/* Interactive Poll */}
                {post.poll ? (
                  <View
                    style={[
                      styles.pollCard,
                      {
                        backgroundColor: palette.deepSurface,
                        borderColor: palette.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.pollHeader}>
                      <Text style={[styles.pollQuestion, { color: palette.textPrimary }]}>
                        {post.poll.question}
                      </Text>
                      <Text style={[styles.pollMeta, { color: palette.textMuted }]}>
                        {totalPollVotes} {totalPollVotes === 1 ? 'vote' : 'votes'} · local demo
                      </Text>
                    </View>

                    {post.poll.options.map((opt) => {
                      const pct =
                        totalPollVotes > 0
                          ? Math.round((opt.votes / totalPollVotes) * 100)
                          : 0;
                      const isVoted = post.poll?.votedOptionId === opt.id;
                      const showBar = Boolean(post.poll?.votedOptionId) || totalPollVotes > 0;

                      return (
                        <Pressable
                          key={opt.id}
                          onPress={() =>
                            dispatch({ type: 'VOTE_POLL', postId: post.id, optionId: opt.id })
                          }
                          accessibilityRole="button"
                          accessibilityState={{ selected: isVoted }}
                          accessibilityLabel={`Vote for ${opt.label}, currently ${pct} percent with ${opt.votes} votes`}
                          style={({ pressed }) => [
                            styles.pollOption,
                            {
                              backgroundColor: palette.inputSurface,
                              borderColor: isVoted
                                ? palette.emeraldBorder
                                : palette.borderSubtle,
                              opacity: pressed ? 0.85 : 1,
                            },
                          ]}
                        >
                          {showBar ? (
                            <View
                              style={[
                                styles.pollBarFill,
                                {
                                  width: `${pct}%`,
                                  backgroundColor: isVoted
                                    ? palette.emeraldSoft
                                    : palette.elevatedSurface,
                                },
                              ]}
                            />
                          ) : null}
                          <View style={styles.pollOptionContent}>
                            <Text
                              style={[
                                styles.pollOptionLabel,
                                {
                                  color: isVoted ? palette.emeraldBright : palette.textPrimary,
                                  fontWeight: isVoted ? '700' : '600',
                                },
                              ]}
                            >
                              {isVoted ? '✓ ' : ''}
                              {opt.label}
                            </Text>
                            <Text
                              style={[
                                styles.pollOptionPct,
                                { color: isVoted ? palette.emeraldBright : palette.textSecondary },
                              ]}
                            >
                              {pct}%
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}

                {/* Post actions bar */}
                <View style={[styles.actionsRow, { borderTopColor: palette.borderSubtle }]}>
                  <Pressable
                    onPress={() => dispatch({ type: 'TOGGLE_LIKE', postId: post.id })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: post.likedByMe }}
                    accessibilityLabel={`${post.likedByMe ? 'Unlike' : 'Like'} post, ${post.likesCount} likes`}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: post.likedByMe ? palette.emeraldSoft : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: post.likedByMe ? palette.emeraldBright : palette.textSecondary },
                      ]}
                    >
                      {post.likedByMe ? '♥' : '♡'} {post.likesCount}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => dispatch({ type: 'TOGGLE_RESPARK', postId: post.id })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: post.resparkedByMe }}
                    accessibilityLabel={`${post.resparkedByMe ? 'Undo Re-Spark' : 'Re-Spark'} post, ${post.resparkCount} re-sparks`}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: post.resparkedByMe ? palette.infoSoft : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: post.resparkedByMe ? palette.info : palette.textSecondary },
                      ]}
                    >
                      ↻ {post.resparkCount}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      setOpenCommentsPostId((prev) => (prev === post.id ? null : post.id))
                    }
                    accessibilityRole="button"
                    accessibilityState={{ expanded: isCommentsOpen }}
                    accessibilityLabel={`Comments, ${post.comments.length} replies`}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: isCommentsOpen ? palette.elevatedSurface : 'transparent',
                      },
                    ]}
                  >
                    <Text style={[styles.actionBtnText, { color: palette.textSecondary }]}>
                      💬 {post.comments.length}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => dispatch({ type: 'TOGGLE_SAVE', postId: post.id })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: post.savedByMe }}
                    accessibilityLabel={post.savedByMe ? 'Remove bookmark' : 'Bookmark post'}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: post.savedByMe ? palette.warningSoft : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: post.savedByMe ? palette.warning : palette.textSecondary },
                      ]}
                    >
                      {post.savedByMe ? 'Saved' : 'Save'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => dispatch({ type: 'PIN_POST', postId: post.id })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isPinned }}
                    accessibilityLabel={isPinned ? 'Pinned to My Space' : 'Pin to My Space'}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: isPinned ? palette.emeraldSoft : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionBtnText,
                        { color: isPinned ? palette.emeraldBright : palette.textSecondary },
                      ]}
                    >
                      {isPinned ? 'Pinned' : 'Pin'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() =>
                      showToast(`Share preview copied (demo): sparzi.demo/spark/${post.id}`)
                    }
                    accessibilityRole="button"
                    accessibilityLabel="Share post link preview"
                    style={styles.actionBtn}
                  >
                    <Text style={[styles.actionBtnText, { color: palette.textSecondary }]}>
                      Share
                    </Text>
                  </Pressable>
                </View>

                {/* Comment Drawer */}
                {isCommentsOpen ? (
                  <View
                    style={[
                      styles.commentDrawer,
                      {
                        backgroundColor: palette.deepSurface,
                        borderColor: palette.borderSubtle,
                      },
                    ]}
                  >
                    <Text style={[styles.commentDrawerTitle, { color: palette.textPrimary }]}>
                      Replies ({post.comments.length})
                    </Text>

                    {post.comments.length === 0 ? (
                      <Text style={[styles.commentEmpty, { color: palette.textMuted }]}>
                        No replies yet. Start a thoughtful conversation below.
                      </Text>
                    ) : (
                      post.comments.map((cm) => (
                        <View
                          key={cm.id}
                          style={[
                            styles.commentItem,
                            {
                              backgroundColor: palette.inputSurface,
                              borderColor: palette.borderSubtle,
                            },
                          ]}
                        >
                          <Pressable
                            onPress={() => dispatch({ type: 'OPEN_PROFILE', userId: cm.authorId })}
                            accessibilityRole="button"
                            accessibilityLabel={`View profile for ${cm.authorName}`}
                            style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}
                          >
                            <Text style={[styles.commentAuthor, { color: palette.textPrimary }]}>
                              {cm.authorName}{' '}
                              <Text style={{ color: palette.textMuted, fontWeight: '500' }}>
                                @{cm.authorHandle} · {cm.createdAtLabel}
                              </Text>
                            </Text>
                            {cm.isBot ? <Pill label="Demo bot" tone="info" /> : null}
                          </Pressable>
                          <Text style={[styles.commentBody, { color: palette.textSecondary }]}>
                            {cm.body}
                          </Text>
                        </View>
                      ))
                    )}

                    <View style={styles.commentComposer}>
                      <TextInput
                        value={commentDrafts[post.id] ?? ''}
                        onChangeText={(text) => {
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: text }));
                          if (commentErrors[post.id]) {
                            setCommentErrors((prev) => {
                              const next = { ...prev };
                              delete next[post.id];
                              return next;
                            });
                          }
                        }}
                        placeholder="Add a reply (local demo)..."
                        placeholderTextColor={palette.textMuted}
                        maxLength={280}
                        accessibilityLabel={`Write a reply to ${post.authorName}'s post`}
                        style={[
                          styles.commentInput,
                          {
                            backgroundColor: palette.inputSurface,
                            borderColor: commentErrors[post.id]
                              ? palette.danger
                              : palette.borderSubtle,
                            color: palette.textPrimary,
                          },
                        ]}
                      />
                      <ActionButton
                        label="Reply"
                        variant="primary"
                        compact
                        onPress={() => handleSubmitComment(post.id)}
                        accessibilityLabel="Send reply"
                      />
                    </View>
                    {commentErrors[post.id] ? (
                      <Text style={[styles.inlineError, { color: palette.danger }]}>
                        {commentErrors[post.id]}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })
        )}

        {canInfiniteScroll ? (
          <View style={styles.infiniteFooter}>
            {showSparkBreak ? (
              <View
                accessibilityRole="summary"
                style={[
                  styles.sparkBreakCard,
                  { backgroundColor: palette.emeraldSoft, borderColor: palette.emeraldBorder },
                ]}
              >
                <Text style={[styles.sparkBreakTitle, { color: palette.emeraldBright }]}>
                  Mindful Spark Break
                </Text>
                <Text style={[styles.sparkBreakBody, { color: palette.textSecondary }]}>
                  You&apos;ve explored {rankedPosts.length} demo sparks. Take a quick stretch anytime — or keep scrolling.
                </Text>
                <ActionButton
                  label="Got it"
                  variant="secondary"
                  compact
                  onPress={() => setDismissedBreakAt(rankedPosts.length)}
                  accessibilityLabel="Dismiss mindful break reminder"
                />
              </View>
            ) : null}

            <View
              style={[
                styles.loadMoreCard,
                { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
              ]}
            >
              {isLoadingMore ? (
                <View style={styles.loadingRow} accessibilityLiveRegion="polite">
                  <ActivityIndicator size="small" color={palette.emeraldBright} />
                  <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
                    Loading more demo sparks…
                  </Text>
                </View>
              ) : (
                <Text style={[styles.loadingText, { color: palette.textMuted }]}>
                  Showing {rankedPosts.length} demo sparks · Scroll for more
                </Text>
              )}
              <ActionButton
                label={isLoadingMore ? 'Loading…' : 'Load more sparks'}
                variant="secondary"
                compact
                onPress={triggerLoadMore}
                disabled={isLoadingMore}
                accessibilityLabel="Load more fictional demo sparks"
              />
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* Story Viewer Modal */}
      <Modal
        visible={activeStory !== null}
        transparent
        animationType={animationType}
        onRequestClose={() => setActiveStoryIndex(null)}
      >
        <View style={styles.modalBackdrop}>
          {activeStory ? (
            <View
              style={[
                styles.modalCard,
                { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
              ]}
            >
              {/* Story progress indicators */}
              <View style={styles.storyProgressRow}>
                {visibleStories.map((st, idx) => (
                  <View
                    key={st.id}
                    style={[
                      styles.storyProgressSeg,
                      {
                        backgroundColor:
                          idx === activeStoryIndex
                            ? palette.emeraldBright
                            : st.seen
                              ? palette.textMuted
                              : palette.borderSubtle,
                      },
                    ]}
                  />
                ))}
              </View>

              <View style={styles.storyModalHeader}>
                <View style={styles.postAuthorRow}>
                  <Avatar
                    initials={activeStory.initials}
                    color={activeStory.color}
                    size={42}
                    ring
                  />
                  <View>
                    <Text style={[styles.authorName, { color: palette.textPrimary }]}>
                      {activeStory.authorName}
                    </Text>
                    <Text style={[styles.authorHandle, { color: palette.textMuted }]}>
                      {activeStory.createdAtLabel} · Story
                    </Text>
                  </View>
                </View>
                <ActionButton
                  label="Close"
                  variant="ghost"
                  compact
                  onPress={() => setActiveStoryIndex(null)}
                  accessibilityLabel="Close story viewer"
                />
              </View>

              <OrbitalArt
                tone={activeStory.tone}
                height={184}
                label={activeStory.title}
              />

              <Text style={[styles.storyModalTitle, { color: palette.textPrimary }]}>
                {activeStory.title}
              </Text>
              <Text style={[styles.storyModalBody, { color: palette.textSecondary }]}>
                {activeStory.body}
              </Text>

              <View style={styles.modalFooterRow}>
                <ActionButton
                  label="Previous"
                  variant="secondary"
                  disabled={activeStoryIndex === 0}
                  onPress={() => stepStory(-1)}
                  accessibilityLabel="Previous story"
                />
                <ActionButton
                  label={
                    activeStoryIndex !== null && activeStoryIndex < visibleStories.length - 1
                      ? 'Next Spark'
                      : 'Done'
                  }
                  variant="primary"
                  onPress={() => stepStory(1)}
                  accessibilityLabel="Next story"
                />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Mute / Block / Report Safety Modal */}
      <Modal
        visible={safetyPost !== null}
        transparent
        animationType={animationType}
        onRequestClose={() => setSafetyPost(null)}
      >
        <View style={styles.modalBackdrop}>
          {safetyPost ? (
            <ScrollView
              contentContainerStyle={styles.modalScrollCenter}
              keyboardShouldPersistTaps="handled"
            >
              <View
                style={[
                  styles.modalCard,
                  { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
                ]}
              >
                <View style={styles.storyModalHeader}>
                  <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
                    Safety & Moderation
                  </Text>
                  <ActionButton
                    label="Close"
                    variant="ghost"
                    compact
                    onPress={() => setSafetyPost(null)}
                    accessibilityLabel="Close safety modal"
                  />
                </View>

                <Text style={[styles.modalSub, { color: palette.textSecondary }]}>
                  Actions on @{safetyPost.authorHandle} apply locally in Demo Mode only.
                </Text>

                {safetyPost.authorId !== state.currentUser?.id ? (
                  <View style={styles.safetyActionsPair}>
                    <ActionButton
                      label={`Mute @${safetyPost.authorHandle}`}
                      variant="secondary"
                      onPress={handleMuteAuthor}
                      accessibilityLabel={`Mute ${safetyPost.authorName}`}
                    />
                    <ActionButton
                      label={`Block @${safetyPost.authorHandle}`}
                      variant="danger"
                      onPress={handleBlockAuthor}
                      accessibilityLabel={`Block ${safetyPost.authorName}`}
                    />
                  </View>
                ) : (
                  <Pill label="This is your own demo spark" tone="neutral" />
                )}

                <View style={[styles.reportBox, { borderTopColor: palette.borderSubtle }]}>
                  <Text style={[styles.reportHeading, { color: palette.textPrimary }]}>
                    Report this post (Simulated)
                  </Text>
                  <View style={styles.reasonWrap}>
                    {REPORT_REASONS.map((reason) => {
                      const selected = reportReason === reason;
                      return (
                        <Pressable
                          key={reason}
                          onPress={() => setReportReason(reason)}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          accessibilityLabel={`Report reason: ${reason}`}
                          style={[
                            styles.reasonChip,
                            {
                              backgroundColor: selected
                                ? palette.dangerSoft
                                : palette.deepSurface,
                              borderColor: selected ? palette.danger : palette.borderSubtle,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.reasonText,
                              { color: selected ? palette.danger : palette.textSecondary },
                            ]}
                          >
                            {reason}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <TextInput
                    value={reportNote}
                    onChangeText={setReportNote}
                    placeholder="Optional note (avoid real personal info)"
                    placeholderTextColor={palette.textMuted}
                    maxLength={80}
                    accessibilityLabel="Optional report note"
                    style={[
                      styles.reportInput,
                      {
                        backgroundColor: palette.inputSurface,
                        borderColor: palette.borderSubtle,
                        color: palette.textPrimary,
                      },
                    ]}
                  />
                  <ActionButton
                    label="Submit Simulated Report"
                    variant="primary"
                    onPress={handleSubmitReport}
                    accessibilityLabel="Submit simulated safety report"
                  />
                </View>
              </View>
            </ScrollView>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl + 16,
    gap: spacing.lg,
  },
  safetyBanner: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  safetyBannerTextWrap: { flex: 1, gap: 2 },
  safetyBannerTitle: { ...typeScale.bodyStrong },
  safetyBannerBody: { ...typeScale.caption },
  sectionBlock: { gap: spacing.sm },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { ...typeScale.subtitle },
  storiesRow: { gap: spacing.md, paddingVertical: spacing.xs },
  storyCard: {
    width: 68,
    minHeight: touchTargetMin,
    alignItems: 'center',
    gap: spacing.xs,
  },
  storyAvatarWrap: { position: 'relative' },
  storyNewDot: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 12,
    height: 12,
    borderRadius: radii.pill,
    borderWidth: 2,
  },
  storyName: { ...typeScale.caption, textAlign: 'center' },
  controlsBlock: { gap: spacing.sm },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    minHeight: touchTargetMin + 4,
  },
  searchInput: {
    flex: 1,
    ...typeScale.body,
    paddingVertical: spacing.sm,
    minHeight: touchTargetMin,
  },
  clearSearchBtn: {
    minWidth: touchTargetMin,
    minHeight: touchTargetMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearSearchText: { fontSize: 16, fontWeight: '700' },
  filterRow: { gap: spacing.sm },
  filterChip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipText: { ...typeScale.caption, fontWeight: '700' },
  hiddenNotice: {
    minHeight: touchTargetMin,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  hiddenNoticeText: { ...typeScale.caption },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyTitle: { ...typeScale.subtitle },
  emptyBody: { ...typeScale.body, textAlign: 'center' },
  postCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  metaTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  circleBadgeBtn: {
    minHeight: touchTargetMin,
    justifyContent: 'center',
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  postAuthorRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  postAuthorMeta: { flex: 1 },
  authorName: { ...typeScale.bodyStrong },
  authorHandle: { ...typeScale.caption },
  postHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  moreBtn: {
    minWidth: touchTargetMin,
    minHeight: touchTargetMin,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreBtnText: { fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  postBody: { ...typeScale.body },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tagChip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tagText: { ...typeScale.caption, fontWeight: '700' },
  mediaWrap: {
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  pollCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  pollHeader: { gap: 2 },
  pollQuestion: { ...typeScale.bodyStrong },
  pollMeta: { ...typeScale.micro },
  pollOption: {
    minHeight: touchTargetMin,
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
    position: 'relative',
  },
  pollBarFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  pollOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  pollOptionLabel: { ...typeScale.caption, flex: 1 },
  pollOptionPct: { ...typeScale.caption, fontWeight: '800' },
  actionsRow: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  actionBtn: {
    minHeight: touchTargetMin,
    minWidth: touchTargetMin,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: { ...typeScale.caption, fontWeight: '700' },
  commentDrawer: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  commentDrawerTitle: { ...typeScale.caption, fontWeight: '800' },
  commentEmpty: { ...typeScale.caption },
  commentItem: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: 2,
  },
  commentAuthor: { ...typeScale.caption, fontWeight: '700' },
  commentBody: { ...typeScale.caption },
  commentComposer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  commentInput: {
    flex: 1,
    minHeight: touchTargetMin,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typeScale.caption,
  },
  inlineError: { ...typeScale.caption, fontWeight: '600' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.82)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalScrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  modalCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  storyProgressRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  storyProgressSeg: {
    flex: 1,
    height: 4,
    borderRadius: radii.pill,
  },
  storyModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  storyModalTitle: { ...typeScale.title },
  storyModalBody: { ...typeScale.body },
  modalFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  modalTitle: { ...typeScale.title },
  modalSub: { ...typeScale.caption },
  safetyActionsPair: { gap: spacing.sm },
  reportBox: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  reportHeading: { ...typeScale.bodyStrong },
  reasonWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  reasonChip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonText: { ...typeScale.caption, fontWeight: '700' },
  reportInput: {
    minHeight: touchTargetMin,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    ...typeScale.caption,
  },
  sparkBadgeBtn: {
    marginLeft: 'auto',
    minHeight: 30,
    justifyContent: 'center',
  },
  sparkBreakdown: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 3,
  },
  sparkHeading: {
    ...typeScale.micro,
    fontWeight: '800',
  },
  sparkFormula: {
    ...typeScale.micro,
  },
  quickComposer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 54,
    paddingLeft: spacing.sm,
    paddingRight: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  quickComposerText: {
    ...typeScale.body,
    flex: 1,
  },
  quickComposerIcon: {
    fontSize: 22,
    fontWeight: '800',
    paddingHorizontal: 6,
  },
  safetyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  safetyStripText: {
    ...typeScale.micro,
    fontWeight: '800',
  },
  safetyStripLink: {
    ...typeScale.micro,
    fontWeight: '700',
  },
  quickMediaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  quickMediaChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickMediaEmoji: {
    fontSize: 16,
  },
  infiniteFooter: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.lg,
  },
  sparkBreakCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  sparkBreakTitle: {
    ...typeScale.caption,
    fontWeight: '800',
  },
  sparkBreakBody: {
    ...typeScale.caption,
    lineHeight: 19,
  },
  loadMoreCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typeScale.caption,
    textAlign: 'center',
  },
  peopleSearchCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm,
  },
  peopleSearchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  peopleSearchTitle: {
    ...typeScale.caption,
    fontWeight: '800',
  },
  peopleSeeAll: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  peopleMatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  peopleMatchInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
});
