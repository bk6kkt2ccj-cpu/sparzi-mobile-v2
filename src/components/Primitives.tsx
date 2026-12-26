import { useId } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { ArtworkTone } from '../types/domain.ts';

export interface AvatarProps {
  initials: string;
  color: string;
  size?: number;
  ring?: boolean;
}

export function Avatar({ initials, color, size = 40, ring = false }: AvatarProps) {
  const { palette } = useSparziStore();
  const displayInitials = initials.trim().slice(0, 2).toUpperCase() || 'SP';
  const fontSize = Math.max(11, Math.round(size * 0.36));
  const innerSize = ring ? Math.max(24, size - 6) : size;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Avatar ${displayInitials}`}
      style={[
        styles.avatarOuter,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: ring ? 2 : 0,
          borderColor: ring ? palette.emeraldBright : 'transparent',
          backgroundColor: ring ? palette.baseBg : 'transparent',
        },
      ]}
    >
      <View
        style={[
          styles.avatarInner,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            backgroundColor: color,
          },
        ]}
      >
        <Text style={[styles.avatarText, { fontSize }]}>{displayInitials}</Text>
      </View>
    </View>
  );
}

export type PillTone = 'emerald' | 'info' | 'warning' | 'danger' | 'neutral';

export interface PillProps {
  label: string;
  tone?: PillTone;
}

export function Pill({ label, tone = 'neutral' }: PillProps) {
  const { palette } = useSparziStore();

  const toneStyles = (() => {
    switch (tone) {
      case 'emerald':
        return {
          bg: palette.emeraldSoft,
          border: palette.emeraldBorder,
          text: palette.emeraldBright,
        };
      case 'info':
        return {
          bg: palette.infoSoft,
          border: 'rgba(56, 189, 248, 0.45)',
          text: palette.info,
        };
      case 'warning':
        return {
          bg: palette.warningSoft,
          border: 'rgba(251, 191, 36, 0.45)',
          text: palette.warning,
        };
      case 'danger':
        return {
          bg: palette.dangerSoft,
          border: 'rgba(248, 113, 113, 0.45)',
          text: palette.danger,
        };
      case 'neutral':
      default:
        return {
          bg: palette.elevatedSurface,
          border: palette.borderSubtle,
          text: palette.textSecondary,
        };
    }
  })();

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: toneStyles.bg,
          borderColor: toneStyles.border,
        },
      ]}
    >
      <Text style={[styles.pillText, { color: toneStyles.text }]}>{label}</Text>
    </View>
  );
}

export type ActionButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ActionButtonProps {
  label: string;
  onPress: () => void;
  variant?: ActionButtonVariant;
  compact?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function ActionButton({
  label,
  onPress,
  variant = 'primary',
  compact = false,
  disabled = false,
  accessibilityLabel,
}: ActionButtonProps) {
  const { palette } = useSparziStore();

  const variantColors = (() => {
    switch (variant) {
      case 'primary':
        return {
          bg: palette.emerald,
          border: palette.emeraldBright,
          text: palette.textOnAccent,
        };
      case 'secondary':
        return {
          bg: palette.deepSurface,
          border: 'rgba(219, 234, 254, 0.45)',
          text: palette.textPrimary,
        };
      case 'danger':
        return {
          bg: palette.dangerSoft,
          border: palette.danger,
          text: palette.danger,
        };
      case 'ghost':
      default:
        return {
          bg: 'transparent',
          border: palette.borderSubtle,
          text: palette.textPrimary,
        };
    }
  })();

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        {
          minHeight: touchTargetMin,
          paddingHorizontal: compact ? spacing.md : spacing.xl,
          paddingVertical: compact ? spacing.sm : spacing.md,
          backgroundColor: variantColors.bg,
          borderColor: variantColors.border,
          borderWidth: 1,
          borderRadius: radii.pill,
          opacity: disabled ? 0.45 : pressed ? 0.88 : 1,
          transform: [{ scale: pressed && !disabled ? 0.96 : 1 }],
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          compact ? styles.buttonTextCompact : styles.buttonText,
          { color: variantColors.text, fontWeight: '800' },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export interface OrbitalArtProps {
  tone: ArtworkTone;
  height?: number;
  label?: string;
}

export function OrbitalArt({ tone, height = 176, label }: OrbitalArtProps) {
  const { palette } = useSparziStore();
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const bgId = `art-bg-${uid}`;
  const glowA = `art-ga-${uid}`;
  const ribbonId = `art-rb-${uid}`;

  const sceneLabel = label ?? `${tone} simulated artwork`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={sceneLabel}
      style={[
        styles.artContainer,
        {
          height,
          borderColor: palette.borderSubtle,
          backgroundColor: palette.deepSurface,
        },
      ]}
    >
      <Svg width="100%" height="100%" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid slice">
        {tone === 'orbital' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#1E293B" />
                <Stop offset="48%" stopColor="#7C2D12" />
                <Stop offset="100%" stopColor="#F59E0B" />
              </LinearGradient>
              <RadialGradient id={glowA} cx="70%" cy="62%" r="48%">
                <Stop offset="0%" stopColor="#FDE68A" stopOpacity="0.85" />
                <Stop offset="45%" stopColor="#FB923C" stopOpacity="0.35" />
                <Stop offset="100%" stopColor="#1E293B" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            <Rect width="360" height="190" fill={`url(#${glowA})`} />
            {/* Warm golden-hour sun */}
            <Circle cx="250" cy="108" r="32" fill="#FEF3C7" fillOpacity="0.92" />
            {/* Rolling hills & coastal overlook */}
            <Path d="M 0 132 Q 92 98 188 128 T 360 112 L 360 190 L 0 190 Z" fill="#431407" fillOpacity="0.72" />
            <Path d="M 0 154 Q 120 124 250 152 T 360 138 L 360 190 L 0 190 Z" fill="#18181B" />
            <Path d="M 140 190 Q 175 162 215 152 L 228 152 Q 202 168 188 190 Z" fill="#FDE68A" fillOpacity="0.35" />
          </>
        )}

        {tone === 'forest' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#064E3B" />
                <Stop offset="55%" stopColor="#065F46" />
                <Stop offset="100%" stopColor="#022C22" />
              </LinearGradient>
              <RadialGradient id={glowA} cx="76%" cy="28%" r="42%">
                <Stop offset="0%" stopColor="#A7F3D0" stopOpacity="0.55" />
                <Stop offset="60%" stopColor="#10B981" stopOpacity="0.16" />
                <Stop offset="100%" stopColor="#064E3B" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            <Rect width="360" height="190" fill={`url(#${glowA})`} />
            <Circle cx="276" cy="48" r="24" fill="#ECFDF5" fillOpacity="0.88" />
            <Path d="M 0 132 Q 70 86 150 118 T 360 100 L 360 190 L 0 190 Z" fill="#047857" fillOpacity="0.65" />
            <Path d="M 0 148 Q 108 112 210 142 T 360 124 L 360 190 L 0 190 Z" fill="#065F46" />
            <Path d="M 46 146 L 60 104 L 74 146 Z" fill="#043927" />
            <Path d="M 80 148 L 96 92 L 112 148 Z" fill="#064E3B" />
            <Path d="M 248 148 L 266 96 L 284 148 Z" fill="#064E3B" />
            <Path d="M 288 152 L 304 108 L 320 152 Z" fill="#043927" />
            <Path d="M 0 166 Q 130 136 260 166 T 360 152 L 360 190 L 0 190 Z" fill="#022C22" />
            <Circle cx="120" cy="118" r="4" fill="#BBF7D0" fillOpacity="0.85" />
            <Circle cx="204" cy="96" r="3" fill="#86EFAC" fillOpacity="0.78" />
          </>
        )}

        {tone === 'cobalt' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#111827" />
                <Stop offset="55%" stopColor="#1E3A8A" />
                <Stop offset="100%" stopColor="#0F172A" />
              </LinearGradient>
              <LinearGradient id={ribbonId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#38BDF8" />
                <Stop offset="50%" stopColor="#4ADE80" />
                <Stop offset="100%" stopColor="#A78BFA" />
              </LinearGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            <Path
              d="M 0 104 C 45 48, 85 152, 132 96 C 178 40, 218 148, 266 94 C 304 52, 336 122, 360 88"
              fill="none"
              stroke={`url(#${ribbonId})`}
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <Rect x="132" y="80" width="8" height="32" rx="4" fill="#4ADE80" fillOpacity="0.85" />
            <Rect x="150" y="64" width="8" height="64" rx="4" fill="#7DD3FC" fillOpacity="0.92" />
            <Rect x="168" y="48" width="8" height="96" rx="4" fill="#FFFFFF" fillOpacity="0.92" />
            <Rect x="186" y="68" width="8" height="56" rx="4" fill="#4ADE80" fillOpacity="0.85" />
            <Rect x="204" y="82" width="8" height="28" rx="4" fill="#93C5FD" fillOpacity="0.85" />
            <Rect x="222" y="74" width="8" height="44" rx="4" fill="#A78BFA" fillOpacity="0.8" />
          </>
        )}

        {tone === 'studio' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#0F172A" />
                <Stop offset="60%" stopColor="#1E293B" />
                <Stop offset="100%" stopColor="#111827" />
              </LinearGradient>
              <RadialGradient id={glowA} cx="28%" cy="24%" r="55%">
                <Stop offset="0%" stopColor="#3B82F6" stopOpacity="0.28" />
                <Stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            <Rect width="360" height="190" fill={`url(#${glowA})`} />
            <Path d="M 0 48 L 360 48 M 0 96 L 360 96 M 0 144 L 360 144" stroke="#94A3B8" strokeOpacity="0.12" strokeWidth="1" />
            <Rect x="44" y="32" width="148" height="104" rx="14" fill="#161D2B" stroke="rgba(255, 255, 255, 0.22)" strokeWidth="1.5" />
            <Circle cx="66" cy="54" r="9" fill="#18D857" />
            <Rect x="84" y="48" width="74" height="7" rx="3.5" fill="#E2E8F0" fillOpacity="0.9" />
            <Rect x="84" y="61" width="46" height="5" rx="2.5" fill="#94A3B8" fillOpacity="0.6" />
            <Rect x="60" y="84" width="116" height="8" rx="4" fill="#0F141E" />
            <Rect x="60" y="84" width="78" height="8" rx="4" fill="#4EFF85" />
            <Rect x="60" y="102" width="116" height="8" rx="4" fill="#0F141E" />
            <Rect x="60" y="102" width="52" height="8" rx="4" fill="#4CC9FF" />
            <Rect x="166" y="62" width="150" height="94" rx="16" fill="#1E2738" stroke="#4EFF85" strokeOpacity="0.65" strokeWidth="1.8" />
            <Rect x="184" y="82" width="32" height="32" rx="8" fill="#18D857" />
            <Rect x="224" y="82" width="32" height="32" rx="8" fill="#2563EB" />
            <Rect x="264" y="82" width="32" height="32" rx="8" fill="#4CC9FF" />
            <Rect x="184" y="128" width="112" height="10" rx="5" fill="#F8FAFC" fillOpacity="0.88" />
          </>
        )}

        {tone === 'aurora' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#1F1713" />
                <Stop offset="55%" stopColor="#3B2518" />
                <Stop offset="100%" stopColor="#0F141E" />
              </LinearGradient>
              <LinearGradient id={ribbonId} x1="0" y1="0" x2="1" y2="0.4">
                <Stop offset="0%" stopColor="#F59E0B" stopOpacity="0.22" />
                <Stop offset="55%" stopColor="#FBBF24" stopOpacity="0.52" />
                <Stop offset="100%" stopColor="#18D857" stopOpacity="0.34" />
              </LinearGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            <Circle cx="272" cy="70" r="46" fill={`url(#${ribbonId})`} />
            {/* Cozy café table & mug silhouette */}
            <Rect x="0" y="138" width="360" height="52" fill="#161D2B" />
            <Rect x="112" y="96" width="66" height="48" rx="10" fill="#F8FAFC" fillOpacity="0.92" />
            <Path d="M 178 106 Q 198 106 198 122 Q 198 136 178 136" fill="none" stroke="#F8FAFC" strokeWidth="7" strokeOpacity="0.92" />
            <Path d="M 130 82 Q 124 72 132 62" fill="none" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.7" />
            <Path d="M 148 80 Q 154 68 146 56" fill="none" stroke="#FDE68A" strokeWidth="3" strokeLinecap="round" strokeOpacity="0.55" />
            <Rect x="96" y="144" width="98" height="8" rx="4" fill="#E2E8F0" fillOpacity="0.65" />
            <Rect x="228" y="114" width="84" height="34" rx="6" fill="#1E2738" stroke="#4EFF85" strokeOpacity="0.5" strokeWidth="1.5" />
          </>
        )}
      </Svg>

      {label ? (
        <View
          style={[
            styles.artLabelChip,
            {
              backgroundColor: 'rgba(3, 8, 22, 0.72)',
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <Text numberOfLines={1} style={[styles.artLabelText, { color: palette.textPrimary }]}>
            {label}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export interface ToggleRowProps {
  label: string;
  description: string;
  value: boolean;
  onChange: (next: boolean) => void;
}

export function ToggleRow({ label, description, value, onChange }: ToggleRowProps) {
  const { palette } = useSparziStore();

  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={`${label}. ${description}`}
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [
        styles.toggleRow,
        {
          minHeight: touchTargetMin + 12,
          borderColor: value ? palette.emeraldBorder : palette.borderSubtle,
          backgroundColor: pressed ? palette.elevatedSurface : palette.cardSurface,
        },
      ]}
    >
      <View style={styles.toggleTextCol}>
        <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>{label}</Text>
        <Text style={[typeScale.caption, { color: palette.textSecondary, marginTop: 2 }]}>
          {description}
        </Text>
      </View>

      <View
        style={[
          styles.switchTrack,
          {
            backgroundColor: value ? palette.emerald : palette.inputSurface,
            borderColor: value ? palette.emeraldBright : palette.borderStrong,
            alignItems: value ? 'flex-end' : 'flex-start',
          },
        ]}
      >
        <View
          style={[
            styles.switchThumb,
            {
              backgroundColor: value ? palette.textOnAccent : palette.textSecondary,
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  avatarOuter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  pill: {
    alignSelf: 'flex-start',
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  pillText: {
    ...typeScale.micro,
    textTransform: 'uppercase',
  },
  button: {
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    ...typeScale.bodyStrong,
  },
  buttonTextCompact: {
    ...typeScale.caption,
    fontWeight: '700',
  },
  artContainer: {
    width: '100%',
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  artLabelChip: {
    position: 'absolute',
    left: spacing.sm + 2,
    bottom: spacing.sm + 2,
    maxWidth: '90%',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 1,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  artLabelText: {
    ...typeScale.micro,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
  },
  toggleTextCol: {
    flex: 1,
  },
  switchTrack: {
    width: 50,
    height: 30,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    padding: 3,
    justifyContent: 'center',
  },
  switchThumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
});
