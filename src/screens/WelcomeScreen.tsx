import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { BrandMark, SparziWordmark } from '../components/BrandMark.tsx';
import { Pill } from '../components/Primitives.tsx';
import { DEMO_PERSONAS } from '../data/seed.ts';
import { radii, spacing, touchTargetMin } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';

export function WelcomeScreen() {
  const { palette, dispatch, navigate } = useSparziStore();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { backgroundColor: palette.voidBg }]}>
      {/* Cosmic blue & emerald horizon backdrop matching reference splash */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 400 840" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#020817" />
              <Stop offset="55%" stopColor="#041538" />
              <Stop offset="100%" stopColor="#02091A" />
            </LinearGradient>
            <RadialGradient id="glowTop" cx="50%" cy="28%" r="48%">
              <Stop offset="0%" stopColor="#0084FF" stopOpacity="0.30" />
              <Stop offset="100%" stopColor="#020817" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="glowGreen" cx="58%" cy="74%" r="45%">
              <Stop offset="0%" stopColor="#1CE84A" stopOpacity="0.28" />
              <Stop offset="100%" stopColor="#020817" stopOpacity="0" />
            </RadialGradient>
            <LinearGradient id="horizon" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor="#0095FF" />
              <Stop offset="50%" stopColor="#2EE65B" />
              <Stop offset="100%" stopColor="#00C2FF" />
            </LinearGradient>
          </Defs>
          <Rect width="400" height="840" fill="url(#sky)" />
          <Rect width="400" height="840" fill="url(#glowTop)" />
          <Rect width="400" height="840" fill="url(#glowGreen)" />
          <Ellipse cx="200" cy="705" rx="340" ry="190" fill="#031433" stroke="url(#horizon)" strokeWidth="2.5" opacity="0.92" />
          <Ellipse cx="200" cy="735" rx="300" ry="165" fill="none" stroke="#1CE84A" strokeWidth="1.2" opacity="0.35" />
        </Svg>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: Math.max(spacing.xxl, insets.top + spacing.md),
            paddingBottom: Math.max(spacing.xxl, insets.bottom + spacing.md),
          },
        ]}
      >
        <View style={styles.topBadge}>
          <View>
            <Pill label="LIVE DEMO · SPARK ENGINE v1.0" tone="emerald" />
          </View>
        </View>

        <View style={styles.heroCenter}>
          <BrandMark size={148} />
          <SparziWordmark fontSize={54} />
          <Text style={styles.slogan}>Your World. Your People. Your Spark.</Text>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => navigate('registration')}
            accessibilityRole="button"
            accessibilityLabel="Create Account"
            style={({ pressed }) => [styles.primaryPill, { opacity: pressed ? 0.88 : 1 }]}
          >
            <Text style={styles.primaryPillText}>Create Account</Text>
          </Pressable>

          <Pressable
            onPress={() => navigate('login')}
            accessibilityRole="button"
            accessibilityLabel="Log In"
            style={({ pressed }) => [styles.secondaryPill, { opacity: pressed ? 0.85 : 1 }]}
          >
            <Text style={styles.secondaryPillText}>Log In</Text>
          </Pressable>

          <Pressable
            onPress={() => dispatch({ type: 'LOGIN', personaId: DEMO_PERSONAS[0].id })}
            accessibilityRole="button"
            accessibilityLabel="Explore demo immediately"
            style={styles.exploreLink}
          >
            <Text style={styles.exploreText}>Explore Demo →</Text>
          </Pressable>

          <View style={styles.dots} aria-hidden>
            <View style={[styles.dot, styles.dotActive]} />
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxl,
    gap: spacing.xl,
  },
  topBadge: {
    alignItems: 'center',
  },
  heroCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginVertical: spacing.lg,
  },
  slogan: {
    color: '#F1F5FF',
    fontSize: 17,
    fontWeight: '700',
    fontStyle: 'italic',
    textAlign: 'center',
    maxWidth: 420,
    lineHeight: 24,
  },
  actions: {
    gap: spacing.md,
    alignItems: 'center',
    width: '100%',
  },
  primaryPill: {
    width: '100%',
    minHeight: 54,
    borderRadius: radii.pill,
    backgroundColor: '#19A82E',
    borderWidth: 1.5,
    borderColor: '#5AF26A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryPill: {
    width: '100%',
    minHeight: 52,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(5, 16, 40, 0.72)',
    borderWidth: 1.5,
    borderColor: 'rgba(219, 234, 254, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  exploreLink: {
    minHeight: touchTargetMin,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  exploreText: {
    color: '#4EF268',
    fontSize: 14,
    fontWeight: '800',
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing.xs,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.32)',
  },
  dotActive: {
    width: 18,
    backgroundColor: '#FFFFFF',
  },
});
