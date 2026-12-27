import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { TabScreen } from '../types/domain.ts';
import { BrandMark, SparziWordmark } from './BrandMark.tsx';
import { Pill } from './Primitives.tsx';

export interface TopBarProps {
  title?: string;
  onBack?: () => void;
}

function BackIcon({ color }: { color: string }) {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 5L8 12L15 19"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function MessagesIcon({ color }: { color: string }) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 6.5C4 5.12 5.12 4 6.5 4H17.5C18.88 4 20 5.12 20 6.5V14C20 15.38 18.88 16.5 17.5 16.5H10L5.5 20V16.5H6.5C5.12 16.5 4 15.38 4 14V6.5Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path d="M8.5 9.2H15.5M8.5 12.6H12.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

function BellIcon({ color }: { color: string }) {
  return (
    <Svg width={21} height={21} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 4C8.96 4 6.5 6.46 6.5 9.5V13.8L4.8 16.2C4.48 16.65 4.8 17.25 5.35 17.25H18.65C19.2 17.25 19.52 16.65 19.2 16.2L17.5 13.8V9.5C17.5 6.46 15.04 4 12 4Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M9.8 17.25C10.1 18.65 10.95 19.75 12 19.75C13.05 19.75 13.9 18.65 14.2 17.25"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function UnreadBadge({ count }: { count: number }) {
  const { palette } = useSparziStore();
  if (count <= 0) return null;
  const label = count > 9 ? '9+' : String(count);

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: palette.emerald,
          borderColor: palette.baseBg,
        },
      ]}
    >
      <Text style={[styles.badgeText, { color: palette.textOnAccent }]}>{label}</Text>
    </View>
  );
}

export function TopBar({ title, onBack }: TopBarProps) {
  const { state, palette, unreadMessagesCount, unreadNotificationsCount, navigate } =
    useSparziStore();
  const isRoot = !title && !onBack;
  const messagesActive = state.activeScreen === 'messages';
  const notificationsActive = state.activeScreen === 'notifications';

  return (
    <View
      style={[
        styles.topBar,
        {
          backgroundColor: palette.baseBg,
          borderBottomColor: palette.borderSubtle,
        },
      ]}
    >
      <View style={styles.topBarLeft}>
        {isRoot ? (
          <View style={styles.brandRow}>
            <SparziWordmark fontSize={27} />
            <Pill label="DEMO" tone="emerald" />
          </View>
        ) : (
          <View style={styles.titleRow}>
            {onBack ? (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={({ pressed }) => [
                  styles.iconButton,
                  {
                    backgroundColor: pressed ? palette.elevatedSurface : palette.deepSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <BackIcon color={palette.textPrimary} />
              </Pressable>
            ) : (
              <BrandMark size={30} />
            )}
            <Text
              numberOfLines={1}
              accessibilityRole="header"
              style={[typeScale.subtitle, styles.headerTitle, { color: palette.textPrimary }]}
            >
              {title ?? 'Sparzi'}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.topBarRight}>
        <Pressable
          onPress={() => navigate('people')}
          accessibilityRole="button"
          accessibilityLabel="Search people and find friends"
          accessibilityState={{ selected: state.activeScreen === 'people' }}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor:
                state.activeScreen === 'people'
                  ? palette.emeraldSoft
                  : pressed
                    ? palette.elevatedSurface
                    : palette.deepSurface,
              borderColor:
                state.activeScreen === 'people' ? palette.emeraldBorder : palette.borderSubtle,
            },
          ]}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Circle
              cx="11"
              cy="11"
              r="6.5"
              stroke={state.activeScreen === 'people' ? palette.emeraldBright : palette.textPrimary}
              strokeWidth={2.2}
            />
            <Path
              d="M16 16L20.5 20.5"
              stroke={state.activeScreen === 'people' ? palette.emeraldBright : palette.textPrimary}
              strokeWidth={2.2}
              strokeLinecap="round"
            />
          </Svg>
        </Pressable>

        <Pressable
          onPress={() => navigate('messages')}
          accessibilityRole="button"
          accessibilityLabel={
            unreadMessagesCount > 0
              ? `Messages, ${unreadMessagesCount} unread`
              : 'Messages'
          }
          accessibilityState={{ selected: messagesActive }}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: messagesActive
                ? palette.emeraldSoft
                : pressed
                  ? palette.elevatedSurface
                  : palette.deepSurface,
              borderColor: messagesActive ? palette.emeraldBorder : palette.borderSubtle,
            },
          ]}
        >
          <MessagesIcon color={messagesActive ? palette.emeraldBright : palette.textPrimary} />
          <UnreadBadge count={unreadMessagesCount} />
        </Pressable>

        <Pressable
          onPress={() => navigate('notifications')}
          accessibilityRole="button"
          accessibilityLabel={
            unreadNotificationsCount > 0
              ? `Notifications, ${unreadNotificationsCount} unread`
              : 'Notifications'
          }
          accessibilityState={{ selected: notificationsActive }}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: notificationsActive
                ? palette.emeraldSoft
                : pressed
                  ? palette.elevatedSurface
                  : palette.deepSurface,
              borderColor: notificationsActive ? palette.emeraldBorder : palette.borderSubtle,
            },
          ]}
        >
          <BellIcon color={notificationsActive ? palette.emeraldBright : palette.textPrimary} />
          <UnreadBadge count={unreadNotificationsCount} />
        </Pressable>
      </View>
    </View>
  );
}

export function DemoNoticeBar() {
  const { palette, backendMode } = useSparziStore();
  const isLive = backendMode === 'supabase' || backendMode === 'live_api';
  const label =
    backendMode === 'supabase'
      ? 'Live Supabase cloud · Sparzi 3.0 · Spark Engine v1.1'
      : backendMode === 'live_api'
        ? 'Live SQLite backend · Sparzi 3.0 · Spark Engine v1.1'
        : 'Sparzi 3.0 · Spark Engine v1.1 · Saved on this device';

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={label}
      style={[
        styles.noticeBar,
        {
          backgroundColor: palette.deepSurface,
          borderBottomColor: palette.borderSubtle,
        },
      ]}
    >
      <View
        style={[
          styles.noticeDot,
          { backgroundColor: isLive ? palette.emeraldBright : palette.warning },
        ]}
      />
      <Text numberOfLines={1} style={[styles.noticeText, { color: palette.textSecondary }]}>
        {label}
      </Text>
    </View>
  );
}

interface TabDef {
  id: TabScreen;
  label: string;
}

const TAB_ITEMS: TabDef[] = [
  { id: 'home', label: 'Home' },
  { id: 'watch', label: 'Watch' },
  { id: 'create', label: 'Create' },
  { id: 'circles', label: 'Circles' },
  { id: 'my_space', label: 'My Space' },
];

function TabIcon({ id, color, isActive }: { id: TabScreen; color: string; isActive: boolean }) {
  switch (id) {
    case 'home':
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d="M4 10.6L12 4L20 10.6V19C20 19.55 19.55 20 19 20H14.5V14.5H9.5V20H5C4.45 20 4 19.55 4 19V10.6Z"
            stroke={color}
            fill={isActive ? color : 'none'}
            fillOpacity={isActive ? 0.16 : 0}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      );
    case 'watch':
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Rect
            x="3.5"
            y="5"
            width="17"
            height="14"
            rx="3.5"
            stroke={color}
            fill={isActive ? color : 'none'}
            fillOpacity={isActive ? 0.14 : 0}
            strokeWidth={2}
          />
          <Path d="M10.2 9.2L15.2 12L10.2 14.8V9.2Z" fill={color} />
        </Svg>
      );
    case 'create':
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 5.5V18.5M5.5 12H18.5"
            stroke={color}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
        </Svg>
      );
    case 'circles':
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Circle
            cx="9.5"
            cy="12"
            r="5"
            stroke={color}
            fill={isActive ? color : 'none'}
            fillOpacity={isActive ? 0.16 : 0}
            strokeWidth={2}
          />
          <Circle cx="15" cy="12" r="4.5" stroke={color} strokeWidth={2} strokeOpacity={0.9} />
        </Svg>
      );
    case 'my_space':
    default:
      return (
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Circle
            cx="12"
            cy="8.5"
            r="3.5"
            stroke={color}
            fill={isActive ? color : 'none'}
            fillOpacity={isActive ? 0.18 : 0}
            strokeWidth={2}
          />
          <Path
            d="M5 19.2C5.9 15.9 8.65 14 12 14C15.35 14 18.1 15.9 19 19.2"
            stroke={color}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </Svg>
      );
  }
}

export function BottomTabBar() {
  const { state, palette, navigate } = useSparziStore();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.tabDockOuter,
        {
          backgroundColor: palette.baseBg,
          paddingBottom: Math.max(10, insets.bottom),
        },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.tabBar,
          {
            backgroundColor: palette.cardSurface,
            borderColor: palette.borderSubtle,
            paddingLeft: Math.max(8, insets.left),
            paddingRight: Math.max(8, insets.right),
          },
        ]}
      >
        {TAB_ITEMS.map((tab) => {
          const isCreate = tab.id === 'create';
          const isActive = state.activeTab === tab.id && state.activeScreen === tab.id;

          if (isCreate) {
            return (
              <Pressable
                key={tab.id}
                onPress={() => navigate(tab.id)}
                accessibilityRole="tab"
                accessibilityLabel="Create new spark"
                accessibilityState={{ selected: isActive }}
                style={({ pressed }) => [
                  styles.tabItem,
                  { opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] },
                ]}
              >
                <View
                  style={[
                    styles.createPill,
                    {
                      backgroundColor: isActive ? palette.emerald : '#061126',
                      borderColor: isActive ? palette.emeraldBright : '#FFFFFF',
                      borderWidth: 2.5,
                    },
                  ]}
                >
                  <TabIcon
                    id="create"
                    color={isActive ? palette.textOnAccent : '#FFFFFF'}
                    isActive={isActive}
                  />
                </View>
              </Pressable>
            );
          }

          const iconColor = isActive ? palette.emeraldBright : palette.textMuted;

          return (
            <Pressable
              key={tab.id}
              onPress={() => navigate(tab.id)}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: isActive }}
              style={({ pressed }) => [
                styles.tabItem,
                { opacity: pressed ? 0.78 : 1 },
              ]}
            >
              <View
                style={[
                  styles.tabIconWrap,
                  isActive ? { backgroundColor: palette.emeraldSoft } : null,
                ]}
              >
                <TabIcon id={tab.id} color={iconColor} isActive={isActive} />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    color: isActive ? palette.textPrimary : palette.textMuted,
                    fontWeight: isActive ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  topBarLeft: {
    flex: 1,
    minWidth: 0,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  wordmark: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  headerTitle: {
    flexShrink: 1,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconButton: {
    width: touchTargetMin,
    height: touchTargetMin,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '900',
    lineHeight: 12,
  },
  noticeBar: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderBottomWidth: 1,
  },
  noticeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  noticeText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  tabDockOuter: {
    flexShrink: 0,
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 0,
    backgroundColor: 'transparent',
  },
  tabBar: {
    width: '100%',
    maxWidth: 560,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 6,
    borderRadius: 30,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.36,
    shadowRadius: 20,
    elevation: 12,
  },
  tabItem: {
    flex: 1,
    minHeight: touchTargetMin + 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    position: 'relative',
  },
  tabIconWrap: {
    width: 42,
    height: 30,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createPill: {
    width: 48,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 10.5,
    lineHeight: 13,
  },
});
