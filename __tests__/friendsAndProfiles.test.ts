import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEMO_DIRECTORY,
  findDemoDirectoryProfile,
  searchDemoUsers,
} from '../src/data/demoUsers.ts';
import { createSeedState } from '../src/data/seed.ts';

describe('demoUsers — search & profile directory', () => {
  it('includes every seeded post author and persona with unique IDs and handles', () => {
    const ids = new Set(DEMO_DIRECTORY.map((u) => u.id));
    const handles = new Set(DEMO_DIRECTORY.map((u) => u.handle));
    assert.equal(ids.size, DEMO_DIRECTORY.length);
    assert.equal(handles.size, DEMO_DIRECTORY.length);
    assert.ok(DEMO_DIRECTORY.length >= 10);

    const seed = createSeedState();
    for (const post of seed.posts) {
      assert.ok(
        findDemoDirectoryProfile(post.authorId),
        `missing directory profile for ${post.authorId}`,
      );
    }
  });

  it('searches by name, @handle, and interest while excluding current user', () => {
    const byName = searchDemoUsers('elena');
    assert.equal(byName[0]?.id, 'user-elena');

    const byHandle = searchDemoUsers('@tariq.demo');
    assert.equal(byHandle[0]?.id, 'user-tariq');

    const byInterest = searchDemoUsers('photography');
    assert.ok(byInterest.some((u) => u.id === 'user-elena'));
    assert.ok(byInterest.some((u) => u.id === 'user-samira'));

    const excluded = searchDemoUsers('', 'persona-maya');
    assert.equal(excluded.some((u) => u.id === 'persona-maya'), false);
  });

  it('seeds initial friends and an incoming friend request cleanly', () => {
    const seed = createSeedState();
    assert.ok(seed.friendIds.length >= 2);
    assert.ok(seed.incomingFriendIds.length >= 1);
    assert.equal(seed.selectedProfileId, null);
  });
});
