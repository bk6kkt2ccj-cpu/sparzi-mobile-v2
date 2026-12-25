import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

export interface BrandMarkProps {
  size?: number;
}

/**
 * Recreates Sparzi's signature blue-to-emerald ribbon "S" mark with upper-right spark star
 * matching the official visual design reference.
 */
export function BrandMark({ size = 44 }: BrandMarkProps) {
  const height = Math.round(size * 0.86);
  return (
    <Svg
      width={size}
      height={height}
      viewBox="0 0 120 104"
      accessibilityRole="image"
      accessibilityLabel="Sparzi ribbon S logo with spark star"
    >
      <Defs>
        <LinearGradient id="sparziBlueTop" x1="0" y1="0" x2="1" y2="0.6">
          <Stop offset="0%" stopColor="#00C6FF" />
          <Stop offset="55%" stopColor="#0066FF" />
          <Stop offset="100%" stopColor="#1CE84A" />
        </LinearGradient>
        <LinearGradient id="sparziGreenBot" x1="0" y1="0.2" x2="1" y2="0.8">
          <Stop offset="0%" stopColor="#0077FF" />
          <Stop offset="50%" stopColor="#0CC43B" />
          <Stop offset="100%" stopColor="#6BFF63" />
        </LinearGradient>
        <LinearGradient id="sparziSpark" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#D7FFE0" />
        </LinearGradient>
      </Defs>

      {/* Upper sweeping blue-to-green ribbon */}
      <Path
        d="M92 24C80 12 46 10 27 25C16 33 17 48 31 54C42 58 63 59 73 63C66 49 48 48 42 42C37 37 44 29 59 29C71 29 83 32 90 36C96 31 95 27 92 24Z"
        fill="url(#sparziBlueTop)"
      />
      {/* Lower sweeping blue-to-neon-emerald ribbon */}
      <Path
        d="M25 78C39 92 73 94 92 78C103 68 101 52 85 46C73 41 53 41 44 37C51 52 70 53 77 60C82 65 75 74 59 74C46 74 34 70 26 65C20 71 21 75 25 78Z"
        fill="url(#sparziGreenBot)"
      />
      {/* 4-point spark star */}
      <Path
        d="M96 4 L99.5 16.5 L112 20 L99.5 23.5 L96 36 L92.5 23.5 L80 20 L92.5 16.5 Z"
        fill="url(#sparziSpark)"
      />
    </Svg>
  );
}

export interface WordmarkProps {
  fontSize?: number;
}

/**
 * Bold italic lowercase "sparzi." wordmark with signature bright emerald dot.
 */
export function SparziWordmark({ fontSize = 26 }: WordmarkProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
      <Text
        accessibilityLabel="Sparzi"
        style={{
          color: '#FFFFFF',
          fontSize,
          fontWeight: '900',
          fontStyle: 'italic',
          letterSpacing: -1.1,
          lineHeight: Math.round(fontSize * 1.12),
        }}
      >
        sparzi
      </Text>
      <Text
        style={{
          color: '#32E850',
          fontSize: Math.round(fontSize * 1.1),
          fontWeight: '900',
          marginLeft: 1,
          lineHeight: Math.round(fontSize * 1.12),
        }}
      >
        .
      </Text>
    </View>
  );
}
