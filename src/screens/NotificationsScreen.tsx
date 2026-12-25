import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ActionButton, Pill } from '../components/Primitives.tsx';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { NotificationCategory, NotificationItem } from '../types/domain.ts';

type FilterCategory = 'all' | NotificationCategory;

const CATEGORIES: { id: FilterCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'circle', label: 'Circle' },
  { id: 'like', label: 'Like' },
  { id: 'comment', label: 'Comment' },
  { id: 'message', label: 'Message' },
  { id: 'safety', label: 'Safety' },
];

const CATEGORY_META: Record<
  NotificationCategory,
  { icon: string; label: string; tone: 'emerald' | 'info' | 'warning' | 'danger' | 'neutral' }
> = {
  circle: { icon: '◎', label: 'Circle', tone: 'info' },
  like: { icon: '♥', label: 'Like', tone: 'emerald' },
  comment: { icon: '💬', label: 'Comment', tone: 'neutral' },
  message: { icon: '✉', label: 'Message', tone: 'info' },
  safety: { icon: '🛡', label: 'Safety', tone: 'warning' },
};

export function NotificationsScreen() {
  const {
    state,
    palette,
    unreadNotificationsCount,
    dispatch,
    goBackFromOverlay,
    navigate,
  } = useSparziStore();
  const [filter, setFilter] = useState<FilterCategory>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return state.notifications;
    return state.notifications.filter((n) => n.category === filter);
  }, [state.notifications, filter]);

  const todayItems = useMemo(() => filtered.filter((n) => n.group === 'Today'), [filtered]);
  const earlierItems = useMemo(() => filtered.filter((n) => n.group === 'Earlier'), [filtered]);

  const handlePressNotif = (item: NotificationItem) => {
    dispatch({ type: 'MARK_NOTIF_READ', id: item.id });
    if (item.targetScreen) {
      navigate(item.targetScreen);
    }
  };

  const renderGroup = (title: 'Today' | 'Earlier', items: NotificationItem[]) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.groupBlock}>
        <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>{title}</Text>
        {items.map((item) => {
          const meta = CATEGORY_META[item.category];
          return (
            <Pressable
              key={item.id}
              onPress={() => handlePressNotif(item)}
              accessibilityRole="button"
              accessibilityLabel={`${item.read ? '' : 'Unread. '}${item.title}. ${item.body}`}
              style={({ pressed }) => [
                styles.notifCard,
                {
                  backgroundColor: item.read ? palette.cardSurface : palette.elevatedSurface,
                  borderColor: item.read ? palette.borderSubtle : palette.emeraldBorder,
                  opacity: pressed ? 0.86 : 1,
                },
              ]}
            >
              <View style={[styles.iconBadge, { backgroundColor: palette.deepSurface }]}>
                <Text style={styles.iconGlyph}>{meta.icon}</Text>
              </View>
              <View style={styles.flexOne}>
                <View style={styles.metaRow}>
                  <Pill label={meta.label} tone={meta.tone} />
                  <Text style={[typeScale.micro, { color: palette.textMuted }]}>
                    {item.createdAtLabel}
                  </Text>
                  {!item.read && (
                    <View
                      style={[styles.unreadDot, { backgroundColor: palette.emeraldBright }]}
                      accessibilityLabel="Unread"
                    />
                  )}
                </View>
                <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
                  {item.title}
                </Text>
                <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
                  {item.body}
                </Text>
                {item.targetScreen && (
                  <Text style={[typeScale.micro, { color: palette.emeraldBright }]}>
                    Tap to open →
                  </Text>
                )}
              </View>
            </Pressable>
          );
        })}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.baseBg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={goBackFromOverlay}
            accessibilityRole="button"
            accessibilityLabel="Close Notifications"
            style={[
              styles.backBtn,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>←</Text>
          </Pressable>
          <View style={styles.flexOne}>
            <Text style={[typeScale.title, { color: palette.textPrimary }]}>Notifications</Text>
            <Text style={[typeScale.micro, { color: palette.textMuted }]}>
              {unreadNotificationsCount} unread
            </Text>
          </View>
          <ActionButton
            label="Mark all read"
            variant="secondary"
            compact
            disabled={unreadNotificationsCount === 0}
            onPress={() => dispatch({ type: 'MARK_ALL_NOTIFS_READ' })}
            accessibilityLabel="Mark all notifications as read"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = filter === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setFilter(cat.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Filter by ${cat.label}`}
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
                    {
                      color: active ? palette.emeraldBright : palette.textSecondary,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {todayItems.length === 0 && earlierItems.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
            ]}
          >
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
              All calm here
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary, textAlign: 'center' }]}>
              No notifications in this category yet.
            </Text>
            {filter !== 'all' && (
              <ActionButton
                label="Show All"
                variant="secondary"
                compact
                onPress={() => setFilter('all')}
              />
            )}
          </View>
        ) : (
          <>
            {renderGroup('Today', todayItems)}
            {renderGroup('Earlier', earlierItems)}
          </>
        )}
      </ScrollView>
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
  chipsScroll: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  chip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupBlock: { gap: spacing.sm },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
    minHeight: 72,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyph: { fontSize: 18 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 4,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 'auto',
  },
  emptyCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.sm,
  },
});
