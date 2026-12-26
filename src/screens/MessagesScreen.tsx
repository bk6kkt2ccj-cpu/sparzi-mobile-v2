import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ActionButton, Avatar, Pill } from '../components/Primitives.tsx';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { DmPolicy } from '../types/domain.ts';
import { MAX_MESSAGE_LENGTH, canDmUser, checkMessageSafety, validateMessageBody } from '../utils/safety.ts';

const REACTION_EMOJIS = ['✨', '💚', '👍', '😄'];

const DM_POLICY_META: Record<DmPolicy, { label: string; tone: 'emerald' | 'info' | 'warning' }> = {
  friends_only: { label: 'DMs: Friends only', tone: 'emerald' },
  circles_and_friends: { label: 'DMs: Circles & friends', tone: 'info' },
  off: { label: 'DMs: Off', tone: 'warning' },
};

const REPORT_REASONS = [
  'Unwanted or spammy messages',
  'Harassment or bullying',
  'Youth safety concern',
  'Suspicious link or scam',
];

export function MessagesScreen() {
  const { state, palette, dispatch, navigate } = useSparziStore();
  const [query, setQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [typingConvId, setTypingConvId] = useState<string | null>(null);
  const [reactionTargetId, setReactionTargetId] = useState<string | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);

  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      for (const timer of timersRef.current) {
        clearTimeout(timer);
      }
      timersRef.current = [];
    };
  }, []);

  const blockedSet = useMemo(() => new Set(state.blockedUserIds), [state.blockedUserIds]);

  const visibleConversations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.conversations.filter((cv) => {
      if (blockedSet.has(cv.participantId)) return false;
      if (!q) return true;
      return `${cv.participantName} ${cv.participantHandle} ${cv.lastMessagePreview}`
        .toLowerCase()
        .includes(q);
    });
  }, [state.conversations, blockedSet, query]);

  const activeConv = useMemo(() => {
    if (!state.selectedConversationId) return null;
    const found = state.conversations.find((cv) => cv.id === state.selectedConversationId) ?? null;
    if (found && blockedSet.has(found.participantId)) return null;
    return found;
  }, [state.conversations, state.selectedConversationId, blockedSet]);

  const dmMeta = DM_POLICY_META[state.settings.dmPolicy];
  const dmsDisabled = state.settings.dmPolicy === 'off';

  const activeDmAccess = activeConv
    ? canDmUser(
        state.settings,
        state.blockedUserIds,
        state.friendIds,
        activeConv.participantId,
        activeConv.participantName,
      )
    : { allowed: !dmsDisabled };

  const handleSend = () => {
    if (!activeConv) return;
    if (!activeDmAccess.allowed) {
      setSendError(activeDmAccess.reason ?? 'Direct messages are restricted in Settings.');
      return;
    }
    const check = validateMessageBody(draft);
    if (!check.valid) {
      setSendError(check.error ?? 'Type a message first.');
      return;
    }
    const safetyErr = checkMessageSafety(draft);
    if (safetyErr) {
      setSendError(safetyErr);
      return;
    }
    const convId = activeConv.id;
    setSendError(null);
    dispatch({ type: 'SEND_MESSAGE', convId, body: draft });
    setDraft('');
    setTypingConvId(convId);

    const timer = setTimeout(() => {
      dispatch({ type: 'SIM_REPLY', convId });
      setTypingConvId((current) => (current === convId ? null : current));
    }, 850);
    timersRef.current.push(timer);
  };

  const handleConfirmBlock = () => {
    if (!activeConv) return;
    dispatch({ type: 'BLOCK_USER', userId: activeConv.participantId });
    setBlockModalOpen(false);
  };

  const handleSubmitReport = () => {
    if (!activeConv) return;
    dispatch({
      type: 'REPORT',
      targetType: 'message',
      targetId: activeConv.id,
      targetLabel: activeConv.participantName,
      reason: reportReason,
    });
    setReportModalOpen(false);
  };

  if (activeConv) {
    const isTyping = typingConvId === activeConv.id;
    return (
      <View style={[styles.container, { backgroundColor: palette.baseBg }]}>
        <View
          style={[
            styles.threadHeader,
            { backgroundColor: palette.deepSurface, borderBottomColor: palette.borderSubtle },
          ]}
        >
          <Pressable
            onPress={() => {
              setReactionTargetId(null);
              setSendError(null);
              dispatch({ type: 'OPEN_CONVERSATION', id: null });
            }}
            accessibilityRole="button"
            accessibilityLabel="Back to Messages inbox"
            style={[
              styles.backBtn,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>←</Text>
          </Pressable>
          <Avatar
            initials={activeConv.participantInitials}
            color={activeConv.participantColor}
            size={40}
          />
          <View style={styles.flexOne}>
            <Text
              numberOfLines={1}
              style={[typeScale.bodyStrong, { color: palette.textPrimary }]}
            >
              {activeConv.participantName}
            </Text>
            <Text numberOfLines={1} style={[typeScale.micro, { color: palette.textMuted }]}>
              {activeConv.relationship} ·{' '}
              {state.settings.hideOnlineStatus ? 'Status hidden' : activeConv.onlineLabel}
            </Text>
          </View>
          <ActionButton
            label="Report"
            variant="ghost"
            compact
            onPress={() => {
              setReportReason(REPORT_REASONS[0]);
              setReportModalOpen(true);
            }}
            accessibilityLabel={`Report conversation with ${activeConv.participantName}`}
          />
          <ActionButton
            label="Block"
            variant="danger"
            compact
            onPress={() => setBlockModalOpen(true)}
            accessibilityLabel={`Block ${activeConv.participantName}`}
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.threadScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.shieldBanner,
              { backgroundColor: palette.emeraldSoft, borderColor: palette.emeraldBorder },
            ]}
          >
            <Text style={[typeScale.micro, { color: palette.emeraldBright }]}>
              🛡 Safety Shield Active
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
              Messages stay local in Demo Mode with simulated replies. Block or report anytime.
            </Text>
          </View>

          {activeConv.messages.map((msg) => {
            const isMine = state.currentUser ? msg.senderId === state.currentUser.id : false;
            const showPicker = reactionTargetId === msg.id;
            return (
              <View
                key={msg.id}
                style={[styles.messageWrap, isMine ? styles.alignEnd : styles.alignStart]}
              >
                <Pressable
                  onPress={() => setReactionTargetId(showPicker ? null : msg.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Toggle emoji reactions for message: ${msg.body}`}
                  style={[
                    styles.bubble,
                    {
                      backgroundColor: isMine ? palette.emeraldSoft : palette.cardSurface,
                      borderColor: isMine ? palette.emeraldBorder : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text style={[typeScale.body, { color: palette.textPrimary }]}>{msg.body}</Text>
                  <View style={styles.bubbleMeta}>
                    <Text style={[typeScale.micro, { color: palette.textMuted }]}>
                      {msg.createdAtLabel}
                      {msg.status === 'simulated_reply' ? ' · Demo bot' : ''}
                    </Text>
                  </View>
                </Pressable>

                {msg.reactions.length > 0 && (
                  <View style={styles.reactionRow}>
                    {msg.reactions.map((rx) => (
                      <Pressable
                        key={rx.emoji}
                        onPress={() =>
                          dispatch({
                            type: 'REACT_MESSAGE',
                            convId: activeConv.id,
                            msgId: msg.id,
                            emoji: rx.emoji,
                          })
                        }
                        accessibilityRole="button"
                        accessibilityLabel={`Reaction ${rx.emoji}, count ${rx.count}`}
                        style={[
                          styles.reactionChip,
                          {
                            backgroundColor: rx.reactedByMe
                              ? palette.emeraldSoft
                              : palette.deepSurface,
                            borderColor: rx.reactedByMe
                              ? palette.emeraldBorder
                              : palette.borderSubtle,
                          },
                        ]}
                      >
                        <Text style={[typeScale.caption, { color: palette.textPrimary }]}>
                          {rx.emoji} {rx.count}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                <View style={styles.quickReactRow}>
                  {REACTION_EMOJIS.map((emoji) => (
                    <Pressable
                      key={emoji}
                      onPress={() => {
                        dispatch({
                          type: 'REACT_MESSAGE',
                          convId: activeConv.id,
                          msgId: msg.id,
                          emoji,
                        });
                        setReactionTargetId(null);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`React with ${emoji}`}
                      style={({ pressed }) => [
                        styles.emojiBtn,
                        {
                          backgroundColor: showPicker ? palette.elevatedSurface : 'transparent',
                          borderColor: showPicker ? palette.borderStrong : palette.borderSubtle,
                          opacity: pressed ? 0.75 : showPicker ? 1 : 0.78,
                        },
                      ]}
                    >
                      <Text style={styles.emojiText}>{emoji}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            );
          })}

          {isTyping && (
            <View
              style={[
                styles.typingBubble,
                { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
              ]}
            >
              <Text style={[typeScale.caption, { color: palette.emeraldBright }]}>
                {activeConv.participantName} is typing… (Demo bot)
              </Text>
            </View>
          )}
        </ScrollView>

        <View
          style={[
            styles.composerBar,
            { backgroundColor: palette.deepSurface, borderTopColor: palette.borderSubtle },
          ]}
        >
          {(sendError || !activeDmAccess.allowed) && (
            <Text style={[typeScale.caption, { color: palette.danger }]}>
              {sendError ?? activeDmAccess.reason}
            </Text>
          )}
          <View style={styles.composerRow}>
            <TextInput
              value={draft}
              onChangeText={(text) => {
                setDraft(text);
                if (sendError) setSendError(null);
              }}
              editable={activeDmAccess.allowed}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder={
                !activeDmAccess.allowed
                  ? (activeDmAccess.reason ?? 'Direct messages are restricted in Settings')
                  : `Message ${activeConv.participantName}…`
              }
              placeholderTextColor={palette.textMuted}
              accessibilityLabel="Message composer"
              onSubmitEditing={handleSend}
              style={[
                styles.composerInput,
                {
                  backgroundColor: palette.inputSurface,
                  borderColor: palette.borderSubtle,
                  color: palette.textPrimary,
                },
              ]}
            />
            <ActionButton
              label="Send"
              variant="primary"
              disabled={!activeDmAccess.allowed || draft.trim().length === 0}
              onPress={handleSend}
              accessibilityLabel="Send message"
            />
          </View>
        </View>

        <Modal
          visible={blockModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setBlockModalOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <View
              style={[
                styles.modalCard,
                { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
              ]}
            >
              <Text style={[typeScale.title, { color: palette.textPrimary }]}>
                Block {activeConv.participantName}?
              </Text>
              <Text style={[typeScale.body, { color: palette.textSecondary }]}>
                They will be removed from your inbox locally. You can unblock them anytime in
                Settings & Privacy.
              </Text>
              <View style={styles.modalActions}>
                <ActionButton
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setBlockModalOpen(false)}
                />
                <ActionButton label="Block Account" variant="danger" onPress={handleConfirmBlock} />
              </View>
            </View>
          </View>
        </Modal>

        <Modal
          visible={reportModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setReportModalOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <View
              style={[
                styles.modalCard,
                { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
              ]}
            >
              <Text style={[typeScale.title, { color: palette.textPrimary }]}>
                Report Conversation
              </Text>
              <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
                Simulated moderation report for thread with {activeConv.participantName}.
              </Text>
              <View style={styles.reasonList}>
                {REPORT_REASONS.map((reason) => {
                  const active = reportReason === reason;
                  return (
                    <Pressable
                      key={reason}
                      onPress={() => setReportReason(reason)}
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
                <ActionButton
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setReportModalOpen(false)}
                />
                <ActionButton label="Submit Report" variant="danger" onPress={handleSubmitReport} />
              </View>
            </View>
          </View>
        </Modal>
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
        <View style={styles.inboxHeader}>
          <Text style={[typeScale.title, styles.flexOne, { color: palette.textPrimary }]}>
            Inbox
          </Text>
          <Pill label={dmMeta.label} tone={dmMeta.tone} />
        </View>

        {dmsDisabled && (
          <View
            style={[
              styles.warningCard,
              { backgroundColor: palette.warningSoft, borderColor: palette.warning },
            ]}
          >
            <Text style={[typeScale.bodyStrong, { color: palette.warning }]}>
              Direct messages are paused
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
              Update your DM Policy in Settings & Privacy to send simulated replies.
            </Text>
            <ActionButton
              label="Open Settings"
              variant="secondary"
              compact
              onPress={() => navigate('settings')}
            />
          </View>
        )}

        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search conversations…"
          placeholderTextColor={palette.textMuted}
          accessibilityLabel="Search messages inbox"
          style={[
            styles.searchInput,
            {
              backgroundColor: palette.inputSurface,
              borderColor: palette.borderSubtle,
              color: palette.textPrimary,
            },
          ]}
        />

        {visibleConversations.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
              No conversations shown
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary, textAlign: 'center' }]}>
              Blocked accounts are hidden automatically. Clear your search to see active threads.
            </Text>
          </View>
        ) : (
          visibleConversations.map((cv) => (
            <Pressable
              key={cv.id}
              onPress={() => dispatch({ type: 'OPEN_CONVERSATION', id: cv.id })}
              accessibilityRole="button"
              accessibilityLabel={`Open conversation with ${cv.participantName}${
                cv.unreadCount > 0 ? `, ${cv.unreadCount} unread` : ''
              }`}
              style={({ pressed }) => [
                styles.convCard,
                {
                  backgroundColor: palette.cardSurface,
                  borderColor: cv.unreadCount > 0 ? palette.emeraldBorder : palette.borderSubtle,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <Avatar initials={cv.participantInitials} color={cv.participantColor} size={48} ring={cv.unreadCount > 0} />
              <View style={styles.flexOne}>
                <View style={styles.rowBetween}>
                  <Text
                    numberOfLines={1}
                    style={[typeScale.bodyStrong, styles.flexOne, { color: palette.textPrimary }]}
                  >
                    {cv.participantName}
                  </Text>
                  <Text style={[typeScale.micro, { color: palette.textMuted }]}>
                    {cv.lastUpdatedLabel}
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Pill label={cv.relationship} tone="neutral" />
                  <Text numberOfLines={1} style={[typeScale.micro, { color: palette.textMuted }]}>
                    {state.settings.hideOnlineStatus ? 'Status hidden' : cv.onlineLabel}
                  </Text>
                </View>
                <View style={styles.previewRow}>
                  <Text
                    numberOfLines={1}
                    style={[typeScale.caption, styles.flexOne, { color: palette.textSecondary }]}
                  >
                    {cv.lastMessagePreview}
                  </Text>
                  {cv.unreadCount > 0 && (
                    <View style={[styles.unreadBadge, { backgroundColor: palette.emerald }]}>
                      <Text style={[typeScale.micro, { color: palette.textOnAccent }]}>
                        {cv.unreadCount}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </Pressable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, minHeight: 0, overflow: 'hidden' },
  flexOne: { flex: 1, minWidth: 0 },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  inboxHeader: {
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
  searchInput: {
    minHeight: touchTargetMin,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    ...typeScale.body,
  },
  warningCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  convCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
    minHeight: 76,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: 4,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
  threadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    gap: spacing.xs,
  },
  threadScroll: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  shieldBanner: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: 2,
  },
  messageWrap: { gap: spacing.xs },
  alignStart: { alignItems: 'flex-start' },
  alignEnd: { alignItems: 'flex-end' },
  bubble: {
    maxWidth: '88%',
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 4,
  },
  bubbleMeta: { alignItems: 'flex-end' },
  reactionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  reactionChip: {
    minHeight: touchTargetMin,
    minWidth: touchTargetMin,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickReactRow: { flexDirection: 'row', gap: spacing.xs },
  emojiBtn: {
    minWidth: touchTargetMin,
    minHeight: touchTargetMin,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emojiText: { fontSize: 16 },
  typingBubble: {
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  composerBar: {
    flexShrink: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    gap: spacing.xs,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  composerInput: {
    flex: 1,
    minHeight: touchTargetMin,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    ...typeScale.body,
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
