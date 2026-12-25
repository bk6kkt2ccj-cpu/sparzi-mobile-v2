import { useId } from 'react';
import { View } from 'react-native';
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

export interface BrandMarkProps {
  size?: number;
}

/**
 * Placeholder Sparzi orbital "S" brand mark rendered inline with SVG.
 * Replace with the official Sparzi logo asset once attached to the project.
 */
export function BrandMark({ size = 44 }: BrandMarkProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const bgId = `bm-bg-${uid}`;
  const glowId = `bm-glow-${uid}`;
  const coreId = `bm-core-${uid}`;
  const ringId = `bm-ring-${uid}`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Sparzi logo mark (placeholder)"
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#0D2562" />
            <Stop offset="55%" stopColor="#07163B" />
            <Stop offset="100%" stopColor="#030A1F" />
          </LinearGradient>
          <RadialGradient id={glowId} cx="36%" cy="28%" r="72%">
            <Stop offset="0%" stopColor="#3B82F6" stopOpacity="0.62" />
            <Stop offset="55%" stopColor="#1D4ED8" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#050D24" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id={coreId} x1="0.15" y1="0.1" x2="0.85" y2="0.95">
            <Stop offset="0%" stopColor="#2563EB" />
            <Stop offset="52%" stopColor="#1E40AF" />
            <Stop offset="100%" stopColor="#0B2259" />
          </LinearGradient>
          <LinearGradient id={ringId} x1="0" y1="1" x2="1" y2="0">
            <Stop offset="0%" stopColor="#0D9488" />
            <Stop offset="48%" stopColor="#22C55E" />
            <Stop offset="100%" stopColor="#86EFAC" />
          </LinearGradient>
        </Defs>

        {/* Rounded deep navy emblem base */}
        <Rect
          x="3"
          y="3"
          width="94"
          height="94"
          rx="28"
          fill={`url(#${bgId})`}
          stroke="rgba(147, 197, 253, 0.34)"
          strokeWidth="2"
        />
        <Rect x="3" y="3" width="94" height="94" rx="28" fill={`url(#${glowId})`} />

        {/* Back half of the tilted emerald orbital ring */}
        <Path
          d="M 14 57 C 11 40, 32 23, 60 22 C 77 21, 88 29, 88 38"
          fill="none"
          stroke="#16A34A"
          strokeOpacity="0.52"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Subtle inner royal-blue orbital sphere */}
        <Circle
          cx="50"
          cy="50"
          r="30"
          fill={`url(#${coreId})`}
          stroke="rgba(147, 197, 253, 0.36)"
          strokeWidth="1.5"
        />

        {/* Specular highlight arc inside sphere */}
        <Ellipse
          cx="41"
          cy="34"
          rx="14"
          ry="7"
          transform="rotate(-18 41 34)"
          fill="#60A5FA"
          fillOpacity="0.22"
        />

        {/* Bold white geometric "S" glyph */}
        <Path
          d="M 61.5 34.5 C 59 31.2, 54.4 29.5, 49.5 29.5 C 41.2 29.5, 36.2 33.8, 36.2 39.6 C 36.2 46.2, 42.2 48.6, 50.4 50.4 C 58.3 52.1, 63.5 54.4, 63.5 60.5 C 63.5 66.8, 57.6 71.2, 49.2 71.2 C 42.8 71.2, 37.8 69.1, 34.6 64.9"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Front half of the emerald orbital ring sweeping over the sphere */}
        <Path
          d="M 88 38 C 90 54, 69 72, 40 74 C 24 75, 16 67, 14 57"
          fill="none"
          stroke={`url(#${ringId})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />

        {/* Glowing emerald orbital spark node */}
        <Circle cx="81" cy="28" r="7" fill="#22C55E" fillOpacity="0.26" />
        <Circle cx="81" cy="28" r="3.6" fill="#86EFAC" />

        {/* Secondary cobalt star accent */}
        <Circle cx="21" cy="72" r="2.2" fill="#93C5FD" fillOpacity="0.85" />
      </Svg>
    </View>
  );
}
