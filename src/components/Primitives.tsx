import { useId } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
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
  const glowB = `art-gb-${uid}`;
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
                <Stop offset="0%" stopColor="#040B20" />
                <Stop offset="55%" stopColor="#0B225C" />
                <Stop offset="100%" stopColor="#061233" />
              </LinearGradient>
              <RadialGradient id={glowA} cx="72%" cy="32%" r="48%">
                <Stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
                <Stop offset="50%" stopColor="#2563EB" stopOpacity="0.22" />
                <Stop offset="100%" stopColor="#040B20" stopOpacity="0" />
              </RadialGradient>
              <LinearGradient id={ribbonId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#22C55E" stopOpacity="0.1" />
                <Stop offset="50%" stopColor="#4ADE80" stopOpacity="0.9" />
                <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0.15" />
              </LinearGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            <Rect width="360" height="190" fill={`url(#${glowA})`} />
            {/* Starfield */}
            <Circle cx="36" cy="28" r="1.8" fill="#E0F2FE" fillOpacity="0.85" />
            <Circle cx="78" cy="52" r="1.2" fill="#BAE6FD" fillOpacity="0.6" />
            <Circle cx="122" cy="24" r="2" fill="#FFFFFF" fillOpacity="0.9" />
            <Circle cx="164" cy="46" r="1.4" fill="#86EFAC" fillOpacity="0.8" />
            <Circle cx="212" cy="22" r="1.5" fill="#E0F2FE" fillOpacity="0.7" />
            <Circle cx="318" cy="36" r="2" fill="#FFFFFF" fillOpacity="0.85" />
            <Circle cx="300" cy="84" r="1.3" fill="#93C5FD" fillOpacity="0.7" />
            <Circle cx="52" cy="96" r="1.5" fill="#86EFAC" fillOpacity="0.65" />
            {/* Orbital planet & rings */}
            <Ellipse
              cx="248"
              cy="68"
              rx="86"
              ry="20"
              transform="rotate(-16 248 68)"
              fill="none"
              stroke={`url(#${ribbonId})`}
              strokeWidth="3"
            />
            <Circle cx="248" cy="68" r="34" fill="#1E3A8A" stroke="#7DD3FC" strokeWidth="1.2" />
            <Path
              d="M 229 44 C 248 42, 266 56, 262 84 C 254 96, 232 98, 220 84 C 236 86, 249 74, 246 56 C 244 49, 236 45, 229 44 Z"
              fill="#38BDF8"
              fillOpacity="0.32"
            />
            <Circle cx="322" cy="46" r="4" fill="#86EFAC" />
            {/* Distant curved planet limb */}
            <Path
              d="M -20 195 Q 160 112 380 185 L 380 205 L -20 205 Z"
              fill="#071B4A"
              stroke="#4ADE80"
              strokeOpacity="0.55"
              strokeWidth="2"
            />
            <Path d="M -20 205 Q 165 130 380 196 L 380 215 L -20 215 Z" fill="#030A1F" />
          </>
        )}

        {tone === 'forest' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#04192C" />
                <Stop offset="55%" stopColor="#063B3A" />
                <Stop offset="100%" stopColor="#05231E" />
              </LinearGradient>
              <RadialGradient id={glowA} cx="76%" cy="28%" r="42%">
                <Stop offset="0%" stopColor="#86EFAC" stopOpacity="0.55" />
                <Stop offset="60%" stopColor="#10B981" stopOpacity="0.16" />
                <Stop offset="100%" stopColor="#04192C" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            <Rect width="360" height="190" fill={`url(#${glowA})`} />
            <Circle cx="272" cy="52" r="24" fill="#DCFCE7" fillOpacity="0.9" />
            <Circle cx="272" cy="52" r="38" fill="#4ADE80" fillOpacity="0.16" />
            {/* Back mountain ridge */}
            <Path
              d="M 0 132 Q 70 86 150 118 T 360 100 L 360 190 L 0 190 Z"
              fill="#0A4F44"
              fillOpacity="0.72"
            />
            {/* Mid pine hill */}
            <Path
              d="M 0 148 Q 108 112 210 142 T 360 124 L 360 190 L 0 190 Z"
              fill="#065F46"
            />
            {/* Stylized trees */}
            <Path d="M 46 146 L 60 104 L 74 146 Z" fill="#043927" />
            <Path d="M 80 148 L 96 92 L 112 148 Z" fill="#064E3B" />
            <Path d="M 116 152 L 128 114 L 140 152 Z" fill="#043927" />
            <Path d="M 248 148 L 266 96 L 284 148 Z" fill="#064E3B" />
            <Path d="M 288 152 L 304 108 L 320 152 Z" fill="#043927" />
            {/* Foreground slope */}
            <Path
              d="M 0 166 Q 130 136 260 166 T 360 152 L 360 190 L 0 190 Z"
              fill="#022C22"
            />
            {/* Firefly motes */}
            <Circle cx="68" cy="78" r="2.6" fill="#BBF7D0" />
            <Circle cx="154" cy="68" r="2" fill="#4ADE80" fillOpacity="0.85" />
            <Circle cx="204" cy="96" r="3" fill="#86EFAC" fillOpacity="0.78" />
            <Circle cx="316" cy="86" r="2.2" fill="#DCFCE7" />
            <Circle cx="132" cy="126" r="1.8" fill="#BBF7D0" />
          </>
        )}

        {tone === 'cobalt' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#040D2E" />
                <Stop offset="50%" stopColor="#0F2D8A" />
                <Stop offset="100%" stopColor="#05133B" />
              </LinearGradient>
              <LinearGradient id={ribbonId} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#38BDF8" />
                <Stop offset="50%" stopColor="#4ADE80" />
                <Stop offset="100%" stopColor="#60A5FA" />
              </LinearGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            {/* Concentric acoustic rings */}
            <Circle cx="180" cy="96" r="46" fill="none" stroke="#60A5FA" strokeOpacity="0.28" strokeWidth="1.5" />
            <Circle cx="180" cy="96" r="78" fill="none" stroke="#38BDF8" strokeOpacity="0.22" strokeWidth="1.5" />
            <Circle cx="180" cy="96" r="112" fill="none" stroke="#4ADE80" strokeOpacity="0.16" strokeWidth="1.2" />
            {/* Layered sound waves */}
            <Path
              d="M 0 104 C 45 48, 85 152, 132 96 C 178 40, 218 148, 266 94 C 304 52, 336 122, 360 88"
              fill="none"
              stroke={`url(#${ribbonId})`}
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <Path
              d="M 0 118 C 52 72, 102 156, 152 108 C 202 60, 248 144, 304 98 C 328 78, 344 102, 360 112"
              fill="none"
              stroke="#93C5FD"
              strokeOpacity="0.45"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Equalizer accent bars */}
            <Rect x="148" y="84" width="6" height="24" rx="3" fill="#4ADE80" fillOpacity="0.85" />
            <Rect x="162" y="70" width="6" height="52" rx="3" fill="#7DD3FC" fillOpacity="0.92" />
            <Rect x="176" y="56" width="6" height="80" rx="3" fill="#FFFFFF" fillOpacity="0.92" />
            <Rect x="190" y="74" width="6" height="44" rx="3" fill="#4ADE80" fillOpacity="0.85" />
            <Rect x="204" y="86" width="6" height="20" rx="3" fill="#93C5FD" fillOpacity="0.85" />
            {/* Floating telemetry dots */}
            <Circle cx="62" cy="54" r="3" fill="#7DD3FC" />
            <Circle cx="298" cy="52" r="3.5" fill="#4ADE80" />
            <Circle cx="322" cy="138" r="2.2" fill="#BFDBFE" />
          </>
        )}

        {tone === 'studio' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0%" stopColor="#050F2B" />
                <Stop offset="60%" stopColor="#102C69" />
                <Stop offset="100%" stopColor="#091D48" />
              </LinearGradient>
              <RadialGradient id={glowA} cx="28%" cy="24%" r="55%">
                <Stop offset="0%" stopColor="#3B82F6" stopOpacity="0.48" />
                <Stop offset="100%" stopColor="#050F2B" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            <Rect width="360" height="190" fill={`url(#${glowA})`} />
            {/* Subtle architectural grid lines */}
            <Path d="M 0 48 L 360 48 M 0 96 L 360 96 M 0 144 L 360 144" stroke="#93C5FD" strokeOpacity="0.1" strokeWidth="1" />
            <Path d="M 72 0 L 72 190 M 144 0 L 144 190 M 216 0 L 216 190 M 288 0 L 288 190" stroke="#93C5FD" strokeOpacity="0.1" strokeWidth="1" />
            {/* Layered UI studio cards */}
            <Rect
              x="44"
              y="32"
              width="148"
              height="104"
              rx="14"
              fill="#0A1E4D"
              stroke="rgba(147, 197, 253, 0.36)"
              strokeWidth="1.5"
            />
            <Circle cx="66" cy="54" r="9" fill="#16A34A" />
            <Rect x="84" y="48" width="74" height="7" rx="3.5" fill="#E2E8F0" fillOpacity="0.9" />
            <Rect x="84" y="61" width="46" height="5" rx="2.5" fill="#93C5FD" fillOpacity="0.55" />
            <Rect x="60" y="84" width="116" height="8" rx="4" fill="#1E3A8A" />
            <Rect x="60" y="84" width="78" height="8" rx="4" fill="#4ADE80" />
            <Rect x="60" y="102" width="116" height="8" rx="4" fill="#1E3A8A" />
            <Rect x="60" y="102" width="52" height="8" rx="4" fill="#38BDF8" />
            {/* Floating foreground swatch card */}
            <Rect
              x="166"
              y="62"
              width="150"
              height="94"
              rx="16"
              fill="#112E70"
              stroke="#4ADE80"
              strokeOpacity="0.65"
              strokeWidth="1.8"
            />
            <Rect x="184" y="82" width="32" height="32" rx="8" fill="#16A34A" />
            <Rect x="224" y="82" width="32" height="32" rx="8" fill="#2563EB" />
            <Rect x="264" y="82" width="32" height="32" rx="8" fill="#38BDF8" />
            <Rect x="184" y="128" width="112" height="10" rx="5" fill="#F8FAFC" fillOpacity="0.88" />
          </>
        )}

        {tone === 'aurora' && (
          <>
            <Defs>
              <LinearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor="#030A1F" />
                <Stop offset="55%" stopColor="#07224C" />
                <Stop offset="100%" stopColor="#04152E" />
              </LinearGradient>
              <LinearGradient id={ribbonId} x1="0" y1="0" x2="1" y2="0.4">
                <Stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.05" />
                <Stop offset="32%" stopColor="#22C55E" stopOpacity="0.72" />
                <Stop offset="66%" stopColor="#4ADE80" stopOpacity="0.82" />
                <Stop offset="100%" stopColor="#38BDF8" stopOpacity="0.1" />
              </LinearGradient>
              <LinearGradient id={glowB} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0%" stopColor="#2563EB" stopOpacity="0.05" />
                <Stop offset="50%" stopColor="#2DD4BF" stopOpacity="0.58" />
                <Stop offset="100%" stopColor="#16A34A" stopOpacity="0.08" />
              </LinearGradient>
            </Defs>
            <Rect width="360" height="190" fill={`url(#${bgId})`} />
            {/* Stars */}
            <Circle cx="42" cy="24" r="1.5" fill="#FFFFFF" fillOpacity="0.85" />
            <Circle cx="108" cy="36" r="1.2" fill="#BAE6FD" fillOpacity="0.7" />
            <Circle cx="188" cy="18" r="1.8" fill="#FFFFFF" fillOpacity="0.9" />
            <Circle cx="264" cy="28" r="1.3" fill="#BBF7D0" fillOpacity="0.85" />
            <Circle cx="326" cy="42" r="1.6" fill="#E0F2FE" fillOpacity="0.8" />
            {/* Sweeping aurora ribbons */}
            <Path
              d="M -16 98 C 44 26, 128 122, 206 54 C 266 2, 326 78, 376 34 L 376 86 C 322 126, 260 54, 202 104 C 122 172, 42 78, -16 138 Z"
              fill={`url(#${ribbonId})`}
            />
            <Path
              d="M -10 124 C 66 56, 152 132, 232 76 C 288 38, 336 92, 378 66 L 378 108 C 330 132, 282 78, 226 116 C 148 168, 66 94, -10 156 Z"
              fill={`url(#${glowB})`}
            />
            {/* Silhouetted peaks */}
            <Path
              d="M 0 154 L 58 118 L 108 148 L 172 106 L 236 146 L 298 114 L 360 148 L 360 190 L 0 190 Z"
              fill="#030D26"
            />
            <Path
              d="M 0 166 L 86 144 L 180 168 L 274 140 L 360 164 L 360 190 L 0 190 Z"
              fill="#020818"
            />
            {/* Subtle reflection glow */}
            <Ellipse cx="180" cy="182" rx="120" ry="8" fill="#4ADE80" fillOpacity="0.18" />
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
