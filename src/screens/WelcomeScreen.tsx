import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark, SparziWordmark } from '../components/BrandMark.tsx';
import { Avatar, Pill } from '../components/Primitives.tsx';
import { DEMO_PERSONAS } from '../data/seed.ts';
import { radii, spacing, touchTargetMin } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';

const WELCOME_MEMBERS = [
  { initials: 'ML', color: '#16A34A' },
  { initials: 'EO', color: '#0EA5E9' },
  { initials: 'TH', color: '#10B981' },
  { initials: 'DB', color: '#2563EB' },
  { initials: 'PN', color: '#0D9488' },
];

export function WelcomeScreen() {
  const { palette, dispatch, navigate } = useSparziStore();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { backgroundColor: palette.baseBg }]}>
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
          <Pill label="LIVE DEMO · v2.2.0 SOCIAL" tone="emerald" />
        </View>

        <View style={styles.heroCenter}>
          <BrandMark size={136} />
          <SparziWordmark fontSize={54} />
          <Text style={styles.slogan}>Your World. Your People. Your Spark.</Text>

          <View style={styles.avatarStrip} accessible accessibilityLabel="Sample demo members">
            {WELCOME_MEMBERS.map((member, idx) => (
              <View
                key={member.initials}
                style={[styles.avatarWrap, idx > 0 ? { marginLeft: -10 } : null]}
              >
                <Avatar initials={member.initials} color={member.color} size={42} ring />
              </View>
            ))}
          </View>

          <View style={styles.featurePills}>
            <Pill label="Friends & Feed" tone="neutral" />
            <Pill label="Photos & Stories" tone="neutral" />
            <Pill label="Watch & Live" tone="neutral" />
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={() => navigate('registration')}
            accessibilityRole="button"
            accessibilityLabel="Create Account"
            style={({ pressed }) => [
              styles.primaryPill,
              {
                backgroundColor: palette.emerald,
                borderColor: palette.emeraldBright,
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <Text style={[styles.primaryPillText, { color: palette.textOnAccent }]}>
              Create Account
            </Text>
          </Pressable>

          <Pressable
            onPress={() => navigate('login')}
            accessibilityRole="button"
            accessibilityLabel="Log In"
            style={({ pressed }) => [
              styles.secondaryPill,
              {
                backgroundColor: palette.cardSurface,
                borderColor: palette.borderSubtle,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[styles.secondaryPillText, { color: palette.textPrimary }]}>Log In</Text>
          </Pressable>

          <Pressable
            onPress={() => dispatch({ type: 'LOGIN', personaId: DEMO_PERSONAS[0].id })}
            accessibilityRole="button"
            accessibilityLabel="Explore demo immediately"
            style={styles.exploreLink}
          >
            <Text style={[styles.exploreText, { color: palette.emeraldBright }]}>
              Explore Demo →
            </Text>
          </Pressable>

          <Text style={[styles.footerNote, { color: palette.textMuted }]}>
            Fictional local demo · Zero real PII collected · Supabase Ready
          </Text>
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
    gap: spacing.xl,
  },
  topBadge: {
    alignItems: 'center',
  },
  heroCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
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
  avatarStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  avatarWrap: {
    borderRadius: 24,
  },
  featurePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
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
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPillText: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryPill: {
    width: '100%',
    minHeight: 52,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryPillText: {
    fontSize: 16,
    fontWeight: '700',
  },
  exploreLink: {
    minHeight: touchTargetMin,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  exploreText: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  footerNote: {
    fontSize: 11.5,
    textAlign: 'center',
  },
});
