import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ActionButton, Avatar, Pill } from '../components/Primitives.tsx';
import { searchDemoUsers } from '../data/demoUsers.ts';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';

type PeopleTab = 'all' | 'friends' | 'requests';

export function PeopleScreen() {
  const { state, palette, dispatch } = useSparziStore();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<PeopleTab>('all');

  const friendSet = useMemo(() => new Set(state.friendIds), [state.friendIds]);
  const incomingSet = useMemo(() => new Set(state.incomingFriendIds), [state.incomingFriendIds]);
  const blockedSet = useMemo(() => new Set(state.blockedUserIds), [state.blockedUserIds]);

  const matchingUsers = useMemo(() => {
    const base = searchDemoUsers(query, state.currentUser?.id);
    if (tab === 'friends') return base.filter((u) => friendSet.has(u.id));
    if (tab === 'requests') return base.filter((u) => incomingSet.has(u.id));
    return base;
  }, [query, state.currentUser?.id, tab, friendSet, incomingSet]);

  const incomingCount = state.incomingFriendIds.filter((id) => !blockedSet.has(id)).length;
  const friendsCount = state.friendIds.filter((id) => !blockedSet.has(id)).length;

  return (
    <View style={[styles.root, { backgroundColor: palette.baseBg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.headerCard,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
            Find Friends &amp; Profiles
          </Text>
          <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
            Search fictional demo members by name, @handle, or interest. Tap any person to view their full profile.
          </Text>
          <View
            style={[
              styles.searchWrap,
              {
                backgroundColor: palette.inputSurface,
                borderColor: query ? palette.emeraldBorder : palette.borderSubtle,
              },
            ]}
          >
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search name, @handle, or interest..."
              placeholderTextColor={palette.textMuted}
              accessibilityLabel="Search people by name, handle, or interest"
              autoCorrect={false}
              autoCapitalize="none"
              style={[styles.searchInput, { color: palette.textPrimary }]}
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => setQuery('')}
                accessibilityRole="button"
                accessibilityLabel="Clear people search"
                style={styles.clearBtn}
              >
                <Text style={[styles.clearText, { color: palette.textSecondary }]}>✕</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.tabRow}>
            {[
              { id: 'all' as const, label: 'Discover' },
              { id: 'friends' as const, label: `Friends (${friendsCount})` },
              { id: 'requests' as const, label: `Requests (${incomingCount})` },
            ].map((item) => {
              const selected = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTab(item.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  style={[
                    styles.tabChip,
                    {
                      backgroundColor: selected ? palette.emerald : palette.deepSurface,
                      borderColor: selected ? palette.emeraldBright : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabChipText,
                      {
                        color: selected ? palette.textOnAccent : palette.textSecondary,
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
        </View>

        {matchingUsers.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
              {tab === 'requests'
                ? 'No pending friend requests'
                : tab === 'friends'
                  ? 'No matching friends yet'
                  : 'No people matched that search'}
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary, textAlign: 'center' }]}>
              {tab === 'all'
                ? 'Try searching for Elena, Tariq, space, music, design, or robotics.'
                : 'Switch to Discover to browse and add fictional demo friends.'}
            </Text>
            <ActionButton
              label={tab === 'all' ? 'Clear Search' : 'Browse Discover'}
              variant="secondary"
              compact
              onPress={() => {
                setQuery('');
                setTab('all');
              }}
            />
          </View>
        ) : (
          matchingUsers.map((person) => {
            const isFriend = friendSet.has(person.id);
            const isIncoming = incomingSet.has(person.id);
            const isBlocked = blockedSet.has(person.id);

            return (
              <View
                key={person.id}
                style={[
                  styles.personCard,
                  {
                    backgroundColor: palette.cardSurface,
                    borderColor: isIncoming
                      ? palette.emeraldBorder
                      : isFriend
                        ? palette.borderStrong
                        : palette.borderSubtle,
                  },
                ]}
              >
                <Pressable
                  onPress={() => dispatch({ type: 'OPEN_PROFILE', userId: person.id })}
                  accessibilityRole="button"
                  accessibilityLabel={`View profile for ${person.displayName}`}
                  style={({ pressed }) => [
                    styles.personHeader,
                    { opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Avatar
                    initials={person.initials}
                    color={person.avatarColor}
                    size={50}
                    ring={isFriend || isIncoming}
                  />
                  <View style={styles.personMeta}>
                    <View style={styles.nameRow}>
                      <Text
                        numberOfLines={1}
                        style={[typeScale.bodyStrong, { color: palette.textPrimary }]}
                      >
                        {person.displayName}
                      </Text>
                      {isFriend ? <Pill label="Friend" tone="emerald" /> : null}
                      {isIncoming ? <Pill label="Requested You" tone="info" /> : null}
                      {isBlocked ? <Pill label="Blocked" tone="danger" /> : null}
                    </View>
                    <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                      @{person.handle} · {person.locationLabel}
                    </Text>
                  </View>
                </Pressable>

                <Text
                  numberOfLines={2}
                  style={[typeScale.caption, { color: palette.textSecondary, lineHeight: 19 }]}
                >
                  {person.bio}
                </Text>

                <View style={styles.interestsRow}>
                  {person.interests.slice(0, 3).map((tag) => (
                    <Pill key={tag} label={tag} tone="neutral" />
                  ))}
                </View>

                <View style={styles.actionsRow}>
                  {isBlocked ? (
                    <ActionButton
                      label="Unblock"
                      variant="secondary"
                      compact
                      onPress={() => dispatch({ type: 'UNBLOCK_USER', userId: person.id })}
                    />
                  ) : isIncoming ? (
                    <>
                      <View style={styles.flexOne}>
                        <ActionButton
                          label="Accept"
                          variant="primary"
                          compact
                          onPress={() => dispatch({ type: 'TOGGLE_FRIEND', userId: person.id })}
                          accessibilityLabel={`Accept friend request from ${person.displayName}`}
                        />
                      </View>
                      <View style={styles.flexOne}>
                        <ActionButton
                          label="Decline"
                          variant="secondary"
                          compact
                          onPress={() => dispatch({ type: 'DECLINE_FRIEND', userId: person.id })}
                          accessibilityLabel={`Decline friend request from ${person.displayName}`}
                        />
                      </View>
                    </>
                  ) : (
                    <>
                      <View style={styles.flexOne}>
                        <ActionButton
                          label={isFriend ? 'Friends ✓' : '+ Add Friend'}
                          variant={isFriend ? 'secondary' : 'primary'}
                          compact
                          onPress={() => dispatch({ type: 'TOGGLE_FRIEND', userId: person.id })}
                          accessibilityLabel={
                            isFriend
                              ? `Remove ${person.displayName} from friends`
                              : `Add ${person.displayName} as a friend`
                          }
                        />
                      </View>
                      <View style={styles.flexOne}>
                        <ActionButton
                          label="View Profile"
                          variant="secondary"
                          compact
                          onPress={() => dispatch({ type: 'OPEN_PROFILE', userId: person.id })}
                          accessibilityLabel={`Open ${person.displayName}'s profile`}
                        />
                      </View>
                    </>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  headerCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: spacing.sm,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.pill,
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  searchInput: {
    flex: 1,
    minHeight: touchTargetMin - 2,
    ...typeScale.body,
  },
  clearBtn: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearText: { fontSize: 15, fontWeight: '700' },
  tabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
  tabChipText: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  personCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: spacing.sm,
  },
  personHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  personMeta: {
    flex: 1,
    gap: 2,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  interestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: 2,
  },
  flexOne: { flex: 1 },
});
