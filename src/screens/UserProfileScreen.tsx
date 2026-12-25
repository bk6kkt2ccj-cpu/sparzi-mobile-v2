import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PostMediaView } from '../components/PostMediaView.tsx';
import { ActionButton, Avatar, OrbitalArt, Pill } from '../components/Primitives.tsx';
import { findDemoDirectoryProfile } from '../data/demoUsers.ts';
import { radii, spacing, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';

type ProfileViewTab = 'sparks' | 'about';

const REPORT_REASONS = [
  'Harassment or unkind',
  'Impersonation',
  'Safety concern',
  'Spam or scam',
] as const;

export function UserProfileScreen() {
  const { state, palette, dispatch, navigate } = useSparziStore();
  const [tab, setTab] = useState<ProfileViewTab>('sparks');
  const [reportOpen, setReportOpen] = useState(false);

  const profileId = state.selectedProfileId;
  const profile = useMemo(
    () => (profileId ? findDemoDirectoryProfile(profileId) : null),
    [profileId],
  );

  const isFriend = Boolean(profileId && state.friendIds.includes(profileId));
  const isIncoming = Boolean(profileId && state.incomingFriendIds.includes(profileId));
  const isBlocked = Boolean(profileId && state.blockedUserIds.includes(profileId));
  const isMuted = Boolean(profileId && state.mutedUserIds.includes(profileId));

  const userPosts = useMemo(
    () => (profileId ? state.posts.filter((p) => p.authorId === profileId) : []),
    [state.posts, profileId],
  );

  const mutualCircles = useMemo(() => {
    if (!profile) return [];
    return state.circles.filter((c) => profile.mutualCircleIds.includes(c.id));
  }, [state.circles, profile]);

  if (!profile) {
    return (
      <View style={[styles.root, styles.centered, { backgroundColor: palette.baseBg }]}>
        <Text style={[typeScale.title, { color: palette.textPrimary }]}>Profile not found</Text>
        <Text style={[typeScale.caption, { color: palette.textSecondary, textAlign: 'center' }]}>
          Browse Find Friends to pick another fictional demo member.
        </Text>
        <ActionButton
          label="Find Friends"
          variant="primary"
          onPress={() => navigate('people')}
        />
      </View>
    );
  }

  const displayedFollowers = profile.followersCount + (isFriend ? 1 : 0);

  return (
    <View style={[styles.root, { backgroundColor: palette.baseBg }]}>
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
          <OrbitalArt tone={profile.bannerTone} height={116} />
          <View style={styles.profileBody}>
            <View style={styles.avatarRow}>
              <View style={styles.avatarOverlap}>
                <Avatar
                  initials={profile.initials}
                  color={profile.avatarColor}
                  size={74}
                  ring
                />
              </View>
              <View style={styles.badgeRow}>
                {isFriend ? <Pill label="Friend ✓" tone="emerald" /> : null}
                {isIncoming ? <Pill label="Requested You" tone="info" /> : null}
                {isMuted ? <Pill label="Muted" tone="neutral" /> : null}
              </View>
            </View>

            <View style={styles.identityBlock}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[typeScale.title, { color: palette.textPrimary }]}>
                  {profile.displayName}
                </Text>
                {profile.isVerifiedDemo ? (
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
                ) : null}
              </View>
              <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                @{profile.handle} · {profile.joinedLabel}
              </Text>
              <Text style={[typeScale.body, { color: palette.textSecondary, marginTop: spacing.xs }]}>
                {profile.bio}
              </Text>
            </View>

            <View style={styles.statsRow}>
              {[
                { label: 'Sparks', value: Math.max(profile.sparksCount, userPosts.length) },
                { label: 'Followers', value: displayedFollowers },
                { label: 'Circles', value: mutualCircles.length },
              ].map((stat) => (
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
              ))}
            </View>

            {isBlocked ? (
              <View
                style={[
                  styles.blockedBox,
                  { backgroundColor: palette.deepSurface, borderColor: palette.danger },
                ]}
              >
                <Text style={[typeScale.bodyStrong, { color: palette.danger }]}>
                  You blocked {profile.displayName}
                </Text>
                <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
                  Their sparks and direct messages are hidden while blocked.
                </Text>
                <ActionButton
                  label="Unblock Account"
                  variant="secondary"
                  compact
                  onPress={() => dispatch({ type: 'UNBLOCK_USER', userId: profile.id })}
                />
              </View>
            ) : (
              <>
                <View style={styles.actionRow}>
                  <View style={styles.flexOne}>
                    <ActionButton
                      label={
                        isIncoming
                          ? 'Accept Request'
                          : isFriend
                            ? 'Friends ✓'
                            : '+ Add Friend'
                      }
                      variant={isFriend ? 'secondary' : 'primary'}
                      onPress={() => dispatch({ type: 'TOGGLE_FRIEND', userId: profile.id })}
                      accessibilityLabel={
                        isFriend
                          ? `Remove ${profile.displayName} from friends`
                          : `Add ${profile.displayName} as a friend`
                      }
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <ActionButton
                      label="Message"
                      variant="secondary"
                      onPress={() => dispatch({ type: 'START_DM', userId: profile.id })}
                      accessibilityLabel={`Message ${profile.displayName}`}
                    />
                  </View>
                </View>

                <View style={styles.safetyRow}>
                  <ActionButton
                    label={isMuted ? 'Unmute' : 'Mute'}
                    variant="secondary"
                    compact
                    onPress={() =>
                      dispatch({
                        type: isMuted ? 'UNMUTE_USER' : 'MUTE_USER',
                        userId: profile.id,
                      })
                    }
                  />
                  <ActionButton
                    label="Block"
                    variant="secondary"
                    compact
                    onPress={() => dispatch({ type: 'BLOCK_USER', userId: profile.id })}
                  />
                  <ActionButton
                    label="Report"
                    variant="secondary"
                    compact
                    onPress={() => setReportOpen(true)}
                  />
                </View>
              </>
            )}
          </View>
        </View>

        {!isBlocked ? (
          <>
            <View
              style={[
                styles.tabRow,
                {
                  borderBottomWidth: 1,
                  borderBottomColor: palette.borderSubtle,
                  gap: 0,
                },
              ]}
            >
              {[
                { id: 'sparks' as const, label: `Posts (${userPosts.length})` },
                { id: 'about' as const, label: 'About & Circles' },
              ].map((item) => {
                const selected = tab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setTab(item.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected }}
                    style={[
                      styles.tabChip,
                      {
                        flex: 1,
                        backgroundColor: 'transparent',
                        borderWidth: 0,
                        borderBottomWidth: selected ? 2.5 : 0,
                        borderBottomColor: selected ? palette.emeraldBright : 'transparent',
                        borderRadius: 0,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        {
                          color: selected ? palette.emeraldBright : palette.textSecondary,
                          fontWeight: selected ? '800' : '600',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {tab === 'sparks' ? (
              userPosts.length === 0 ? (
                <View
                  style={[
                    styles.card,
                    { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                  ]}
                >
                  <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                    No loaded sparks yet
                  </Text>
                  <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
                    Scroll the Home feed to load more fictional sparks from {profile.displayName}.
                  </Text>
                </View>
              ) : (
                userPosts.map((post) => (
                  <View
                    key={post.id}
                    style={[
                      styles.card,
                      { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      {post.circleName ? <Pill label={post.circleName} tone="info" /> : <View />}
                      <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                        {post.createdAtLabel}
                      </Text>
                    </View>
                    <Text style={[typeScale.body, { color: palette.textPrimary }]}>
                      {post.body}
                    </Text>
                    {post.media ? (
                      <PostMediaView media={post.media} maxHeight={220} />
                    ) : post.mediaTone ? (
                      <OrbitalArt
                        tone={post.mediaTone}
                        height={120}
                        label={post.mediaLabel ?? 'Demo artwork'}
                      />
                    ) : null}
                    <View style={styles.postMetaRow}>
                      <ActionButton
                        label={`${post.likedByMe ? '♥' : '♡'} ${post.likesCount}`}
                        variant="secondary"
                        compact
                        onPress={() => dispatch({ type: 'TOGGLE_LIKE', postId: post.id })}
                      />
                      <ActionButton
                        label={post.savedByMe ? '★ Saved' : '☆ Save'}
                        variant="secondary"
                        compact
                        onPress={() => dispatch({ type: 'TOGGLE_SAVE', postId: post.id })}
                      />
                    </View>
                  </View>
                ))
              )
            ) : (
              <View
                style={[
                  styles.card,
                  { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                ]}
              >
                <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>Interests</Text>
                <View style={styles.interestsRow}>
                  {profile.interests.map((interest) => (
                    <Pill key={interest} label={interest} tone="emerald" />
                  ))}
                </View>
                <Text style={[typeScale.subtitle, { color: palette.textPrimary, marginTop: spacing.sm }]}>
                  Circles
                </Text>
                {mutualCircles.map((circle) => (
                  <Pressable
                    key={circle.id}
                    onPress={() => {
                      dispatch({ type: 'OPEN_CIRCLE', id: circle.id });
                      navigate('circles');
                    }}
                    accessibilityRole="button"
                    style={[
                      styles.circleRow,
                      { backgroundColor: palette.deepSurface, borderColor: palette.borderSubtle },
                    ]}
                  >
                    <View style={styles.flexOne}>
                      <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                        {circle.name}
                      </Text>
                      <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                        {circle.category} · {circle.memberCount.toLocaleString()} members
                      </Text>
                    </View>
                    <Pill label={circle.isJoined ? 'Joined' : 'View'} tone="info" />
                  </Pressable>
                ))}
                <Text style={[typeScale.micro, { color: palette.textMuted, marginTop: spacing.xs }]}>
                  Fictional demo profile · No real customer data is stored or shared.
                </Text>
              </View>
            )}
          </>
        ) : null}
      </ScrollView>

      <Modal
        visible={reportOpen}
        transparent
        animationType={state.settings.reducedMotion ? 'none' : 'fade'}
        onRequestClose={() => setReportOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
            ]}
          >
            <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
              Report {profile.displayName} (Demo)
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
              Pick a reason to log a simulated safety report on this device.
            </Text>
            {REPORT_REASONS.map((reason) => (
              <ActionButton
                key={reason}
                label={reason}
                variant="secondary"
                onPress={() => {
                  dispatch({
                    type: 'REPORT',
                    targetType: 'user',
                    targetId: profile.id,
                    targetLabel: profile.displayName,
                    reason,
                  });
                  setReportOpen(false);
                }}
              />
            ))}
            <ActionButton
              label="Cancel"
              variant="secondary"
              compact
              onPress={() => setReportOpen(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  heroCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  profileBody: {
    padding: spacing.md,
    gap: spacing.md,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: -44,
    gap: spacing.sm,
  },
  avatarOverlap: {
    borderRadius: 42,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: spacing.xs,
    flex: 1,
  },
  identityBlock: { gap: 2 },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  blockedBox: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.xs,
    alignItems: 'flex-start',
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  safetyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  flexOne: { flex: 1 },
  tabRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  tabChip: {
    minHeight: 38,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  card: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  postMetaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  interestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  circleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 7, 20, 0.78)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.sm,
  },
});
