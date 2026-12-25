import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ActionButton, Pill, ToggleRow } from '../components/Primitives.tsx';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { AgeBand } from '../types/domain.ts';
import {
  MAX_HANDLE_LENGTH,
  MAX_NAME_LENGTH,
  normalizeHandle,
  validateRegistration,
} from '../utils/safety.ts';

interface AgeBandOption {
  id: AgeBand;
  label: string;
  hint: string;
  tone: 'warning' | 'info' | 'emerald';
}

const AGE_BAND_OPTIONS: AgeBandOption[] = [
  { id: 'under_13', label: 'Under 13', hint: 'Blocked for safety', tone: 'warning' },
  { id: 'teen_13_15', label: '13–15', hint: 'Teen safety mode', tone: 'info' },
  { id: 'teen_16_17', label: '16–17', hint: 'Teen safety mode', tone: 'info' },
  { id: 'adult_18_plus', label: '18+', hint: 'Private by default', tone: 'emerald' },
];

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

export function RegistrationScreen() {
  const { palette, backendMode, authBusy, navigate, registerWithPassword } = useSparziStore();
  const insets = useSafeAreaInsets();
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [password, setPassword] = useState('');
  const [ageBand, setAgeBand] = useState<AgeBand>('adult_18_plus');
  const [acceptedSafetyPledge, setAcceptedSafetyPledge] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const normalizedPreview = normalizeHandle(handle);
  const isUnder13 = ageBand === 'under_13';

  async function handleSubmit() {
    const payload = {
      displayName,
      handle,
      ageBand,
      acceptedSafetyPledge,
    };
    const result = validateRegistration(payload);
    if (!result.valid) {
      setErrorMessage(result.error ?? 'Please review the fields above.');
      return;
    }
    if ((backendMode === 'live_api' || backendMode === 'supabase') && password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }
    setErrorMessage(null);
    const res = await registerWithPassword({ ...payload, password });
    if (!res.ok) {
      setErrorMessage(res.error ?? 'Could not create account.');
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
            Create Account
          </Text>
        </View>
        <Pill label="DEMO" tone="emerald" />
      </View>

      <Text style={[typeScale.body, { color: palette.textSecondary }]}>
        Use a fictional name and handle. Everything stays locally in this simulated demo.
      </Text>

      {/* Form card */}
      <View
        style={[
          styles.formCard,
          {
            backgroundColor: palette.cardSurface,
            borderColor: palette.borderSubtle,
          },
        ]}
      >
        {/* Fictional Display Name */}
        <View style={styles.fieldGroup}>
          <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
            Fictional Display Name
          </Text>
          <TextInput
            value={displayName}
            onChangeText={(text) => {
              setDisplayName(text);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="e.g. Jordan Sky"
            placeholderTextColor={palette.textMuted}
            maxLength={MAX_NAME_LENGTH}
            accessibilityLabel="Fictional display name"
            style={[
              styles.input,
              {
                backgroundColor: palette.inputSurface,
                borderColor: palette.borderSubtle,
                color: palette.textPrimary,
              },
            ]}
          />
        </View>

        {/* Demo Handle */}
        <View style={styles.fieldGroup}>
          <View style={styles.labelRow}>
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>Demo Handle</Text>
            {normalizedPreview ? (
              <Text style={[typeScale.caption, { color: palette.emeraldBright }]}>
                @{normalizedPreview}
              </Text>
            ) : null}
          </View>
          <View
            style={[
              styles.handleWrap,
              {
                backgroundColor: palette.inputSurface,
                borderColor: palette.borderSubtle,
              },
            ]}
          >
            <Text style={[typeScale.bodyStrong, { color: palette.textMuted }]}>@</Text>
            <TextInput
              value={handle}
              onChangeText={(text) => {
                setHandle(text);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="jordansky.demo"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={MAX_HANDLE_LENGTH}
              accessibilityLabel="Demo handle"
              style={[styles.handleInput, { color: palette.textPrimary }]}
            />
          </View>
        </View>

        {backendMode === 'live_api' || backendMode === 'supabase' ? (
          <View style={styles.fieldGroup}>
            <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
              {backendMode === 'supabase'
                ? 'Password (8+ chars, secured by Supabase Auth)'
                : 'Password (8+ chars, hashed with scrypt)'}
            </Text>
            <TextInput
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="Choose a strong password"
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
          </View>
        ) : null}

        {/* Age Band selector */}
        <View style={styles.fieldGroup}>
          <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>Age Band</Text>
          <View style={styles.ageGrid}>
            {AGE_BAND_OPTIONS.map((option) => {
              const selected = ageBand === option.id;
              const isBlockedBand = option.id === 'under_13';
              const borderColor = selected
                ? isBlockedBand
                  ? palette.danger
                  : option.tone === 'info'
                    ? palette.info
                    : palette.emeraldBright
                : palette.borderSubtle;
              const bgColor = selected
                ? isBlockedBand
                  ? palette.dangerSoft
                  : option.tone === 'info'
                    ? palette.infoSoft
                    : palette.emeraldSoft
                : palette.inputSurface;

              return (
                <Pressable
                  key={option.id}
                  onPress={() => {
                    setAgeBand(option.id);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`Age band ${option.label}, ${option.hint}`}
                  style={({ pressed }) => [
                    styles.ageButton,
                    {
                      backgroundColor: bgColor,
                      borderColor,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typeScale.bodyStrong,
                      {
                        color: selected && isBlockedBand ? palette.danger : palette.textPrimary,
                      },
                    ]}
                  >
                    {option.label}
                  </Text>
                  <Text
                    style={[
                      typeScale.micro,
                      {
                        color:
                          selected && isBlockedBand
                            ? palette.danger
                            : selected
                              ? palette.textPrimary
                              : palette.textMuted,
                      },
                    ]}
                  >
                    {option.hint}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Under-13 youth safety block notice */}
        {isUnder13 ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.safetyBlock,
              {
                backgroundColor: palette.dangerSoft,
                borderColor: palette.danger,
              },
            ]}
          >
            <Pill label="YOUTH SAFETY BLOCK" tone="danger" />
            <Text style={[typeScale.caption, { color: palette.textPrimary }]}>
              Sparzi requires accounts to be 13 or older. Under-13 registration is blocked to keep
              younger users safe. Please select another demo age band to continue.
            </Text>
          </View>
        ) : ageBand === 'teen_13_15' || ageBand === 'teen_16_17' ? (
          <View
            style={[
              styles.infoBanner,
              {
                backgroundColor: palette.infoSoft,
                borderColor: palette.info,
              },
            ]}
          >
            <Pill label="TEEN SAFETY DEFAULTS" tone="info" />
            <Text style={[typeScale.caption, { color: palette.textPrimary }]}>
              Friends-only DMs, strict content filter, hidden online status, and 45-minute wellness
              reminders will be enabled automatically.
            </Text>
          </View>
        ) : null}

        {/* Safety / no-real-data pledge */}
        <ToggleRow
          label="Safety & No-Real-Data Pledge"
          description="I am using fictional info and agree to keep Sparzi respectful, kind, and free of real personal data."
          value={acceptedSafetyPledge}
          onChange={(next) => {
            setAcceptedSafetyPledge(next);
            if (errorMessage) setErrorMessage(null);
          }}
        />
      </View>

      {/* Inline validation error */}
      {errorMessage ? (
        <View
          accessibilityRole="alert"
          style={[
            styles.errorBox,
            {
              backgroundColor: palette.dangerSoft,
              borderColor: palette.danger,
            },
          ]}
        >
          <Text style={[typeScale.caption, { color: palette.danger, fontWeight: '700' }]}>
            {errorMessage}
          </Text>
        </View>
      ) : null}

      {/* Actions */}
      <View style={styles.ctaStack}>
        <ActionButton
          label={
            isUnder13
              ? 'Registration Blocked (Under 13)'
              : authBusy
                ? 'Creating Account…'
                : backendMode === 'live_api' || backendMode === 'supabase'
                  ? 'Create Account'
                  : 'Create Demo Account'
          }
          onPress={() => {
            void handleSubmit();
          }}
          disabled={authBusy}
          variant={isUnder13 ? 'danger' : 'primary'}
          accessibilityLabel="Submit account registration"
        />
        <ActionButton
          label="Use an Existing Demo Persona"
          onPress={() => navigate('login')}
          variant="ghost"
        />
      </View>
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
  formCard: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  input: {
    minHeight: touchTargetMin + 4,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md + 2,
    fontSize: 15,
  },
  handleWrap: {
    minHeight: touchTargetMin + 4,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  handleInput: {
    flex: 1,
    minHeight: touchTargetMin,
    fontSize: 15,
  },
  ageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  ageButton: {
    flexBasis: '44%',
    flexGrow: 1,
    minHeight: touchTargetMin + 14,
    borderRadius: radii.md,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    justifyContent: 'center',
    gap: 2,
  },
  safetyBlock: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  infoBanner: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  errorBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  ctaStack: {
    gap: spacing.sm + 2,
  },
});
