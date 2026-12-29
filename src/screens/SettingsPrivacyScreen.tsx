import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Pill, ToggleRow } from '../components/Primitives.tsx';
import { DEMO_PERSONAS } from '../data/seed.ts';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { ContentFilterLevel, DmPolicy } from '../types/domain.ts';

const DM_OPTIONS: { value: DmPolicy; label: string }[] = [
  { value: 'friends_only', label: 'Friends only' },
  { value: 'circles_and_friends', label: 'Circles & friends' },
  { value: 'off', label: 'Off' },
];

const CONTENT_FILTER_OPTIONS: { value: ContentFilterLevel; label: string }[] = [
  { value: 'strict', label: 'Strict' },
  { value: 'standard', label: 'Standard' },
  { value: 'relaxed', label: 'Relaxed' },
];

const SCREEN_TIME_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'Off' },
  { value: 30, label: '30m' },
  { value: 45, label: '45m' },
  { value: 60, label: '60m' },
];

export function SettingsPrivacyScreen() {
  const { state, palette, dispatch, exportDemoJson } = useSparziStore();
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [exportedText, setExportedText] = useState('');

  const { settings } = state;

  const userNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of DEMO_PERSONAS) {
      map.set(p.id, `${p.displayName} (@${p.handle})`);
    }
    for (const cv of state.conversations) {
      map.set(cv.participantId, `${cv.participantName} (@${cv.participantHandle})`);
    }
    for (const post of state.posts) {
      map.set(post.authorId, `${post.authorName} (@${post.authorHandle})`);
    }
    for (const s of state.stories) {
      if (!map.has(s.authorId)) map.set(s.authorId, s.authorName);
    }
    return map;
  }, [state.conversations, state.posts, state.stories]);

  const updateSettings = (patch: Partial<typeof settings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', patch });
  };

  const handleOpenExport = () => {
    setExportedText(exportDemoJson());
    setExportModalOpen(true);
  };

  const handleConfirmReset = () => {
    setResetModalOpen(false);
    dispatch({ type: 'RESET_DEMO' });
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.baseBg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[typeScale.caption, styles.flexOne, { color: palette.textMuted }]}>
            Privacy, youth safety & accessibility preferences
          </Text>
          <Pill label="Saved locally" tone="emerald" />
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
            Privacy & Youth Safety
          </Text>
          <ToggleRow
            label="Youth Safety Mode"
            description="Applies protective discovery, stricter filters, and safer messaging defaults."
            value={settings.youthSafetyMode}
            onChange={(val) => updateSettings({ youthSafetyMode: val })}
          />
          <ToggleRow
            label="Private Profile"
            description="Only approved Circle friends can view your full spark history."
            value={settings.privateProfile}
            onChange={(val) => updateSettings({ privateProfile: val })}
          />
          <ToggleRow
            label="Restrict Unknown Mentions"
            description="Prevent accounts outside your Circles from @mentioning you."
            value={settings.restrictUnknownMentions}
            onChange={(val) => updateSettings({ restrictUnknownMentions: val })}
          />
          <ToggleRow
            label="Hide Online Status"
            description="Keep your active indicator hidden inside Messages."
            value={settings.hideOnlineStatus}
            onChange={(val) => updateSettings({ hideOnlineStatus: val })}
          />
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>DM Policy</Text>
          <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
            Control who can start direct conversations in this demo.
          </Text>
          <View style={styles.chipRow}>
            {DM_OPTIONS.map((opt) => {
              const active = settings.dmPolicy === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => updateSettings({ dmPolicy: opt.value })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={`DM policy: ${opt.label}`}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.emerald : palette.deepSurface,
                      borderColor: active ? palette.emeraldBright : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      {
                        color: active ? palette.textOnAccent : palette.textSecondary,
                        fontWeight: active ? '800' : '600',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>Content Filter</Text>
          <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
            Set sensitivity for sensitive topics in Home & Watch.
          </Text>
          <View style={styles.chipRow}>
            {CONTENT_FILTER_OPTIONS.map((opt) => {
              const active = settings.contentFilter === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => updateSettings({ contentFilter: opt.value })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={`Content filter: ${opt.label}`}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.emerald : palette.deepSurface,
                      borderColor: active ? palette.emeraldBright : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      {
                        color: active ? palette.textOnAccent : palette.textSecondary,
                        fontWeight: active ? '800' : '600',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
            Screen-Time Reminder
          </Text>
          <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
            Gentle nudge to take a calm break after browsing.
          </Text>
          <View style={styles.chipRow}>
            {SCREEN_TIME_OPTIONS.map((opt) => {
              const active = settings.screenTimeReminderMins === opt.value;
              return (
                <Pressable
                  key={opt.label}
                  onPress={() => updateSettings({ screenTimeReminderMins: opt.value })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={`Screen-time reminder: ${opt.label}`}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.emerald : palette.deepSurface,
                      borderColor: active ? palette.emeraldBright : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.caption,
                      {
                        color: active ? palette.textOnAccent : palette.textSecondary,
                        fontWeight: active ? '800' : '600',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
            Accessibility & Media
          </Text>
          <ToggleRow
            label="High-Contrast Boost"
            description="Strengthen borders and secondary text contrast across all screens."
            value={settings.highContrastBoost}
            onChange={(val) => updateSettings({ highContrastBoost: val })}
          />
          <ToggleRow
            label="Reduced Motion"
            description="Minimize non-essential transitions and UI animations."
            value={settings.reducedMotion}
            onChange={(val) => updateSettings({ reducedMotion: val })}
          />
          <ToggleRow
            label="Captions Always On"
            description="Display readable captions by default in Watch clips."
            value={settings.captionsAlwaysOn}
            onChange={(val) => updateSettings({ captionsAlwaysOn: val })}
          />
          <ToggleRow
            label="Audio Muted Default"
            description="Start Watch clips muted until you tap to unmute."
            value={settings.audioMutedByDefault}
            onChange={(val) => updateSettings({ audioMutedByDefault: val })}
          />
          <ToggleRow
            label="Demo Bot Replies"
            description="Let labeled Demo bots reply to your posts, photos, and comments in local demo mode."
            value={settings.autoBotReplies !== false}
            onChange={(val) => updateSettings({ autoBotReplies: val })}
          />
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>Blocked Users</Text>
            <Pill label={String(state.blockedUserIds.length)} tone="neutral" />
          </View>
          {state.blockedUserIds.length === 0 ? (
            <Text style={[typeScale.caption, { color: palette.textMuted }]}>
              No blocked accounts right now.
            </Text>
          ) : (
            state.blockedUserIds.map((userId) => (
              <View
                key={userId}
                style={[
                  styles.manageRow,
                  { backgroundColor: palette.deepSurface, borderColor: palette.borderSubtle },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[typeScale.caption, styles.flexOne, { color: palette.textPrimary }]}
                >
                  {userNameMap.get(userId) ?? userId}
                </Text>
                <ActionButton
                  label="Unblock"
                  variant="secondary"
                  compact
                  onPress={() => dispatch({ type: 'UNBLOCK_USER', userId })}
                  accessibilityLabel={`Unblock ${userNameMap.get(userId) ?? userId}`}
                />
              </View>
            ))
          )}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>Muted Users</Text>
            <Pill label={String(state.mutedUserIds.length)} tone="neutral" />
          </View>
          {state.mutedUserIds.length === 0 ? (
            <Text style={[typeScale.caption, { color: palette.textMuted }]}>
              No muted accounts right now.
            </Text>
          ) : (
            state.mutedUserIds.map((userId) => (
              <View
                key={userId}
                style={[
                  styles.manageRow,
                  { backgroundColor: palette.deepSurface, borderColor: palette.borderSubtle },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[typeScale.caption, styles.flexOne, { color: palette.textPrimary }]}
                >
                  {userNameMap.get(userId) ?? userId}
                </Text>
                <ActionButton
                  label="Unmute"
                  variant="secondary"
                  compact
                  onPress={() => dispatch({ type: 'UNMUTE_USER', userId })}
                  accessibilityLabel={`Unmute ${userNameMap.get(userId) ?? userId}`}
                />
              </View>
            ))
          )}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
              Safety Reports Log
            </Text>
            <Pill label={`${state.reports.length} logged`} tone="warning" />
          </View>
          <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
            All moderation reports are simulated locally and never leave this device.
          </Text>
          {state.reports.slice(0, 3).map((rep) => (
            <View
              key={rep.id}
              style={[
                styles.reportItem,
                { backgroundColor: palette.deepSurface, borderColor: palette.borderSubtle },
              ]}
            >
              <Text style={[typeScale.caption, { color: palette.textPrimary, fontWeight: '700' }]}>
                {rep.targetType.toUpperCase()} · {rep.targetLabel}
              </Text>
              <Text style={[typeScale.micro, { color: palette.textMuted }]}>{rep.reason}</Text>
            </View>
          ))}
        </View>

        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
            Demo Data & Account
          </Text>
          <ActionButton
            label="Export Beta JSON"
            variant="secondary"
            onPress={handleOpenExport}
            accessibilityLabel="Preview and export beta JSON summary"
          />
          <ActionButton
            label="Reset Beta Data"
            variant="ghost"
            onPress={() => setResetModalOpen(true)}
            accessibilityLabel="Reset beta data to defaults"
          />
          <ActionButton
            label="Sign Out of Beta"
            variant="danger"
            onPress={() => dispatch({ type: 'LOGOUT' })}
            accessibilityLabel="Sign out of beta account"
          />
        </View>

        <View
          style={[
            styles.card,
            {
              backgroundColor: palette.cardSurface,
              borderColor: 'rgba(78, 255, 133, 0.24)',
              alignItems: 'center',
            },
          ]}
        >
          <Text
            style={{
              fontSize: 24,
              fontWeight: '900',
              fontStyle: 'italic',
              letterSpacing: -0.8,
              color: palette.textPrimary,
            }}
          >
            sparzi<Text style={{ color: palette.emeraldBright, fontStyle: 'normal' }}>.</Text>
          </Text>
          <Text
            style={[
              typeScale.caption,
              { color: palette.textSecondary, fontStyle: 'italic', fontWeight: '700' },
            ]}
          >
            Your World. Your People. Your Spark.
          </Text>
          <Text style={[typeScale.micro, { color: palette.textMuted, textAlign: 'center' }]}>
            Sparzi Mobile 3.0 · Spark Engine v1.1 · Fictional Local Demo
          </Text>
        </View>
      </ScrollView>

      <Modal
        visible={exportModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExportModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
            ]}
          >
            <Text style={[typeScale.title, { color: palette.textPrimary }]}>Export Demo JSON</Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
              Summary of local non-PII demo state.
            </Text>
            <ScrollView
              style={[
                styles.jsonScroll,
                { backgroundColor: palette.inputSurface, borderColor: palette.borderSubtle },
              ]}
            >
              <Text selectable style={[styles.jsonText, { color: palette.emeraldBright }]}>
                {exportedText}
              </Text>
            </ScrollView>
            <View style={styles.modalActions}>
              <ActionButton
                label="Close"
                variant="primary"
                onPress={() => setExportModalOpen(false)}
              />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={resetModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setResetModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
            ]}
          >
            <Text style={[typeScale.title, { color: palette.textPrimary }]}>Reset Beta Data?</Text>
            <Text style={[typeScale.body, { color: palette.textSecondary }]}>
              This restores seed posts, Circles, messages, settings, and clears local reports and
              blocks.
            </Text>
            <View style={styles.modalActions}>
              <ActionButton
                label="Cancel"
                variant="ghost"
                onPress={() => setResetModalOpen(false)}
              />
              <ActionButton
                label="Reset Everything"
                variant="danger"
                onPress={handleConfirmReset}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flexOne: { flex: 1 },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  backBtn: {
    minWidth: touchTargetMin,
    minHeight: touchTargetMin,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  chip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    minHeight: touchTargetMin,
  },
  reportItem: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: 2,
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
  jsonScroll: {
    maxHeight: 280,
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
  },
  jsonText: {
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 18,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
});
