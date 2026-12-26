import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ActionButton, Avatar, Pill } from '../components/Primitives.tsx';
import { DEMO_PERSONAS } from '../data/seed.ts';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import { isMinorAgeBand } from '../utils/safety.ts';

function BackArrow({ color }: { color: string }) {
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

export function LoginScreen() {
  const { palette, backendMode, authBusy, dispatch, navigate, loginWithPassword } = useSparziStore();
  const insets = useSafeAreaInsets();
  const [handle, setHandle] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  async function handleCredentialLogin() {
    setAuthError(null);
    const res = await loginWithPassword(handle, password);
    if (!res.ok) {
      setAuthError(res.error ?? 'Could not sign in.');
    }
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.baseBg }}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: Math.max(spacing.lg, insets.top + spacing.sm),
          paddingBottom: Math.max(spacing.xxxl, insets.bottom + spacing.lg),
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => navigate('welcome')}
          accessibilityRole="button"
          accessibilityLabel="Back to welcome"
          style={({ pressed }) => [
            styles.backButton,
            {
              backgroundColor: pressed ? palette.elevatedSurface : palette.deepSurface,
              borderColor: palette.borderSubtle,
            },
          ]}
        >
          <BackArrow color={palette.textPrimary} />
        </Pressable>
        <View style={styles.headerTitleCol}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={[typeScale.title, { color: palette.textPrimary }]}
          >
            {backendMode === 'live_api' || backendMode === 'supabase' ? 'Sign In' : 'Log In'}
          </Text>
        </View>
        <Pill
          label={backendMode === 'live_api' || backendMode === 'supabase' ? 'LIVE DB' : 'DEMO'}
          tone={backendMode === 'live_api' || backendMode === 'supabase' ? 'emerald' : 'warning'}
        />
      </View>

      {backendMode === 'live_api' || backendMode === 'supabase' ? (
        <View
          style={[
            styles.personaCard,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderStrong },
          ]}
        >
          <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
            Account Sign In
          </Text>
          <TextInput
            value={handle}
            onChangeText={setHandle}
            placeholder="Handle (e.g. mayalin.demo)"
            placeholderTextColor={palette.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Handle"
            style={[
              styles.input,
              {
                backgroundColor: palette.inputSurface,
                borderColor: palette.borderSubtle,
                color: palette.textPrimary,
              },
            ]}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password (demo accounts: SparziDemo!2026)"
            placeholderTextColor={palette.textMuted}
            secureTextEntry
            accessibilityLabel="Password"
            style={[
              styles.input,
              {
                backgroundColor: palette.inputSurface,
                borderColor: palette.borderSubtle,
                color: palette.textPrimary,
              },
            ]}
          />
          {authError ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.defaultsStrip,
                { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
              ]}
            >
              <Text style={[typeScale.caption, { color: palette.textPrimary }]}>{authError}</Text>
            </View>
          ) : null}
          <ActionButton
            label={authBusy ? 'Signing in…' : 'Sign In'}
            onPress={() => {
              void handleCredentialLogin();
            }}
            disabled={authBusy}
          />
        </View>
      ) : null}

      <Text style={[typeScale.body, { color: palette.textSecondary }]}>
        {backendMode === 'live_api'
          ? 'Or tap a fictional persona below to open a real SQLite-backed session immediately.'
          : 'Tap any fictional persona below to sign in locally. No passwords or real credentials are needed.'}
      </Text>

      {/* Demo personas list */}
      <View style={styles.personaList}>
        {DEMO_PERSONAS.map((persona) => {
          const isTeen = isMinorAgeBand(persona.ageBand);

          return (
            <Pressable
              key={persona.id}
              onPress={() => dispatch({ type: 'LOGIN', personaId: persona.id })}
              accessibilityRole="button"
              accessibilityLabel={`Sign in as ${persona.displayName}, ${isTeen ? 'Teen Safety Defaults' : 'Adult Demo'}`}
              style={({ pressed }) => [
                styles.personaCard,
                {
                  backgroundColor: pressed ? palette.elevatedSurface : palette.cardSurface,
                  borderColor: isTeen ? palette.info : palette.emeraldBorder,
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
            >
              <View style={styles.personaTopRow}>
                <Avatar
                  initials={persona.initials}
                  color={persona.avatarColor}
                  size={54}
                  ring={Boolean(persona.isVerifiedDemo)}
                />
                <View style={styles.personaIdentity}>
                  <Text style={[typeScale.subtitle, { color: palette.textPrimary }]}>
                    {persona.displayName}
                  </Text>
                  <Text style={[typeScale.caption, { color: palette.textMuted }]}>
                    @{persona.handle} · {persona.locationLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.badgeRow}>
                {isTeen ? (
                  <Pill label="Teen Safety Defaults" tone="info" />
                ) : (
                  <Pill label="Adult Demo (18+)" tone="emerald" />
                )}
                {persona.isVerifiedDemo ? <Pill label="Verified Demo" tone="neutral" /> : null}
              </View>

              <Text style={[typeScale.body, { color: palette.textSecondary }]}>{persona.bio}</Text>

              <View
                style={[
                  styles.defaultsStrip,
                  {
                    backgroundColor: isTeen ? palette.infoSoft : palette.deepSurface,
                    borderColor: palette.borderSubtle,
                  },
                ]}
              >
                <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
                  {isTeen
                    ? 'Includes friends-only DMs, strict content filter, hidden online status & 45m screen-time reminder.'
                    : 'Includes private-by-default profile, circles & friends DMs & standard content filter.'}
                </Text>
              </View>

              <View style={styles.interestsRow}>
                {persona.interests.map((interest) => (
                  <Pill key={interest} label={interest} tone="neutral" />
                ))}
              </View>

              <View style={styles.statsFooter}>
                <Text style={[typeScale.caption, { color: palette.textMuted, flex: 1 }]}>
                  {persona.followersCount.toLocaleString()} followers ·{' '}
                  {persona.followingCount.toLocaleString()} following · {persona.sparksCount} sparks
                </Text>
                <Text style={[typeScale.bodyStrong, { color: palette.emeraldBright }]}>
                  Enter →
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <Text style={[typeScale.caption, { color: palette.textMuted, textAlign: 'center' }]}>
        Want to test Teen Safety Defaults? Choose 13–15 or 16–17 in Create Account.
      </Text>

      <ActionButton
        label="Create a New Fictional Account"
        onPress={() => navigate('registration')}
        variant="secondary"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxxl,
    gap: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  backButton: {
    width: touchTargetMin,
    height: touchTargetMin,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleCol: {
    flex: 1,
  },
  personaList: {
    gap: spacing.md + 2,
  },
  personaCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.md,
  },
  personaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  personaIdentity: {
    flex: 1,
    gap: 2,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  defaultsStrip: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  interestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  statsFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  input: {
    minHeight: touchTargetMin + 4,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
});
