import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PostMediaView } from '../components/PostMediaView.tsx';
import { ActionButton, Avatar, OrbitalArt, Pill } from '../components/Primitives.tsx';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import { MAX_BIO_LENGTH, MAX_NAME_LENGTH, sanitizeText } from '../utils/safety.ts';

type ProfileTab = 'sparks' | 'photos' | 'saved' | 'circles';

export function MySpaceScreen() {
  const { state, palette, dispatch, navigate } = useSparziStore();
  const [activeTab, setActiveTab] = useState<ProfileTab>('sparks');
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const user = state.currentUser;

  const pinnedPost = useMemo(
    () => (user?.pinnedPostId ? state.posts.find((p) => p.id === user.pinnedPostId) ?? null : null),
    [state.posts, user?.pinnedPostId],
  );

  const mySparks = useMemo(
    () => (user ? state.posts.filter((p) => p.authorId === user.id) : []),
    [state.posts, user],
  );

  const photoPosts = useMemo(
    () => state.posts.filter((p) => Boolean(p.media?.uri || p.mediaTone)),
    [state.posts],
  );

  const savedPosts = useMemo(() => state.posts.filter((p) => p.savedByMe), [state.posts]);
  const savedWatch = useMemo(() => state.watchItems.filter((w) => w.savedByMe), [state.watchItems]);
  const joinedCircles = useMemo(() => state.circles.filter((c) => c.isJoined), [state.circles]);

  if (!user) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor: palette.baseBg }]}>
        <Text style={[typeScale.title, { color: palette.textPrimary }]}>My Space</Text>
        <Text style={[typeScale.body, { color: palette.textSecondary, textAlign: 'center' }]}>
          Sign in to a fictional demo persona to manage your profile and saved sparks.
        </Text>
        <ActionButton label="Go to Welcome" onPress={() => navigate('welcome')} />
      </View>
    );
  }

  const openEditModal = () => {
    setDraftName(user.displayName);
    setDraftBio(user.bio);
    setFormError(null);
    setEditOpen(true);
  };

  const handleSaveProfile = () => {
    const cleanName = sanitizeText(draftName, MAX_NAME_LENGTH);
    if (cleanName.length < 2) {
      setFormError('Display name must be at least 2 characters.');
      return;
    }
    const cleanBio = sanitizeText(draftBio, MAX_BIO_LENGTH);
    dispatch({
      type: 'UPDATE_PROFILE',
      patch: { displayName: cleanName, bio: cleanBio },
    });
    setEditOpen(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.baseBg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.heroCard,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <OrbitalArt tone="aurora" height={106} />
          <View style={styles.profileBody}>
            <View style={styles.avatarRow}>
              <View style={styles.avatarOverlap}>
                <Avatar initials={user.initials} color={user.avatarColor} size={74} ring />
              </View>
              <View style={styles.badgeRow}>
                <Pill label={state.settings.privateProfile ? 'Private' : 'Public'} tone="neutral" />
                {state.settings.youthSafetyMode && <Pill label="Youth Safety" tone="info" />}
              </View>
            </View>

            <View style={styles.identityBlock}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[typeScale.title, { color: palette.textPrimary }]}>
                  {user.displayName}
                </Text>
                {user.isVerifiedDemo && (
                  <View
                    accessibilityLabel="Verified demo account"
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      backgroundColor: palette.verifiedBlue,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: '#031524', fontSize: 12, fontWeight: '900' }}>✓</Text>
                  </View>
                )}
              </View>
              <Text style={[typeScale.caption, { color: palette.textMuted }]}>@{user.handle}</Text>
              <Text style={[typeScale.body, { color: palette.textSecondary, marginTop: spacing.xs }]}>
                {user.bio}
              </Text>
            </View>

            <View style={styles.statsRow}>
              {[
                { label: 'Sparks', value: user.sparksCount },
                { label: 'Friends', value: state.friendIds.length, onPress: () => navigate('people') },
                { label: 'Followers', value: user.followersCount },
              ].map((stat) =>
                stat.onPress ? (
                  <Pressable
                    key={stat.label}
                    onPress={stat.onPress}
                    accessibilityRole="button"
                    accessibilityLabel={`Open friends list, ${stat.value} friends`}
                    style={[
                      styles.statBox,
                      { backgroundColor: palette.deepSurface, borderColor: palette.emeraldBorder },
                    ]}
                  >
                    <Text style={[typeScale.subtitle, { color: palette.emeraldBright }]}>
                      {stat.value.toLocaleString()}
                    </Text>
                    <Text style={[typeScale.micro, { color: palette.textMuted }]}>{stat.label}</Text>
                  </Pressable>
                ) : (
                  <View
                    key={stat.label}
                    style={[
                      styles.statBox,
                      { backgroundColor: palette.deepSurface, borderColor: palette.borderSubtle },
                    ]}
                  >
                    <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
                      {stat.value.toLocaleString()}
                    </Text>
                    <Text style={[typeScale.micro, { color: palette.textMuted }]}>{stat.label}</Text>
                  </View>
                ),
              )}
            </View>

            <View style={styles.interestsRow}>
              {user.interests.map((interest) => (
                <View
                  key={interest}
                  style={[
                    styles.interestChip,
                    { backgroundColor: palette.elevatedSurface, borderColor: palette.borderSubtle },
                  ]}
                >
                  <Text style={[typeScale.caption, { color: palette.textPrimary }]}>{interest}</Text>
                </View>
              ))}
            </View>

            <View style={styles.actionRow}>
              <View style={styles.flexOne}>
                <ActionButton
                  label="Edit Profile"
                  variant="primary"
                  onPress={openEditModal}
                  accessibilityLabel="Edit profile name and bio"
                />
              </View>
              <View style={styles.flexOne}>
                <ActionButton
                  label="Settings"
                  variant="secondary"
                  onPress={() => navigate('settings')}
                  accessibilityLabel="Open Settings and Privacy"
                />
              </View>
            </View>
            <ActionButton
              label={
                state.incomingFriendIds.length > 0
                  ? `Find Friends (${state.incomingFriendIds.length} request)`
                  : 'Find Friends & Profiles'
              }
              variant="secondary"
              compact
              onPress={() => navigate('people')}
              accessibilityLabel="Search and find demo friends"
            />
          </View>
        </View>

        {pinnedPost && (
          <View
            style={[
              styles.card,
              { backgroundColor: palette.cardSurface, borderColor: palette.emeraldBorder },
            ]}
          >
            <View style={styles.rowBetween}>
              <Pill label="📌 Pinned Spark" tone="emerald" />
              <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                {pinnedPost.createdAtLabel}
              </Text>
            </View>
            <Text style={[typeScale.body, { color: palette.textPrimary }]}>{pinnedPost.body}</Text>
            {pinnedPost.media ? (
              <PostMediaView media={pinnedPost.media} maxHeight={220} />
            ) : pinnedPost.mediaTone ? (
              <OrbitalArt
                tone={pinnedPost.mediaTone}
                height={108}
                label={pinnedPost.mediaLabel ?? 'Pinned artwork'}
              />
            ) : null}
            <View style={styles.rowWrap}>
              {pinnedPost.tags.map((tag) => (
                <Pill key={tag} label={`#${tag}`} tone="info" />
              ))}
            </View>
            <Text style={[typeScale.caption, { color: palette.textMuted }]}>
              {pinnedPost.likesCount} likes · {pinnedPost.resparkCount} re-sparks ·{' '}
              {pinnedPost.comments.length} replies
            </Text>
          </View>
        )}

        <View
          style={[
            styles.tabBar,
            {
              backgroundColor: 'transparent',
              borderColor: 'transparent',
              borderBottomWidth: 1,
              borderBottomColor: palette.borderSubtle,
              borderRadius: 0,
              padding: 0,
            },
          ]}
        >
          {(
            [
              { id: 'sparks', label: `Posts (${mySparks.length})` },
              { id: 'photos', label: `Photos (${photoPosts.length})` },
              { id: 'saved', label: `Saved (${savedPosts.length + savedWatch.length})` },
              { id: 'circles', label: `Circles (${joinedCircles.length})` },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={[
                  styles.tabButton,
                  {
                    backgroundColor: 'transparent',
                    borderColor: 'transparent',
                    borderBottomWidth: active ? 2.5 : 0,
                    borderBottomColor: active ? palette.emeraldBright : 'transparent',
                    borderRadius: 0,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    typeScale.caption,
                    {
                      color: active ? palette.emeraldBright : palette.textSecondary,
                      fontWeight: active ? '800' : '600',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'photos' && (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 6,
            }}
          >
            {photoPosts.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { width: '100%', backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                ]}
              >
                <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                  No photos yet
                </Text>
                <ActionButton label="Share a Photo" compact onPress={() => navigate('create')} />
              </View>
            ) : (
              photoPosts.map((post) => (
                <Pressable
                  key={`grid-${post.id}`}
                  onPress={() => navigate('home')}
                  accessibilityRole="button"
                  accessibilityLabel={`Open photo post by ${post.authorName}`}
                  style={{
                    width: '32%',
                    aspectRatio: 1,
                    borderRadius: radii.sm,
                    overflow: 'hidden',
                    borderWidth: 1,
                    borderColor: palette.borderSubtle,
                    backgroundColor: palette.deepSurface,
                  }}
                >
                  {post.media ? (
                    <PostMediaView media={post.media} maxHeight={120} />
                  ) : post.mediaTone ? (
                    <OrbitalArt tone={post.mediaTone} height={120} />
                  ) : null}
                </Pressable>
              ))
            )}
          </View>
        )}

        {activeTab === 'sparks' && (
          <View style={styles.listGap}>
            {mySparks.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                ]}
              >
                <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                  No sparks published yet
                </Text>
                <Text style={[typeScale.caption, { color: palette.textSecondary, textAlign: 'center' }]}>
                  Your local demo sparks will appear right here.
                </Text>
                <ActionButton
                  label="Create a Spark"
                  compact
                  onPress={() => navigate('create')}
                />
              </View>
            ) : (
              mySparks.map((post) => {
                const isPinned = user.pinnedPostId === post.id;
                return (
                  <View
                    key={post.id}
                    style={[
                      styles.card,
                      { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                        {post.circleName ? `${post.circleName} · ` : ''}
                        {post.createdAtLabel}
                      </Text>
                      <Pill label={isPinned ? 'Pinned' : post.audience} tone={isPinned ? 'emerald' : 'neutral'} />
                    </View>
                    <Text style={[typeScale.body, { color: palette.textPrimary }]}>{post.body}</Text>
                    {post.media ? (
                      <PostMediaView media={post.media} maxHeight={220} />
                    ) : null}
                    <View style={styles.postActionRow}>
                      <ActionButton
                        label={`${post.likedByMe ? '♥' : '♡'} ${post.likesCount}`}
                        variant={post.likedByMe ? 'primary' : 'ghost'}
                        compact
                        onPress={() => dispatch({ type: 'TOGGLE_LIKE', postId: post.id })}
                      />
                      <ActionButton
                        label={isPinned ? 'Pinned' : 'Pin to Space'}
                        variant={isPinned ? 'secondary' : 'ghost'}
                        compact
                        disabled={isPinned}
                        onPress={() => dispatch({ type: 'PIN_POST', postId: post.id })}
                      />
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {activeTab === 'saved' && (
          <View style={styles.listGap}>
            {savedPosts.length === 0 && savedWatch.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                ]}
              >
                <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                  Nothing saved yet
                </Text>
                <Text style={[typeScale.caption, { color: palette.textSecondary, textAlign: 'center' }]}>
                  Tap Save on any spark or Watch clip to keep it close.
                </Text>
              </View>
            ) : (
              <>
                {savedPosts.map((post) => (
                  <View
                    key={post.id}
                    style={[
                      styles.card,
                      { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                        {post.authorName}
                      </Text>
                      <Pill label="Saved Spark" tone="info" />
                    </View>
                    <Text style={[typeScale.body, { color: palette.textSecondary }]}>
                      {post.body}
                    </Text>
                    <View style={styles.postActionRow}>
                      <ActionButton
                        label="Remove"
                        variant="ghost"
                        compact
                        onPress={() => dispatch({ type: 'TOGGLE_SAVE', postId: post.id })}
                        accessibilityLabel={`Remove saved spark by ${post.authorName}`}
                      />
                    </View>
                  </View>
                ))}
                {savedWatch.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.card,
                      { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                    ]}
                  >
                    <OrbitalArt tone={item.tone} height={96} label={`${item.category} · ${item.durationLabel}`} />
                    <View style={styles.rowBetween}>
                      <Text style={[typeScale.bodyStrong, styles.flexOne, { color: palette.textPrimary }]}>
                        {item.title}
                      </Text>
                      <Pill label="Watch" tone="emerald" />
                    </View>
                    <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                      {item.creatorName} · {item.viewsLabel}
                    </Text>
                    <View style={styles.postActionRow}>
                      <ActionButton
                        label="Remove"
                        variant="ghost"
                        compact
                        onPress={() => dispatch({ type: 'TOGGLE_WATCH_SAVE', watchId: item.id })}
                        accessibilityLabel={`Remove saved clip ${item.title}`}
                      />
                    </View>
                  </View>
                ))}
              </>
            )}
          </View>
        )}

        {activeTab === 'circles' && (
          <View style={styles.listGap}>
            {joinedCircles.length === 0 ? (
              <View
                style={[
                  styles.emptyCard,
                  { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                ]}
              >
                <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                  No Circles joined yet
                </Text>
                <ActionButton
                  label="Explore Circles"
                  compact
                  onPress={() => navigate('circles')}
                />
              </View>
            ) : (
              joinedCircles.map((circle) => (
                <View
                  key={circle.id}
                  style={[
                    styles.card,
                    { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
                        {circle.name}
                      </Text>
                      <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                        {circle.category} · {circle.memberCount.toLocaleString()} members
                      </Text>
                    </View>
                    <Pill label="Joined" tone="emerald" />
                  </View>
                  <Text style={[typeScale.body, { color: palette.textSecondary }]}>
                    {circle.description}
                  </Text>
                  <View style={styles.postActionRow}>
                    <ActionButton
                      label="Open Circle"
                      variant="secondary"
                      compact
                      onPress={() => {
                        navigate('circles');
                        dispatch({ type: 'OPEN_CIRCLE', id: circle.id });
                      }}
                    />
                    <ActionButton
                      label="Leave"
                      variant="ghost"
                      compact
                      onPress={() => dispatch({ type: 'TOGGLE_CIRCLE_JOIN', circleId: circle.id })}
                    />
                  </View>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={editOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setEditOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
            ]}
          >
            <Text style={[typeScale.title, { color: palette.textPrimary }]}>Edit Profile</Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
              Changes stay locally inside Demo Mode.
            </Text>

            <View style={styles.fieldGroup}>
              <Text style={[typeScale.caption, { color: palette.textPrimary, fontWeight: '700' }]}>
                Display Name ({draftName.length}/{MAX_NAME_LENGTH})
              </Text>
              <TextInput
                value={draftName}
                onChangeText={(text) => {
                  setDraftName(text);
                  if (formError) setFormError(null);
                }}
                maxLength={MAX_NAME_LENGTH}
                placeholder="Fictional display name"
                placeholderTextColor={palette.textMuted}
                accessibilityLabel="Display name"
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.inputSurface,
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  },
                ]}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[typeScale.caption, { color: palette.textPrimary, fontWeight: '700' }]}>
                Bio ({draftBio.length}/{MAX_BIO_LENGTH})
              </Text>
              <TextInput
                value={draftBio}
                onChangeText={setDraftBio}
                maxLength={MAX_BIO_LENGTH}
                multiline
                numberOfLines={3}
                placeholder="Tell your Circles what you are exploring…"
                placeholderTextColor={palette.textMuted}
                accessibilityLabel="Profile bio"
                style={[
                  styles.input,
                  styles.multilineInput,
                  {
                    backgroundColor: palette.inputSurface,
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  },
                ]}
              />
            </View>

            {formError && (
              <Text style={[typeScale.caption, { color: palette.danger }]}>{formError}</Text>
            )}

            <View style={styles.modalActions}>
              <ActionButton label="Cancel" variant="ghost" onPress={() => setEditOpen(false)} />
              <ActionButton label="Save Changes" variant="primary" onPress={handleSaveProfile} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  heroCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  profileBody: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: -34,
    gap: spacing.sm,
  },
  avatarOverlap: { paddingBottom: 2 },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
  },
  identityBlock: { gap: 2 },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statBox: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  interestsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  interestChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  flexOne: { flex: 1 },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tabBar: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  tabButton: {
    flex: 1,
    minHeight: touchTargetMin,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  listGap: { gap: spacing.md },
  postActionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  emptyCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(3, 8, 22, 0.78)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.xl,
    gap: spacing.md,
  },
  fieldGroup: { gap: spacing.xs },
  input: {
    minHeight: touchTargetMin,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typeScale.body,
  },
  multilineInput: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
});
