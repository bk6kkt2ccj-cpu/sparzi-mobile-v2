import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  buildPersonalizedSuggestions,
  createEmptySparkSearchMl,
  rankSparkSearchResults,
  recordSparkSearchAction,
  recordSparkSearchQuery,
  tokenizeSearchQuery,
  type SparkSearchDocument,
} from '../src/utils/sparkAiSearch.ts';

const DOCS: SparkSearchDocument[] = [
  { id: 'p1', kind: 'post', title: 'Golden Hour Overlook', snippet: 'Sunset camera walk tips with natural light.', author: 'Elena', tags: ['sunset', 'photos'] },
  { id: 'v1', kind: 'video', title: 'Cozy Lo-Fi Synth Session', snippet: 'Relaxing beats for evening focus.', author: 'Kai', tags: ['music', 'synth'] },
  { id: 'c1', kind: 'circle', title: 'Cozy Coffee Club', snippet: 'Morning espresso & cafe finds.', tags: ['coffee', 'morning'] },
  { id: 'u1', kind: 'person', title: 'Hana Kim', snippet: 'Plants, tea & calm mornings.', tags: ['coffee', 'garden'] },
];

describe('Sierra AI 2.0 — Personalized Search Engine', () => {
  it('tokenizes queries cleanly while filtering stop words and unsafe keys', () => {
    assert.deepEqual(tokenizeSearchQuery('find me the best #coffee & __proto__ tips'), ['best', 'coffee', 'tips']);
  });

  it('filters by category and ranks exact matches highest', () => {
    const ml = createEmptySparkSearchMl();
    const res = rankSparkSearchResults(DOCS, 'coffee', ml, 'all');
    assert.equal(res.length, 2);
    assert.equal(res[0].doc.id, 'c1');

    const onlyCircles = rankSparkSearchResults(DOCS, 'coffee', ml, 'circle');
    assert.equal(onlyCircles.length, 1);
    assert.equal(onlyCircles[0].doc.kind, 'circle');
  });

  it('personalizes rankings and suggestions as the user searches, posts, and shares', () => {
    let ml = createEmptySparkSearchMl();
    ml = recordSparkSearchQuery(ml, 'synth music');
    ml = recordSparkSearchQuery(ml, 'music beats');
    ml = recordSparkSearchAction(ml, DOCS[1], 'share');
    ml = recordSparkSearchAction(ml, DOCS[1], 'post');

    assert.equal(ml.totalSearches, 2);
    assert.equal(ml.totalShares, 1);
    assert.equal(ml.totalPostsFromSearch, 1);

    const ranked = rankSparkSearchResults(DOCS, '', ml, 'all');
    assert.equal(ranked[0].doc.id, 'v1');
    assert.equal(ranked[0].personalized, true);

    const suggestions = buildPersonalizedSuggestions(ml);
    assert.equal(suggestions[0], 'music');
  });

  it('guards against prototype-pollution keys and malformed docs', () => {
    let ml = createEmptySparkSearchMl();
    ml = recordSparkSearchQuery(ml, 'constructor prototype', ['__proto__']);
    assert.equal(Object.prototype.hasOwnProperty.call(ml.topics, 'constructor'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(ml.topics, '__proto__'), false);
    const res = rankSparkSearchResults([null as unknown as SparkSearchDocument, ...DOCS], 'sunset', ml);
    assert.equal(res.length, 1);
  });
});
