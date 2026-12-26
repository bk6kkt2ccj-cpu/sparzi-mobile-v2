import { createElement } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { radii, spacing, typeScale } from '../design/tokens.ts';
import { useSparziStore } from '../state/SparziStore.tsx';
import type { PostMedia } from '../types/domain.ts';

import { safeImageUri, safeVideoUri } from '../utils/safety.ts';

export interface PostMediaViewProps {
  media: PostMedia;
  maxHeight?: number;
}

/**
 * Renders user-attached local demo photos and videos safely across web/Safari.
 * Videos use native HTML5 `<video controls playsInline>` respecting Mute-by-default.
 */
export function PostMediaView({ media, maxHeight = 280 }: PostMediaViewProps) {
  const { palette, state } = useSparziStore();
  const validUri = media.type === 'video' ? safeVideoUri(media.uri) : safeImageUri(media.uri);

  if (!validUri) {
    return (
      <View
        style={[
          styles.wrap,
          { backgroundColor: palette.deepSurface, borderColor: palette.borderSubtle, padding: spacing.md },
        ]}
      >
        <Text style={[typeScale.caption, { color: palette.danger }]}>
          Media blocked by Safety Shield (unsupported or unsafe source).
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: palette.deepSurface, borderColor: palette.borderSubtle },
      ]}
    >
      {media.type === 'image' ? (
        <Image
          source={{ uri: validUri }}
          accessibilityLabel={media.altText || media.fileName || 'User uploaded demo photo'}
          resizeMode="cover"
          style={[styles.image, { height: Math.min(maxHeight, 260) }]}
        />
      ) : Platform.OS === 'web' ? (
        <View style={styles.videoShell}>
          {createElement('video', {
            src: validUri,
            controls: true,
            playsInline: true,
            muted: state.settings.audioMutedByDefault,
            preload: 'metadata',
            'aria-label': media.altText || media.fileName || 'User uploaded demo video',
            style: {
              width: '100%',
              maxWidth: '100%',
              maxHeight,
              display: 'block',
              backgroundColor: '#070A10',
              borderRadius: radii.md,
              objectFit: 'contain',
            },
          })}
        </View>
      ) : (
        <View style={styles.nativeFallback}>
          <Text style={[typeScale.bodyStrong, { color: palette.textPrimary }]}>
            Video Attached ({media.fileName || 'clip'})
          </Text>
          <Text style={[typeScale.caption, { color: palette.textSecondary }]}>
            Inline video playback runs inside Safari / browser demo preview.
          </Text>
        </View>
      )}

      <View style={styles.metaRow}>
        <Text numberOfLines={2} style={[styles.metaText, { color: palette.textSecondary }]}>
          {media.altText || (media.type === 'video' ? 'Demo Video' : 'Demo Photo')}
        </Text>
        <Text style={[styles.metaBadge, { color: palette.emeraldBright }]}>
          {media.ephemeral ? 'SESSION ONLY' : 'LOCAL DEMO'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: '100%',
    borderWidth: 1,
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    maxWidth: '100%',
    backgroundColor: '#070A10',
  },
  videoShell: {
    width: '100%',
    maxWidth: '100%',
    backgroundColor: '#070A10',
  },
  nativeFallback: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
  },
  metaText: {
    ...typeScale.micro,
    flex: 1,
  },
  metaBadge: {
    ...typeScale.micro,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
});
