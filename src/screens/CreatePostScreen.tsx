import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ActionButton, OrbitalArt, Pill } from '../components/Primitives.tsx';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { ArtworkTone, Audience } from '../types/domain.ts';
import {
  MAX_POST_LENGTH,
  MAX_TAGS,
  parseTags,
  sanitizeText,
  validatePoll,
  validatePostBody,
} from '../utils/safety.ts';

const AUDIENCE_OPTIONS: { id: Audience; label: string; hint: string }[] = [
  { id: 'friends', label: 'Friends', hint: 'Only close demo friends' },
  { id: 'circles', label: 'Circles', hint: 'Members in selected circles' },
  { id: 'public', label: 'Public', hint: 'Visible across the demo feed' },
];

const ARTWORK_OPTIONS: { id: ArtworkTone; label: string }[] = [
  { id: 'orbital', label: 'Orbital' },
  { id: 'forest', label: 'Forest' },
  { id: 'cobalt', label: 'Cobalt' },
  { id: 'studio', label: 'Studio' },
  { id: 'aurora', label: 'Aurora' },
];

export function CreatePostScreen() {
  const { state, palette, dispatch } = useSparziStore();

  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<Audience>(
    state.settings.youthSafetyMode ? 'circles' : 'public',
  );
  const [selectedCircleId, setSelectedCircleId] = useState<string | undefined>(undefined);
  const [mediaTone, setMediaTone] = useState<ArtworkTone | undefined>('aurora');
  const [mediaLabel, setMediaLabel] = useState('');
  const [tagsRaw, setTagsRaw] = useState('');
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [formError, setFormError] = useState<string | null>(null);

  const parsedTags = useMemo(() => parseTags(tagsRaw), [tagsRaw]);

  const charCount = body.length;
  const nearLimit = charCount >= Math.floor(MAX_POST_LENGTH * 0.9);
  const atLimit = charCount >= MAX_POST_LENGTH;

  function updatePollOption(index: number, value: string) {
    setPollOptions((prev) => prev.map((opt, idx) => (idx === index ? value : opt)));
    if (formError) setFormError(null);
  }

  function addPollOption() {
    if (pollOptions.length >= 3) return;
    setPollOptions((prev) => [...prev, '']);
  }

  function removeLastPollOption() {
    if (pollOptions.length <= 2) return;
    setPollOptions((prev) => prev.slice(0, prev.length - 1));
  }

  function clearDraft() {
    setBody('');
    setSelectedCircleId(undefined);
    setMediaTone('aurora');
    setMediaLabel('');
    setTagsRaw('');
    setPollEnabled(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setFormError(null);
  }

  function handlePublish() {
    const bodyCheck = validatePostBody(body);
    if (!bodyCheck.valid) {
      setFormError(bodyCheck.error ?? 'Write a spark before publishing.');
      return;
    }

    if (pollEnabled) {
      const pollCheck = validatePoll(pollQuestion, pollOptions);
      if (!pollCheck.valid) {
        setFormError(pollCheck.error ?? 'Check your poll question and options.');
        return;
      }
    }

    const cleanMediaLabel = mediaLabel.trim()
      ? sanitizeText(mediaLabel, 48)
      : mediaTone
        ? `${ARTWORK_OPTIONS.find((a) => a.id === mediaTone)?.label ?? 'Orbital'} Artwork · Demo`
        : undefined;

    dispatch({
      type: 'PUBLISH_POST',
      payload: {
        body,
        audience,
        circleId: selectedCircleId,
        mediaTone,
        mediaLabel: mediaTone ? cleanMediaLabel : undefined,
        tags: parsedTags,
        pollQuestion: pollEnabled ? pollQuestion : undefined,
        pollOptions: pollEnabled ? pollOptions : undefined,
      },
    });

    clearDraft();
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.baseBg }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={[styles.screenTitle, { color: palette.textPrimary }]}>
              Create Spark
            </Text>
            <Text style={[styles.screenSubtitle, { color: palette.textSecondary }]}>
              Posts stay strictly inside your local Demo Mode feed.
            </Text>
          </View>
          <Pill label="Local Only" tone="emerald" />
        </View>

        {formError ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.errorBanner,
              { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
            ]}
          >
            <Text style={[styles.errorText, { color: palette.danger }]}>{formError}</Text>
          </View>
        ) : null}

        {/* Body Composer */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <View style={styles.labelRow}>
            <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>Your Spark</Text>
            <Text
              style={[
                styles.charCounter,
                {
                  color: atLimit
                    ? palette.danger
                    : nearLimit
                      ? palette.warning
                      : palette.textMuted,
                },
              ]}
            >
              {charCount} / {MAX_POST_LENGTH}
            </Text>
          </View>

          <TextInput
            value={body}
            onChangeText={(text) => {
              setBody(text);
              if (formError) setFormError(null);
            }}
            placeholder="Share a calm update, creative idea, or question for your Circles..."
            placeholderTextColor={palette.textMuted}
            multiline
            maxLength={MAX_POST_LENGTH}
            textAlignVertical="top"
            accessibilityLabel="Spark post body"
            style={[
              styles.composerInput,
              {
                backgroundColor: palette.inputSurface,
                borderColor: formError ? palette.danger : palette.borderSubtle,
                color: palette.textPrimary,
              },
            ]}
          />
        </View>

        {/* Audience selector */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <View style={styles.labelRow}>
            <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>Audience</Text>
            {state.settings.youthSafetyMode ? (
              <Pill label="Safety Default" tone="emerald" />
            ) : null}
          </View>
          <View style={styles.audienceRow}>
            {AUDIENCE_OPTIONS.map((opt) => {
              const selected = audience === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setAudience(opt.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Audience ${opt.label}: ${opt.hint}`}
                  style={({ pressed }) => [
                    styles.audienceCard,
                    {
                      backgroundColor: selected ? palette.emeraldSoft : palette.deepSurface,
                      borderColor: selected ? palette.emeraldBorder : palette.borderSubtle,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.audienceLabel,
                      { color: selected ? palette.emeraldBright : palette.textPrimary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  <Text style={[styles.audienceHint, { color: palette.textMuted }]}>
                    {opt.hint}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Optional Circle Picker */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>
            Circle (optional)
          </Text>
          <View style={styles.chipsWrap}>
            <Pressable
              onPress={() => setSelectedCircleId(undefined)}
              accessibilityRole="button"
              accessibilityState={{ selected: selectedCircleId === undefined }}
              accessibilityLabel="No circle selected"
              style={[
                styles.chip,
                {
                  backgroundColor:
                    selectedCircleId === undefined ? palette.emeraldSoft : palette.deepSurface,
                  borderColor:
                    selectedCircleId === undefined
                      ? palette.emeraldBorder
                      : palette.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color:
                      selectedCircleId === undefined
                        ? palette.emeraldBright
                        : palette.textSecondary,
                  },
                ]}
              >
                None
              </Text>
            </Pressable>

            {state.circles.map((circle) => {
              const selected = selectedCircleId === circle.id;
              return (
                <Pressable
                  key={circle.id}
                  onPress={() => setSelectedCircleId(circle.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Post to circle ${circle.name}`}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? palette.infoSoft : palette.deepSurface,
                      borderColor: selected ? palette.info : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? palette.info : palette.textSecondary },
                    ]}
                  >
                    {circle.isJoined ? '● ' : ''}
                    {circle.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Optional Artwork Theme Picker + Preview */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>
            Artwork Card (optional)
          </Text>
          <View style={styles.chipsWrap}>
            <Pressable
              onPress={() => setMediaTone(undefined)}
              accessibilityRole="button"
              accessibilityState={{ selected: mediaTone === undefined }}
              accessibilityLabel="No artwork"
              style={[
                styles.chip,
                {
                  backgroundColor:
                    mediaTone === undefined ? palette.emeraldSoft : palette.deepSurface,
                  borderColor:
                    mediaTone === undefined ? palette.emeraldBorder : palette.borderSubtle,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  {
                    color:
                      mediaTone === undefined ? palette.emeraldBright : palette.textSecondary,
                  },
                ]}
              >
                No Art
              </Text>
            </Pressable>

            {ARTWORK_OPTIONS.map((tone) => {
              const selected = mediaTone === tone.id;
              return (
                <Pressable
                  key={tone.id}
                  onPress={() => setMediaTone(tone.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={`Artwork theme ${tone.label}`}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected ? palette.emeraldSoft : palette.deepSurface,
                      borderColor: selected ? palette.emeraldBorder : palette.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? palette.emeraldBright : palette.textSecondary },
                    ]}
                  >
                    {tone.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {mediaTone ? (
            <View style={styles.artPreviewWrap}>
              <OrbitalArt
                tone={mediaTone}
                height={152}
                label={
                  mediaLabel.trim() ||
                  `${ARTWORK_OPTIONS.find((a) => a.id === mediaTone)?.label ?? 'Orbital'} Preview`
                }
              />
              <TextInput
                value={mediaLabel}
                onChangeText={setMediaLabel}
                placeholder="Optional artwork label (e.g. Crescent Moon Study)"
                placeholderTextColor={palette.textMuted}
                maxLength={48}
                accessibilityLabel="Artwork label"
                style={[
                  styles.singleInput,
                  {
                    backgroundColor: palette.inputSurface,
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  },
                ]}
              />
            </View>
          ) : null}
        </View>

        {/* Hashtags */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <View style={styles.labelRow}>
            <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>
              Tags (optional)
            </Text>
            <Text style={[styles.helperText, { color: palette.textMuted }]}>
              {parsedTags.length} / {MAX_TAGS}
            </Text>
          </View>

          <TextInput
            value={tagsRaw}
            onChangeText={setTagsRaw}
            placeholder="Comma-separated, e.g. design, space, a11y"
            placeholderTextColor={palette.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Comma-separated hashtags"
            style={[
              styles.singleInput,
              {
                backgroundColor: palette.inputSurface,
                borderColor: palette.borderSubtle,
                color: palette.textPrimary,
              },
            ]}
          />

          {parsedTags.length > 0 ? (
            <View style={styles.chipsWrap}>
              {parsedTags.map((tag) => (
                <Pill key={tag} label={`#${tag}`} tone="info" />
              ))}
            </View>
          ) : null}
        </View>

        {/* Interactive Poll Builder */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <View style={styles.labelRow}>
            <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>
              Interactive Poll
            </Text>
            <ActionButton
              label={pollEnabled ? 'Remove Poll' : '+ Add Poll'}
              variant={pollEnabled ? 'ghost' : 'secondary'}
              compact
              onPress={() => {
                setPollEnabled((prev) => !prev);
                if (formError) setFormError(null);
              }}
              accessibilityLabel={pollEnabled ? 'Remove poll from post' : 'Add poll to post'}
            />
          </View>

          {pollEnabled ? (
            <View style={styles.pollBuilder}>
              <TextInput
                value={pollQuestion}
                onChangeText={(text) => {
                  setPollQuestion(text);
                  if (formError) setFormError(null);
                }}
                placeholder="Ask a question (at least 4 characters)"
                placeholderTextColor={palette.textMuted}
                maxLength={120}
                accessibilityLabel="Poll question"
                style={[
                  styles.singleInput,
                  {
                    backgroundColor: palette.inputSurface,
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  },
                ]}
              />

              {pollOptions.map((opt, idx) => (
                <TextInput
                  key={`poll-opt-${idx}`}
                  value={opt}
                  onChangeText={(text) => updatePollOption(idx, text)}
                  placeholder={`Option ${idx + 1}`}
                  placeholderTextColor={palette.textMuted}
                  maxLength={48}
                  accessibilityLabel={`Poll option ${idx + 1}`}
                  style={[
                    styles.singleInput,
                    {
                      backgroundColor: palette.inputSurface,
                      borderColor: palette.borderSubtle,
                      color: palette.textPrimary,
                    },
                  ]}
                />
              ))}

              <View style={styles.pollControlsRow}>
                {pollOptions.length < 3 ? (
                  <ActionButton
                    label="+ Add 3rd Option"
                    variant="secondary"
                    compact
                    onPress={addPollOption}
                    accessibilityLabel="Add third poll option"
                  />
                ) : (
                  <ActionButton
                    label="Remove 3rd Option"
                    variant="ghost"
                    compact
                    onPress={removeLastPollOption}
                    accessibilityLabel="Remove third poll option"
                  />
                )}
              </View>
            </View>
          ) : (
            <Text style={[styles.helperText, { color: palette.textMuted }]}>
              Toggle on to include a 2–3 option simulated poll in your spark.
            </Text>
          )}
        </View>

        {/* Submit / Reset */}
        <View style={styles.footerActions}>
          <ActionButton
            label="Clear Draft"
            variant="ghost"
            onPress={clearDraft}
            accessibilityLabel="Clear post draft"
          />
          <ActionButton
            label="Publish Spark"
            variant="primary"
            onPress={handlePublish}
            accessibilityLabel="Publish spark to local demo feed"
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl + 16,
    gap: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerTextWrap: { flex: 1, gap: 2 },
  screenTitle: { ...typeScale.title },
  screenSubtitle: { ...typeScale.caption },
  errorBanner: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: { ...typeScale.caption, fontWeight: '700' },
  card: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing.lg,
    gap: spacing.md,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  fieldLabel: { ...typeScale.subtitle },
  charCounter: { ...typeScale.caption, fontWeight: '700' },
  helperText: { ...typeScale.caption },
  composerInput: {
    minHeight: 120,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    ...typeScale.body,
  },
  singleInput: {
    minHeight: touchTargetMin,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...typeScale.body,
  },
  audienceRow: { gap: spacing.sm },
  audienceCard: {
    minHeight: touchTargetMin + 10,
    borderWidth: 1,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: 'center',
    gap: 2,
  },
  audienceLabel: { ...typeScale.bodyStrong },
  audienceHint: { ...typeScale.caption },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  chip: {
    minHeight: touchTargetMin,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { ...typeScale.caption, fontWeight: '700' },
  artPreviewWrap: { gap: spacing.sm },
  pollBuilder: { gap: spacing.sm },
  pollControlsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
});
