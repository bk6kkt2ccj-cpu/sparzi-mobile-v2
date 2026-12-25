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
import { ActionButton, Avatar, OrbitalArt, Pill, ToggleRow } from '../components/Primitives.tsx';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { SparziCircle } from '../types/domain.ts';

type CircleFilter = 'all' | 'joined';

const REPORT_REASONS = [
  'Spam or unwanted promotion',
  'Harassment or unkind behavior',
  'Youth safety concern',
  'Misleading information',
];

function formatMemberCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(count);
}

export function CirclesScreen() {
  const { state, palette, dispatch, navigate } = useSparziStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<CircleFilter>('all');
  const [activeChannelId, setActiveChannelId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<SparziCircle | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(REPORT_REASONS[0]);
  const [showRulesOnly, setShowRulesOnly] = useState(false);

  const selectedCircle = useMemo(
    () => state.circles.find((c) => c.id === state.selectedCircleId) ?? null,
    [state.circles, state.selectedCircleId],
  );

  const joinedCount = useMemo(
    () => state.circles.filter((c) => c.isJoined).length,
    [state.circles],
  );

  const filteredCircles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.circles.filter((circle) => {
      if (filter === 'joined' && !circle.isJoined) return false;
      if (!q) return true;
      const hay = [
        circle.name,
        circle.category,
        circle.description,
        ...circle.channels.map((ch) => `${ch.name} ${ch.topic}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [state.circles, filter, query]);

  const blockedSet = useMemo(() => new Set(state.blockedUserIds), [state.blockedUserIds]);

  const circlePosts = useMemo(() => {
    if (!selectedCircle) return [];
    return state.posts.filter(
      (post) => post.circleId === selectedCircle.id && !blockedSet.has(post.authorId),
    );
  }, [state.posts, selectedCircle, blockedSet]);

  const handleOpenCircle = (circle: SparziCircle) => {
    setActiveChannelId(circle.channels[0]?.id ?? null);
    setShowRulesOnly(false);
    dispatch({ type: 'OPEN_CIRCLE', id: circle.id });
  };

  const handleSubmitReport = () => {
    if (!reportTarget) return;
    dispatch({
      type: 'REPORT',
      targetType: 'circle',
      targetId: reportTarget.id,
      targetLabel: reportTarget.name,
      reason: selectedReason,
    });
    setReportTarget(null);
  };

  if (selectedCircle) {
    const activeChannel =
      selectedCircle.channels.find((ch) => ch.id === activeChannelId) ??
      selectedCircle.channels[0] ??
      null;

    return (
      <View style={[styles.container, { backgroundColor: palette.baseBg }]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.detailTopBar}>
            <Pressable
              onPress={() => dispatch({ type: 'OPEN_CIRCLE', id: null })}
              accessibilityRole="button"
              accessibilityLabel="Back to all Circles"
              style={({ pressed }) => [
                styles.backBtn,
                {
                  backgroundColor: palette.cardSurface,
                  borderColor: palette.borderSubtle,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={[styles.backBtnText, { color: palette.textPrimary }]}>← Circles</Text>
            </Pressable>
            <Pill
              label={selectedCircle.isYouthSafeModerated ? 'Youth-Safe Moderated' : 'Community'}
              tone={selectedCircle.isYouthSafeModerated ? 'emerald' : 'neutral'}
            />
          </View>

          <View
            style={[
              styles.card,
              {
                backgroundColor: palette.cardSurface,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <OrbitalArt
              tone={selectedCircle.accentTone}
              height={148}
              label={selectedCircle.name}
            />
            <View style={styles.cardBody}>
              <View style={styles.rowWrap}>
                <Pill label={selectedCircle.category} tone="info" />
                <Pill
                  label={`${formatMemberCount(selectedCircle.memberCount)} members`}
                  tone="neutral"
                />
              </View>
              <Text style={[typeScale.title, { color: palette.textPrimary, marginTop: spacing.xs }]}>
                {selectedCircle.name}
              </Text>
              <Text style={[typeScale.body, { color: palette.textSecondary }]}>
                {selectedCircle.description}
              </Text>
              <View style={styles.actionRow}>
                <View style={styles.flexOne}>
                  <ActionButton
                    label={selectedCircle.isJoined ? 'Joined · Leave' : 'Join Circle'}
                    variant={selectedCircle.isJoined ? 'secondary' : 'primary'}
                    onPress={() =>
                      dispatch({ type: 'TOGGLE_CIRCLE_JOIN', circleId: selectedCircle.id })
                    }
                    accessibilityLabel={
                      selectedCircle.isJoined
                        ? `Leave ${selectedCircle.name}`
                        : `Join ${selectedCircle.name}`
                    }
                  />
                </View>
                <ActionButton
                  label="Report"
                  variant="ghost"
                  onPress={() => {
                    setSelectedReason(REPORT_REASONS[0]);
                    setReportTarget(selectedCircle);
                  }}
                  accessibilityLabel={`Report ${selectedCircle.name}`}
                />
              </View>
            </View>
          </View>

          <View
            style={[
              styles.card,
              styles.sectionPad,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>Channels</Text>
            <View style={styles.channelList}>
              {selectedCircle.channels.map((ch) => {
                const isActive = activeChannel?.id === ch.id;
                return (
                  <Pressable
                    key={ch.id}
                    onPress={() => setActiveChannelId(ch.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isActive }}
                    accessibilityLabel={`Channel ${ch.name}: ${ch.topic}`}
                    style={({ pressed }) => [
                      styles.channelRow,
                      {
                        backgroundColor: isActive ? palette.emeraldSoft : palette.deepSurface,
                        borderColor: isActive ? palette.emeraldBorder : palette.borderSubtle,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typeScale.bodyStrong,
                        { color: isActive ? palette.emeraldBright : palette.textPrimary },
                      ]}
                    >
                      {ch.name}
                    </Text>
                    <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
                      {ch.topic}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.card,
              styles.sectionPad,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>Circle Rules</Text>
            <View style={styles.rulesList}>
              {selectedCircle.rules.map((rule, idx) => (
                <View key={rule} style={styles.ruleItem}>
                  <View style={[styles.ruleIndex, { backgroundColor: palette.emeraldSoft }]}>
                    <Text style={[typeScale.micro, { color: palette.emeraldBright }]}>
                      {idx + 1}
                    </Text>
                  </View>
                  <Text style={[typeScale.body, styles.flexOne, { color: palette.textSecondary }]}>
                    {rule}
                  </Text>
                </View>
              ))}
            </View>
            <View style={{ marginTop: spacing.sm }}>
              <ToggleRow
                label="Show only rules & channels"
                description="Hide Circle feed posts for calmer browsing."
                value={showRulesOnly}
                onChange={setShowRulesOnly}
              />
            </View>
          </View>

          {!showRulesOnly && (
            <View style={styles.postsSection}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
                  Circle Sparks {activeChannel ? `· ${activeChannel.name}` : ''}
                </Text>
                <ActionButton
                  label="New Spark"
                  variant="secondary"
                  compact
                  onPress={() => navigate('create')}
                  accessibilityLabel="Create a new spark"
                />
              </View>

              {circlePosts.length === 0 ? (
                <View
                  style={[
                    styles.emptyCard,
                    { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                  ]}
                >
                  <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                    No sparks in this Circle yet
                  </Text>
                  <Text style={[typeScale.caption, { color: palette.textSecondary, textAlign: 'center' }]}>
                    Share a friendly thought or question to kick off the conversation.
                  </Text>
                  <ActionButton
                    label="Post a Spark"
                    variant="primary"
                    compact
                    onPress={() => navigate('create')}
                  />
                </View>
              ) : (
                circlePosts.map((post) => (
                  <View
                    key={post.id}
                    style={[
                      styles.card,
                      styles.sectionPad,
                      { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
                    ]}
                  >
                    <View style={styles.postHeader}>
                      <Avatar initials={post.authorInitials} color={post.authorColor} size={38} />
                      <View style={styles.flexOne}>
                        <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                          {post.authorName}
                        </Text>
                        <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                          @{post.authorHandle} · {post.createdAtLabel}
                        </Text>
                      </View>
                      <Pill label={post.audience} tone="neutral" />
                    </View>
                    <Text style={[typeScale.body, { color: palette.textPrimary }]}>{post.body}</Text>
                    {post.mediaTone && (
                      <OrbitalArt
                        tone={post.mediaTone}
                        height={116}
                        label={post.mediaLabel ?? 'Circle Media'}
                      />
                    )}
                    {post.tags.length > 0 && (
                      <View style={styles.rowWrap}>
                        {post.tags.map((tag) => (
                          <Pill key={tag} label={`#${tag}`} tone="info" />
                        ))}
                      </View>
                    )}
                    <View style={styles.postActions}>
                      <ActionButton
                        label={`${post.likedByMe ? '♥' : '♡'} ${post.likesCount}`}
                        variant={post.likedByMe ? 'primary' : 'ghost'}
                        compact
                        onPress={() => dispatch({ type: 'TOGGLE_LIKE', postId: post.id })}
                        accessibilityLabel={`Like post by ${post.authorName}`}
                      />
                      <ActionButton
                        label={post.savedByMe ? 'Saved' : 'Save'}
                        variant={post.savedByMe ? 'secondary' : 'ghost'}
                        compact
                        onPress={() => dispatch({ type: 'TOGGLE_SAVE', postId: post.id })}
                        accessibilityLabel={`Save post by ${post.authorName}`}
                      />
                    </View>
                  </View>
                ))
              )}
            </View>
          )}
        </ScrollView>

        <ReportModal
          visible={reportTarget !== null}
          targetName={reportTarget?.name ?? ''}
          selectedReason={selectedReason}
          onSelectReason={setSelectedReason}
          onCancel={() => setReportTarget(null)}
          onSubmit={handleSubmitReport}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: palette.baseBg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerBlock}>
          <Text style={[typeScale.title, { color: palette.textPrimary }]}>Circles</Text>
          <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
            {joinedCount} of {state.circles.length} joined · Calm, moderated topic communities
          </Text>
        </View>

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search Circles, topics, or #channels…"
          placeholderTextColor={palette.textMuted}
          accessibilityLabel="Search Circles"
          style={[
            styles.searchInput,
            {
              backgroundColor: palette.inputSurface,
              borderColor: palette.borderSubtle,
              color: palette.textPrimary,
            },
          ]}
        />

        <View style={styles.chipRow}>
          {(['all', 'joined'] as const).map((key) => {
            const active = filter === key;
            const label = key === 'all' ? `All (${state.circles.length})` : `Joined (${joinedCount})`;
            return (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Filter ${label}`}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: active ? palette.emeraldSoft : palette.deepSurface,
                    borderColor: active ? palette.emeraldBorder : palette.borderSubtle,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    typeScale.caption,
                    { color: active ? palette.emeraldBright : palette.textSecondary, fontWeight: '700' },
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {filteredCircles.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
              No matching Circles
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary, textAlign: 'center' }]}>
              Try clearing your search or switching back to All Circles.
            </Text>
            <ActionButton
              label="Reset Filters"
              variant="secondary"
              compact
              onPress={() => {
                setQuery('');
                setFilter('all');
              }}
            />
          </View>
        ) : (
          filteredCircles.map((circle) => (
            <View
              key={circle.id}
              style={[
                styles.card,
                { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
              ]}
            >
              <Pressable
                onPress={() => handleOpenCircle(circle)}
                accessibilityRole="button"
                accessibilityLabel={`Open ${circle.name} Circle details`}
              >
                <OrbitalArt tone={circle.accentTone} height={112} label={circle.category} />
                <View style={styles.cardBody}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
                        {circle.name}
                      </Text>
                      <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                        {formatMemberCount(circle.memberCount)} members · {circle.channels.length}{' '}
                        {circle.channels.length === 1 ? 'channel' : 'channels'}
                      </Text>
                    </View>
                    <Pill
                      label={circle.isYouthSafeModerated ? 'Youth-Safe' : circle.category}
                      tone={circle.isYouthSafeModerated ? 'emerald' : 'neutral'}
                    />
                  </View>
                  <Text style={[typeScale.body, { color: palette.textSecondary }]}>
                    {circle.description}
                  </Text>
                  <View style={styles.rowWrap}>
                    {circle.channels.map((ch) => (
                      <Pill key={ch.id} label={ch.name} tone="info" />
                    ))}
                  </View>
                </View>
              </Pressable>
              <View
                style={[
                  styles.cardFooter,
                  { borderTopColor: palette.borderSubtle },
                ]}
              >
                <ActionButton
                  label={circle.isJoined ? 'Joined' : 'Join'}
                  variant={circle.isJoined ? 'secondary' : 'primary'}
                  compact
                  onPress={() => dispatch({ type: 'TOGGLE_CIRCLE_JOIN', circleId: circle.id })}
                  accessibilityLabel={
                    circle.isJoined ? `Leave ${circle.name}` : `Join ${circle.name}`
                  }
                />
                <ActionButton
                  label="Open"
                  variant="ghost"
                  compact
                  onPress={() => handleOpenCircle(circle)}
                  accessibilityLabel={`View rules and channels for ${circle.name}`}
                />
                <ActionButton
                  label="Report"
                  variant="ghost"
                  compact
                  onPress={() => {
                    setSelectedReason(REPORT_REASONS[0]);
                    setReportTarget(circle);
                  }}
                  accessibilityLabel={`Report ${circle.name}`}
                />
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <ReportModal
        visible={reportTarget !== null}
        targetName={reportTarget?.name ?? ''}
        selectedReason={selectedReason}
        onSelectReason={setSelectedReason}
        onCancel={() => setReportTarget(null)}
        onSubmit={handleSubmitReport}
      />
    </View>
  );
}

interface ReportModalProps {
  visible: boolean;
  targetName: string;
  selectedReason: string;
  onSelectReason: (reason: string) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

function ReportModal({
  visible,
  targetName,
  selectedReason,
  onSelectReason,
  onCancel,
  onSubmit,
}: ReportModalProps) {
  const { palette } = useSparziStore();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalBackdrop}>
        <View
          style={[
            styles.modalCard,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
          ]}
        >
          <Text style={[typeScale.title, { color: palette.textPrimary }]}>Report Circle</Text>
          <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
            Simulated local moderation report for “{targetName}”.
          </Text>
          <View style={styles.reasonList}>
            {REPORT_REASONS.map((reason) => {
              const active = selectedReason === reason;
              return (
                <Pressable
                  key={reason}
                  onPress={() => onSelectReason(reason)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  style={[
                    styles.reasonOption,
                    {
                      backgroundColor: active ? palette.emeraldSoft : palette.deepSurface,
                      borderColor: active ? palette.emeraldBorder : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.body,
                      { color: active ? palette.emeraldBright : palette.textPrimary },
                    ]}
                  >
                    {active ? '● ' : '○ '}
                    {reason}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.modalActions}>
            <ActionButton label="Cancel" variant="ghost" onPress={onCancel} />
            <ActionButton label="Submit Report" variant="danger" onPress={onSubmit} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  headerBlock: { gap: spacing.xs },
  searchInput: {
    minHeight: touchTargetMin,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    ...typeScale.body,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardBody: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  sectionPad: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    gap: spacing.xs,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    alignItems: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  flexOne: { flex: 1 },
  detailTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  backBtn: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
  },
  backBtnText: { ...typeScale.bodyStrong },
  channelList: { gap: spacing.sm },
  channelRow: {
    minHeight: touchTargetMin,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  rulesList: { gap: spacing.sm },
  ruleItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  ruleIndex: {
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postsSection: { gap: spacing.md },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  postActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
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
  reasonList: { gap: spacing.sm },
  reasonOption: {
    minHeight: touchTargetMin,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
});
