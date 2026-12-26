import { createElement, useMemo, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { PostMediaView } from '../components/PostMediaView.tsx';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { ActionButton, OrbitalArt, Pill } from '../components/Primitives.tsx';
import { radii, spacing, touchTargetMin, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { ArtworkTone, Audience, PostMedia } from '../types/domain.ts';
import { processWebMediaFile } from '../utils/mediaPicker.ts';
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
  { id: 'orbital', label: 'Sunset' },
  { id: 'forest', label: 'Garden' },
  { id: 'cobalt', label: 'Music' },
  { id: 'studio', label: 'Studio' },
  { id: 'aurora', label: 'Café' },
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
  const [attachedMedia, setAttachedMedia] = useState<PostMedia | null>(null);
  const [mediaAltText, setMediaAltText] = useState('');
  const [mediaBusy, setMediaBusy] = useState(false);
  const [tagsRaw, setTagsRaw] = useState('');
  const [pollEnabled, setPollEnabled] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [formError, setFormError] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const parsedTags = useMemo(() => parseTags(tagsRaw), [tagsRaw]);

  const charCount = body.length;
  const nearLimit = charCount >= Math.floor(MAX_POST_LENGTH * 0.9);
  const atLimit = charCount >= MAX_POST_LENGTH;

  async function handleFileChange(event: { target: HTMLInputElement | null }) {
    const file = event.target?.files?.[0];
    if (!file) return;
    setFormError(null);
    setMediaBusy(true);
    const result = await processWebMediaFile(file);
    setMediaBusy(false);
    if (event.target) event.target.value = '';
    if (result.error) {
      setFormError(result.error);
      return;
    }
    if (result.media) {
      setAttachedMedia(result.media);
      setMediaTone(undefined);
    }
  }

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
    setAttachedMedia(null);
    setMediaAltText('');
    setTagsRaw('');
    setPollEnabled(false);
    setPollQuestion('');
    setPollOptions(['', '']);
    setFormError(null);
  }

  function handlePublish() {
    const trimmed = body.trim();
    if (!attachedMedia || trimmed.length > 0) {
      const bodyCheck = validatePostBody(body);
      if (!bodyCheck.valid) {
        setFormError(bodyCheck.error ?? 'Write a spark or attach a photo/video before publishing.');
        return;
      }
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
        ? `${ARTWORK_OPTIONS.find((a) => a.id === mediaTone)?.label ?? 'Sunset'} Artwork · Demo`
        : undefined;

    const finalMedia: PostMedia | undefined = attachedMedia
      ? {
          ...attachedMedia,
          altText: mediaAltText.trim() ? sanitizeText(mediaAltText, 140) : undefined,
        }
      : undefined;

    dispatch({
      type: 'PUBLISH_POST',
      payload: {
        body,
        audience,
        circleId: selectedCircleId,
        mediaTone: finalMedia ? undefined : mediaTone,
        mediaLabel: !finalMedia && mediaTone ? cleanMediaLabel : undefined,
        media: finalMedia,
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
        {/* Reference-matched author header */}
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={[styles.screenTitle, { color: palette.textPrimary }]}>
              {state.currentUser?.displayName ?? 'Create Post'}
            </Text>
            <Text style={[styles.screenSubtitle, { color: palette.textSecondary }]}>
              @{state.currentUser?.handle ?? 'sparzi.demo'} · {audience}
            </Text>
          </View>
          <ActionButton
            label="Share"
            variant="primary"
            compact
            onPress={handlePublish}
            accessibilityLabel="Share spark to feed"
          />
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

        {/* Open Body Composer matching photo-1.jpg */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <View style={styles.labelRow}>
            <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>What&apos;s sparking today?</Text>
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
            placeholder="Share a photo, video, question, or idea with your Circles…"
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

        {/* Quick 4-tile media bar matching photo-1.jpg */}
        <View
          style={[
            styles.quickBar,
            { backgroundColor: palette.cardSurface, borderColor: palette.borderSubtle },
          ]}
        >
          <Pressable
            onPress={() => {
              if (Platform.OS === 'web') imageInputRef.current?.click();
              else setFormError('Photo upload is enabled in the browser / Safari demo.');
            }}
            accessibilityRole="button"
            accessibilityLabel="Add photo"
            style={({ pressed }) => [styles.quickTile, { opacity: pressed ? 0.72 : 1 }]}
          >
            <View style={[styles.quickIconBox, { backgroundColor: 'rgba(56, 189, 248, 0.16)' }]}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                <Rect x={3} y={4} width={18} height={16} rx={3} stroke="#7DD3FC" strokeWidth={2} />
                <Circle cx={9} cy={9.5} r={1.6} fill="#7DD3FC" />
                <Path d="M21 15L16 10L5 20" stroke="#7DD3FC" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
            <Text style={[styles.quickLabel, { color: palette.textSecondary }]}>Photo</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              if (Platform.OS === 'web') videoInputRef.current?.click();
              else setFormError('Video upload is enabled in the browser / Safari demo.');
            }}
            accessibilityRole="button"
            accessibilityLabel="Add video"
            style={({ pressed }) => [styles.quickTile, { opacity: pressed ? 0.72 : 1 }]}
          >
            <View style={[styles.quickIconBox, { backgroundColor: 'rgba(244, 63, 94, 0.18)' }]}>
              <Text style={styles.quickIconGlyph}>▶</Text>
            </View>
            <Text style={[styles.quickLabel, { color: palette.textSecondary }]}>Video</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setPollEnabled((prev) => !prev);
              if (formError) setFormError(null);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: pollEnabled }}
            accessibilityLabel={pollEnabled ? 'Remove poll' : 'Add poll'}
            style={({ pressed }) => [
              styles.quickTile,
              pollEnabled ? { backgroundColor: palette.emeraldSoft, borderRadius: radii.md } : null,
              { opacity: pressed ? 0.72 : 1 },
            ]}
          >
            <View style={[styles.quickIconBox, { backgroundColor: 'rgba(250, 204, 21, 0.18)' }]}>
              <Text style={styles.quickIconGlyph}>📊</Text>
            </View>
            <Text
              style={[
                styles.quickLabel,
                { color: pollEnabled ? palette.emeraldBright : palette.textSecondary },
              ]}
            >
              Poll
            </Text>
          </Pressable>
          <Pressable
            onPress={() =>
              dispatch({
                type: 'TOAST',
                text: 'Live Rooms coming soon with Supabase Realtime.',
              })
            }
            accessibilityRole="button"
            accessibilityLabel="Live Rooms coming soon"
            style={({ pressed }) => [styles.quickTile, { opacity: pressed ? 0.72 : 1 }]}
          >
            <View style={[styles.quickIconBox, { backgroundColor: 'rgba(239, 68, 68, 0.18)' }]}>
              <Text style={styles.quickIconGlyph}>📡</Text>
            </View>
            <Text style={[styles.quickLabel, { color: palette.textSecondary }]}>Live</Text>
          </Pressable>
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
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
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
                      flex: 1,
                      minHeight: touchTargetMin,
                      borderRadius: radii.pill,
                      alignItems: 'center',
                      backgroundColor: selected ? palette.emerald : palette.deepSurface,
                      borderColor: selected ? palette.emeraldBright : palette.borderSubtle,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.audienceLabel,
                      {
                        fontSize: 13.5,
                        color: selected ? palette.textOnAccent : palette.textPrimary,
                        fontWeight: selected ? '800' : '600',
                      },
                    ]}
                  >
                    {opt.label}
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

        {/* Real Photo & Video Upload Card (Local Demo Only) */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.cardSurface, borderColor: palette.emeraldBorder },
          ]}
        >
          <View style={styles.labelRow}>
            <Text style={[styles.fieldLabel, { color: palette.textPrimary }]}>
              Photo or Video
            </Text>
            <Pill label="Stays on Device" tone="emerald" />
          </View>
          <Text style={[styles.audienceHint, { color: palette.textSecondary }]}>
            Pick a picture or video from your library or camera. Nothing leaves this device in Demo Mode.
          </Text>

          {Platform.OS === 'web'
            ? [
                createElement('input', {
                  key: 'img-input',
                  ref: imageInputRef,
                  type: 'file',
                  accept: 'image/*',
                  'data-testid': 'photo-input',
                  style: { display: 'none' },
                  onChange: handleFileChange,
                }),
                createElement('input', {
                  key: 'vid-input',
                  ref: videoInputRef,
                  type: 'file',
                  accept: 'video/*',
                  'data-testid': 'video-input',
                  style: { display: 'none' },
                  onChange: handleFileChange,
                }),
              ]
            : null}

          <View style={styles.mediaActionsRow}>
            <View style={styles.flexOne}>
              <ActionButton
                label={mediaBusy ? 'Loading…' : '📷 Add Photo'}
                variant="primary"
                compact
                disabled={mediaBusy}
                onPress={() => {
                  if (Platform.OS === 'web') imageInputRef.current?.click();
                  else setFormError('Photo upload is enabled in the browser / Safari demo.');
                }}
                accessibilityLabel="Add a photo from your library or camera"
              />
            </View>
            <View style={styles.flexOne}>
              <ActionButton
                label={mediaBusy ? 'Loading…' : '🎥 Add Video'}
                variant="secondary"
                compact
                disabled={mediaBusy}
                onPress={() => {
                  if (Platform.OS === 'web') videoInputRef.current?.click();
                  else setFormError('Video upload is enabled in the browser / Safari demo.');
                }}
                accessibilityLabel="Add a video from your library or camera"
              />
            </View>
          </View>

          {attachedMedia ? (
            <View style={styles.artPreviewWrap}>
              <PostMediaView media={{ ...attachedMedia, altText: mediaAltText || attachedMedia.altText }} />
              {attachedMedia.ephemeral ? (
                <Text style={[styles.audienceHint, { color: palette.warning }]}>
                  Large video plays smoothly right now during this session (not cached after reload).
                </Text>
              ) : null}
              <TextInput
                value={mediaAltText}
                onChangeText={setMediaAltText}
                maxLength={140}
                placeholder="Optional alt text / caption for accessibility..."
                placeholderTextColor={palette.textMuted}
                accessibilityLabel="Photo or video alt text description"
                style={[
                  styles.altInput,
                  {
                    backgroundColor: palette.inputSurface,
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  },
                ]}
              />
              <ActionButton
                label="Remove Media"
                variant="secondary"
                compact
                onPress={() => {
                  setAttachedMedia(null);
                  setMediaAltText('');
                }}
                accessibilityLabel="Remove attached photo or video"
              />
            </View>
          ) : null}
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
                  `${ARTWORK_OPTIONS.find((a) => a.id === mediaTone)?.label ?? 'Sunset'} Preview`
                }
              />
              <TextInput
                value={mediaLabel}
                onChangeText={setMediaLabel}
                placeholder="Optional artwork label (e.g. Golden Hour Overlook)"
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
            placeholder="Comma-separated, e.g. photography, travel, music"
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
            label="Share"
            variant="primary"
            onPress={handlePublish}
            accessibilityLabel="Share spark to local demo feed"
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
  mediaActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexOne: { flex: 1 },
  altInput: {
    minHeight: touchTargetMin,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    ...typeScale.caption,
  },
  quickBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radii.xl,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    gap: spacing.xs,
  },
  quickTile: {
    flex: 1,
    minHeight: touchTargetMin + 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  quickIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickIconGlyph: {
    fontSize: 18,
    color: '#FFFFFF',
  },
  quickLabel: {
    ...typeScale.micro,
    fontWeight: '700',
  },
});
