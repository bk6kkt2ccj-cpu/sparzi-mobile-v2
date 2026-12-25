import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { calculateSparkScore, deriveEligibility, deriveSparkSignals } from '../src/engine/sparkEngine.ts';
import { localDemoRepository } from '../src/services/api.ts';
import { sanitizeMediaForStorage } from '../src/utils/mediaPicker.ts';

describe('media posts — photo and video publishing in demo mode', () => {
  it('publishes a photo-only post with a clean default caption and Spark Engine quality bonus', () => {
    const loggedIn = localDemoRepository.loginDemo(localDemoRepository.bootstrap(), 'persona-maya').state;
    const res = localDemoRepository.publishPost(loggedIn, {
      body: '',
      audience: 'public',
      media: {
        type: 'image',
        uri: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        mimeType: 'image/jpeg',
        fileName: 'sunset.jpg',
        altText: 'Warm ocean sunset',
        ephemeral: false,
      },
    });

    assert.equal(res.error, undefined);
    const created = res.state.posts[0];
    assert.equal(created.body, 'Shared a demo photo.');
    assert.equal(created.media?.type, 'image');
    assert.equal(created.media?.altText, 'Warm ocean sunset');
    assert.equal(created.mediaTone, undefined);

    const ctx = {
      currentUser: res.state.currentUser,
      joinedCircleIds: new Set(['circle-builders']),
      blockedUserIds: new Set<string>(),
      mutedUserIds: new Set<string>(),
      settings: res.state.settings,
    };
    const withMedia = deriveSparkSignals(created, ctx);
    const withoutMedia = deriveSparkSignals({ ...created, media: undefined }, ctx);
    assert.equal(withMedia.quality, withoutMedia.quality + 16);
    assert.ok(calculateSparkScore(withMedia, deriveEligibility(created, ctx)) !== null);
  });

  it('publishes a video post with caption and strips ephemeral blob URLs for storage', () => {
    const loggedIn = localDemoRepository.loginDemo(localDemoRepository.bootstrap(), 'persona-devon').state;
    const res = localDemoRepository.publishPost(loggedIn, {
      body: 'Testing our robotics wheel mount clip!',
      audience: 'circles',
      circleId: 'circle-builders',
      media: {
        type: 'video',
        uri: 'blob:https://example.com/1234',
        mimeType: 'video/mp4',
        fileName: 'robot.mp4',
        ephemeral: true,
      },
    });

    assert.equal(res.error, undefined);
    const created = res.state.posts[0];
    assert.equal(created.media?.type, 'video');
    assert.equal(sanitizeMediaForStorage(created.media), undefined);
    assert.deepEqual(
      sanitizeMediaForStorage({
        type: 'image',
        uri: 'data:image/jpeg;base64,abc',
        mimeType: 'image/jpeg',
        ephemeral: false,
      }),
      {
        type: 'image',
        uri: 'data:image/jpeg;base64,abc',
        mimeType: 'image/jpeg',
        ephemeral: false,
      },
    );
  });
});
