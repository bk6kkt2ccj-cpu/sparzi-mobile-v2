import { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ActionButton, Avatar, OrbitalArt, Pill } from '../components/Primitives.tsx';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { WatchItem } from '../types/domain.ts';
import { computeInitials, formatDuration, sanitizeText } from '../utils/safety.ts';

const WATCH_REPORT_REASONS = [
  'Spam or misleading',
  'Unkind or unsafe',
  'Caption / audio issue',
  'Needs review',
] as const;

const CREATOR_COLORS = ['#0EA5E9', '#10B981', '#0D9488', '#3B82F6', '#16A34A'];

function colorForCreator(id: string): string {
  let sum = 0;
  for (let i = 0; i < id.length; i += 1) sum += id.charCodeAt(i);
  return CREATOR_COLORS[sum % CREATOR_COLORS.length];
}

export function WatchScreen() {
  const { state, palette, dispatch } = useSparziStore();

  const [category, setCategory] = useState<string>('All');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [elapsedById, setElapsedById] = useState<Record<string, number>>({});
  const [reportItem, setReportItem] = useState<WatchItem | null>(null);
  const [reportReason, setReportReason] = useState<string>(WATCH_REPORT_REASONS[0]);
  const [reportNote, setReportNote] = useState('');

  const blockedSet = useMemo(() => new Set(state.blockedUserIds), [state.blockedUserIds]);

  const categories = useMemo(() => {
    const unique = new Set<string>(['All']);
    for (const item of state.watchItems) unique.add(item.category);
    return Array.from(unique);
  }, [state.watchItems]);

  const visibleItems = useMemo(
    () =>
      state.watchItems.filter((item) => {
        if (blockedSet.has(item.creatorId)) return false;
        if (category !== 'All' && item.category !== category) return false;
        return true;
      }),
    [state.watchItems, blockedSet, category],
  );

  // Simulated playback timer for the currently playing clip.
  useEffect(() => {
    if (!playingId) return undefined;
    const activeItem = state.watchItems.find((w) => w.id === playingId);
    if (!activeItem) {
      setPlayingId(null);
      return undefined;
    }

    const timer = setInterval(() => {
      setElapsedById((prev) => {
        const current = prev[playingId] ?? 0;
        const next = current + 1;
        if (next >= activeItem.durationSec) {
          setPlayingId(null);
          return { ...prev, [playingId]: activeItem.durationSec };
        }
        return { ...prev, [playingId]: next };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [playingId, state.watchItems]);

  function handleTogglePlay(item: WatchItem) {
    if (playingId === item.id) {
      setPlayingId(null);
      return;
    }
    const elapsed = elapsedById[item.id] ?? 0;
    if (elapsed >= item.durationSec) {
      setElapsedById((prev) => ({ ...prev, [item.id]: 0 }));
    }
    setPlayingId(item.id);
  }

  function handleRestart(item: WatchItem) {
    setElapsedById((prev) => ({ ...prev, [item.id]: 0 }));
    setPlayingId(item.id);
  }

  function handleSubmitReport() {
    if (!reportItem) return;
    const cleanNote = sanitizeText(reportNote, 80);
    const reason = cleanNote ? `${reportReason}: ${cleanNote}` : reportReason;
    dispatch({
      type: 'REPORT',
      targetType: 'video',
      targetId: reportItem.id,
      targetLabel: reportItem.title,
      reason,
    });
    setReportItem(null);
    setReportNote('');
  }

  const animationType = state.settings.reducedMotion ? 'none' : 'fade';

  return (
    <View style={[styles.root, { backgroundColor: palette.baseBg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.headerBlock}>
          <View style={styles.headerTitleRow}>
            <View style={styles.headerTextWrap}>
              <Text style={[styles.screenTitle, { color: palette.textPrimary }]}>Watch</Text>
              <Text style={[styles.screenSubtitle, { color: palette.textSecondary }]}>
                Calm, simulated orbital clips with captions and muted-by-default audio.
              </Text>
            </View>
            <Pill label="Simulated" tone="info" />
          </View>

          {/* CC & Audio toggles */}
          <View style={styles.settingsRow}>
            <Pressable
              onPress={() =>
                dispatch({
                  type: 'UPDATE_SETTINGS',
                  patch: { captionsAlwaysOn: !state.settings.captionsAlwaysOn },
                })
              }
              accessibilityRole="switch"
              accessibilityState={{ checked: state.settings.captionsAlwaysOn }}
              accessibilityLabel="Toggle closed captions always on"
              style={({ pressed }) => [
                styles.toggleChip,
                {
                  backgroundColor: state.settings.captionsAlwaysOn
                    ? palette.emeraldSoft
                    : palette.deepSurface,
                  borderColor: state.settings.captionsAlwaysOn
                    ? palette.emeraldBorder
                    : palette.borderSubtle,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.toggleChipText,
                  {
                    color: state.settings.captionsAlwaysOn
                      ? palette.emeraldBright
                      : palette.textSecondary,
                  },
                ]}
              >
                CC Captions: {state.settings.captionsAlwaysOn ? 'ON' : 'OFF'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() =>
                dispatch({
                  type: 'UPDATE_SETTINGS',
                  patch: { audioMutedByDefault: !state.settings.audioMutedByDefault },
                })
              }
              accessibilityRole="switch"
              accessibilityState={{ checked: state.settings.audioMutedByDefault }}
              accessibilityLabel="Toggle audio muted by default"
              style={({ pressed }) => [
                styles.toggleChip,
                {
                  backgroundColor: state.settings.audioMutedByDefault
                    ? palette.warningSoft
                    : palette.infoSoft,
                  borderColor: state.settings.audioMutedByDefault
                    ? palette.warning
                    : palette.info,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.toggleChipText,
                  {
                    color: state.settings.audioMutedByDefault ? palette.warning : palette.info,
                  },
                ]}
              >
                {state.settings.audioMutedByDefault ? 'Audio Muted' : 'Audio Ready'}
              </Text>
            </Pressable>
          </View>

          {/* Category filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
          >
            {categories.map((cat) => {
              const selected = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Filter videos by ${cat}`}
                  style={({ pressed }) => [
                    styles.catChip,
                    {
                      backgroundColor: selected ? palette.emerald : palette.deepSurface,
                      borderColor: selected ? palette.emeraldBright : palette.borderSubtle,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.catChipText,
                      {
                        color: selected ? palette.textOnAccent : palette.textSecondary,
                        fontWeight: selected ? '800' : '600',
                      },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Watch cards */}
        {visibleItems.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              No clips in this category
            </Text>
            <ActionButton
              label="Show All Clips"
              variant="secondary"
              onPress={() => setCategory('All')}
              accessibilityLabel="Show all watch clips"
            />
          </View>
        ) : (
          visibleItems.map((item) => {
            const isPlaying = playingId === item.id;
            const elapsed = elapsedById[item.id] ?? 0;
            const isFinished = elapsed >= item.durationSec;
            const progressPct =
              item.durationSec > 0 ? Math.min(100, (elapsed / item.durationSec) * 100) : 0;

            return (
              <View
                key={item.id}
                style={[
                  styles.card,
                  {
                    backgroundColor: palette.cardSurface,
                    borderColor: isPlaying ? palette.emeraldBorder : palette.borderSubtle,
                  },
                ]}
              >
                {/* OrbitalArt Stage */}
                <View style={styles.stageWrap}>
                  <OrbitalArt tone={item.tone} height={224} label={item.title} />

                  {/* Top overlay status */}
                  <View style={styles.stageTopOverlay}>
                    <Pill label={item.category} tone="neutral" />
                    <View
                      style={[
                        styles.stageBadge,
                        { backgroundColor: 'rgba(3, 8, 22, 0.78)', borderColor: palette.borderSubtle },
                      ]}
                    >
                      <Text style={[styles.stageBadgeText, { color: palette.textPrimary }]}>
                        {state.settings.audioMutedByDefault ? 'Muted' : 'Unmuted'} ·{' '}
                        {formatDuration(elapsed)} / {formatDuration(item.durationSec)}
                      </Text>
                    </View>
                  </View>

                  {/* Center Play / Pause button */}
                  <View style={styles.stageCenterOverlay} pointerEvents="box-none">
                    <Pressable
                      onPress={() => handleTogglePlay(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`${isPlaying ? 'Pause' : isFinished ? 'Replay' : 'Play'} ${item.title}`}
                      style={({ pressed }) => [
                        styles.playPill,
                        {
                          backgroundColor: isPlaying
                            ? 'rgba(3, 8, 22, 0.78)'
                            : 'rgba(6, 18, 42, 0.72)',
                          borderColor: isPlaying ? palette.emeraldBright : 'rgba(255, 255, 255, 0.85)',
                          opacity: pressed ? 0.82 : 1,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.playPillText,
                          {
                            color: isPlaying ? palette.emeraldBright : '#FFFFFF',
                            marginLeft: isPlaying || isFinished ? 0 : 3,
                          },
                        ]}
                      >
                        {isPlaying ? '❚❚' : isFinished ? '↻' : '▶'}
                      </Text>
                    </Pressable>
                  </View>

                  {/* Caption overlay */}
                  {state.settings.captionsAlwaysOn ? (
                    <View style={styles.captionOverlayWrap}>
                      <View
                        style={[
                          styles.captionBox,
                          { backgroundColor: 'rgba(3, 8, 22, 0.86)' },
                        ]}
                      >
                        <Text style={[styles.captionText, { color: palette.textPrimary }]}>
                          [CC] {item.caption}
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </View>

                {/* Progress bar */}
                <View style={styles.progressBlock}>
                  <View
                    style={[
                      styles.progressTrack,
                      { backgroundColor: palette.inputSurface, borderColor: palette.borderSubtle },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${progressPct}%`, backgroundColor: palette.emeraldBright },
                      ]}
                    />
                  </View>
                  <View style={styles.progressMetaRow}>
                    <Text style={[styles.progressTime, { color: palette.textMuted }]}>
                      {formatDuration(elapsed)}
                    </Text>
                    <View style={styles.progressRight}>
                      {elapsed > 0 ? (
                        <Pressable
                          onPress={() => handleRestart(item)}
                          accessibilityRole="button"
                          accessibilityLabel={`Restart ${item.title}`}
                          style={styles.restartBtn}
                        >
                          <Text style={[styles.restartText, { color: palette.info }]}>
                            Restart
                          </Text>
                        </Pressable>
                      ) : null}
                      <Text style={[styles.progressTime, { color: palette.textMuted }]}>
                        {formatDuration(item.durationSec)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Title & creator */}
                <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>{item.title}</Text>

                <View style={styles.creatorRow}>
                  <View style={styles.creatorInfo}>
                    <Avatar
                      initials={computeInitials(item.creatorName)}
                      color={colorForCreator(item.creatorId)}
                      size={44}
                    />
                    <View style={styles.creatorTextWrap}>
                      <Text
                        numberOfLines={1}
                        style={[styles.creatorName, { color: palette.textPrimary }]}
                      >
                        {item.creatorName}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.creatorMeta, { color: palette.textMuted }]}
                      >
                        @{item.creatorHandle} · {item.viewsLabel}
                      </Text>
                    </View>
                  </View>

                  <ActionButton
                    label={item.followingCreator ? 'Following' : 'Follow'}
                    variant={item.followingCreator ? 'secondary' : 'primary'}
                    compact
                    onPress={() => dispatch({ type: 'TOGGLE_WATCH_FOLLOW', watchId: item.id })}
                    accessibilityLabel={`${item.followingCreator ? 'Unfollow' : 'Follow'} ${item.creatorName}`}
                  />
                </View>

                {!state.settings.captionsAlwaysOn ? (
                  <Text style={[styles.captionsOffNote, { color: palette.textMuted }]}>
                    Captions are currently hidden. Turn CC Captions ON above for transcripts.
                  </Text>
                ) : null}

                {/* Actions */}
                <View style={[styles.actionsRow, { borderTopColor: palette.borderSubtle }]}>
                  <Pressable
                    onPress={() => dispatch({ type: 'TOGGLE_WATCH_LIKE', watchId: item.id })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: item.likedByMe }}
                    accessibilityLabel={`${item.likedByMe ? 'Unlike' : 'Like'} clip, ${item.likesCount} likes`}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: item.likedByMe ? palette.emeraldSoft : palette.deepSurface,
                        borderColor: item.likedByMe ? palette.emeraldBorder : palette.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionText,
                        { color: item.likedByMe ? palette.emeraldBright : palette.textSecondary },
                      ]}
                    >
                      {item.likedByMe ? '♥' : '♡'} {item.likesCount}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => dispatch({ type: 'TOGGLE_WATCH_SAVE', watchId: item.id })}
                    accessibilityRole="button"
                    accessibilityState={{ selected: item.savedByMe }}
                    accessibilityLabel={item.savedByMe ? 'Unsave clip' : 'Save clip'}
                    style={[
                      styles.actionBtn,
                      {
                        backgroundColor: item.savedByMe ? palette.warningSoft : palette.deepSurface,
                        borderColor: item.savedByMe ? palette.warning : palette.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.actionText,
                        { color: item.savedByMe ? palette.warning : palette.textSecondary },
                      ]}
                    >
                      {item.savedByMe ? 'Saved' : 'Save'}
                    </Text>
                  </Pressable>

                  <ActionButton
                    label="Report"
                    variant="ghost"
                    compact
                    onPress={() => {
                      setReportItem(item);
                      setReportReason(WATCH_REPORT_REASONS[0]);
                      setReportNote('');
                    }}
                    accessibilityLabel={`Report ${item.title}`}
                  />
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Report Modal */}
      <Modal
        visible={reportItem !== null}
        transparent
        animationType={animationType}
        onRequestClose={() => setReportItem(null)}
      >
        <View style={styles.modalBackdrop}>
          {reportItem ? (
            <View
              style={[
                styles.modalCard,
                { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
              ]}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: palette.textPrimary }]}>
                  Report Clip
                </Text>
                <ActionButton
                  label="Close"
                  variant="ghost"
                  compact
                  onPress={() => setReportItem(null)}
                  accessibilityLabel="Close report modal"
                />
              </View>

              <Text style={[styles.modalSub, { color: palette.textSecondary }]}>
                Reporting “{reportItem.title}” logs a simulated safety review locally.
              </Text>

              <View style={styles.reasonWrap}>
                {WATCH_REPORT_REASONS.map((reason) => {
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
                placeholder="Optional note (simulated moderation)"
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
                label="Submit Report"
                variant="primary"
                onPress={handleSubmitReport}
                accessibilityLabel="Submit simulated video report"
              />
            </View>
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
  headerBlock: { gap: spacing.md },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerTextWrap: { flex: 1, gap: 2 },
  screenTitle: { ...typeScale.title },
  screenSubtitle: { ...typeScale.caption },
  settingsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  toggleChip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleChipText: { ...typeScale.caption, fontWeight: '700' },
  categoryRow: { gap: spacing.sm },
  catChip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catChipText: { ...typeScale.caption, fontWeight: '700' },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.md,
  },
  emptyTitle: { ...typeScale.subtitle },
  card: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  stageWrap: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  stageTopOverlay: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  stageBadge: {
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  stageBadgeText: { ...typeScale.micro },
  stageCenterOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPill: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPillText: { fontSize: 22, fontWeight: '800' },
  captionOverlayWrap: {
    position: 'absolute',
    left: spacing.sm,
    right: spacing.sm,
    bottom: spacing.sm,
  },
  captionBox: {
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
  },
  captionText: { ...typeScale.caption, fontWeight: '600' },
  progressBlock: { gap: spacing.xs },
  progressTrack: {
    height: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: radii.pill,
  },
  progressMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  progressTime: { ...typeScale.micro },
  restartBtn: {
    minHeight: touchTargetMin,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  restartText: { ...typeScale.caption, fontWeight: '700' },
  cardTitle: { ...typeScale.subtitle },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  creatorInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  creatorTextWrap: { flex: 1 },
  creatorName: { ...typeScale.bodyStrong },
  creatorMeta: { ...typeScale.caption },
  captionsOffNote: { ...typeScale.caption },
  actionsRow: {
    borderTopWidth: 1,
    paddingTop: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionBtn: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: { ...typeScale.caption, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.82)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  modalTitle: { ...typeScale.title },
  modalSub: { ...typeScale.caption },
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
});
