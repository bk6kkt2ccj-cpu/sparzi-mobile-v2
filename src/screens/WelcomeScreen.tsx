import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { BrandMark } from '../components/BrandMark.tsx';
import { ActionButton, Pill } from '../components/Primitives.tsx';
import { DEMO_PERSONAS } from '../data/seed.ts';
import { radii, spacing, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';

function SparkIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3L14.3 9.2L20.5 11.5L14.3 13.8L12 20L9.7 13.8L3.5 11.5L9.7 9.2L12 3Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ShieldIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.5L5.5 6.2V11.8C5.5 16.05 8.27 19.65 12 21C15.73 19.65 18.5 16.05 18.5 11.8V6.2L12 3.5Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path
        d="M9.2 12L11.2 14L15 10"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CirclesIcon({ color }: { color: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
      <Circle cx="9.5" cy="12" r="5" stroke={color} strokeWidth={2} />
      <Circle cx="15" cy="12" r="4.5" stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export function WelcomeScreen() {
  const { palette, dispatch, navigate } = useSparziStore();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.baseBg }}
      contentContainerStyle={styles.container}
    >
      {/* Hero section */}
      <View style={styles.heroBlock}>
        <View
          style={[
            styles.haloOuter,
            {
              backgroundColor: palette.emeraldSoft,
              borderColor: palette.emeraldBorder,
            },
          ]}
        >
          <View
            style={[
              styles.haloInner,
              {
                backgroundColor: palette.deepSurface,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <BrandMark size={84} />
          </View>
        </View>

        <View style={styles.brandBadgeRow}>
          <Text style={[styles.wordmark, { color: palette.textPrimary }]}>Sparzi</Text>
          <Pill label="2.0 DEMO" tone="emerald" />
        </View>

        <Text
          accessibilityRole="header"
          style={[typeScale.hero, styles.slogan, { color: palette.textPrimary }]}
        >
          Your World.{'\n'}Your People.{'\n'}Your Spark.
        </Text>

        <Text style={[typeScale.body, styles.subtitle, { color: palette.textSecondary }]}>
          A calmer, privacy-first social experience built for curious communities, clear controls,
          and respectful conversation.
        </Text>
      </View>

      {/* Concise highlights */}
      <View
        style={[
          styles.highlightsCard,
          {
            backgroundColor: palette.cardSurface,
            borderColor: palette.borderSubtle,
          },
        ]}
      >
        <View style={styles.highlightRow}>
          <View
            style={[
              styles.highlightIconWrap,
              { backgroundColor: palette.emeraldSoft, borderColor: palette.emeraldBorder },
            ]}
          >
            <CirclesIcon color={palette.emeraldBright} />
          </View>
          <View style={styles.highlightCopy}>
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
              Intentional Circles
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
              Topic-led communities with visible rules and youth-safe moderation.
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: palette.borderSubtle }]} />

        <View style={styles.highlightRow}>
          <View
            style={[
              styles.highlightIconWrap,
              { backgroundColor: palette.infoSoft, borderColor: 'rgba(56, 189, 248, 0.4)' },
            ]}
          >
            <ShieldIcon color={palette.info} />
          </View>
          <View style={styles.highlightCopy}>
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
              Safety by Default
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
              Private profiles, DM shields, and stricter teen safeguards out of the box.
            </Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: palette.borderSubtle }]} />

        <View style={styles.highlightRow}>
          <View
            style={[
              styles.highlightIconWrap,
              { backgroundColor: palette.emeraldSoft, borderColor: palette.emeraldBorder },
            ]}
          >
            <SparkIcon color={palette.emeraldBright} />
          </View>
          <View style={styles.highlightCopy}>
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
              Accessible Craft
            </Text>
            <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
              High-contrast mode, captions always on, and calm 44pt+ touch controls.
            </Text>
          </View>
        </View>
      </View>

      {/* Simulated demo notice */}
      <View
        style={[
          styles.demoNotice,
          {
            backgroundColor: palette.deepSurface,
            borderColor: palette.borderSubtle,
          },
        ]}
      >
        <Pill label="SIMULATED" tone="warning" />
        <Text style={[typeScale.caption, { color: palette.textSecondary, flex: 1 }]}>
          This interactive preview uses fictional personas and local in-memory data only — no real
          accounts or personal information are collected.
        </Text>
      </View>

      {/* Primary CTAs */}
      <View style={styles.ctaStack}>
        <ActionButton
          label="Create Account"
          onPress={() => navigate('registration')}
          variant="primary"
          accessibilityLabel="Create a fictional demo account"
        />
        <ActionButton
          label="Log In"
          onPress={() => navigate('login')}
          variant="secondary"
          accessibilityLabel="Log in with a fictional demo persona"
        />
        <ActionButton
          label="Explore Demo"
          onPress={() => dispatch({ type: 'LOGIN', personaId: DEMO_PERSONAS[0].id })}
          variant="ghost"
          accessibilityLabel={`Explore demo immediately as ${DEMO_PERSONAS[0].displayName}`}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  heroBlock: {
    alignItems: 'center',
    gap: spacing.md,
  },
  haloOuter: {
    width: 126,
    height: 126,
    borderRadius: 63,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloInner: {
    width: 106,
    height: 106,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  wordmark: {
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  slogan: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 340,
  },
  highlightsCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  highlightIconWrap: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  highlightCopy: {
    flex: 1,
    gap: 2,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  demoNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  ctaStack: {
    gap: spacing.sm + 2,
  },
});
