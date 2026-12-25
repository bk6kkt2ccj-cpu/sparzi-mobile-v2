import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateDemoPostBatch } from '../src/data/demoFeedGenerator.ts';
import { SEED_POSTS } from '../src/data/seed.ts';

describe('demoFeedGenerator — infinite scrolling batches', () => {
  it('generates unique non-overlapping batches across multiple pages', () => {
    const existingIds = new Set(SEED_POSTS.map((p) => p.id));
    const collected: string[] = [];

    let totalCount = SEED_POSTS.length;
    for (let page = 0; page < 8; page += 1) {
      const batch = generateDemoPostBatch(totalCount, 4, existingIds);
      assert.equal(batch.length, 4);
      for (const post of batch) {
        assert.equal(existingIds.has(post.id), false, `duplicate id ${post.id}`);
        assert.ok(post.body.length >= 10);
        assert.ok(post.authorName.length >= 2);
        assert.ok(post.createdAtLabel.length >= 3);
        existingIds.add(post.id);
        collected.push(post.id);
      }
      totalCount += batch.length;
    }

    assert.equal(collected.length, 32);
    assert.equal(new Set(collected).size, 32);
  });

  it('cycles past the curated pool seamlessly with unique archive post IDs and polls', () => {
    const batch1 = generateDemoPostBatch(SEED_POSTS.length, 18);
    const ids1 = new Set(batch1.map((p) => p.id));
    const batch2 = generateDemoPostBatch(SEED_POSTS.length + 18, 6, ids1);

    assert.equal(batch2.length, 6);
    for (const post of batch2) {
      assert.equal(ids1.has(post.id), false);
      assert.match(post.body, /Demo Archive #2/);
    }
    assert.ok(batch1.some((p) => Boolean(p.poll)), 'expected at least one poll in generated pool');
  });
});
