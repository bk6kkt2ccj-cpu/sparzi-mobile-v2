export type SparkSearchCategory = 'all' | 'post' | 'video' | 'circle' | 'person';

export interface SparkSearchDocument {
  id: string;
  kind: Exclude<SparkSearchCategory, 'all'>;
  title: string;
  snippet: string;
  author?: string;
  tags?: readonly string[];
  popularity?: number;
}

export interface SparkSearchMlState {
  version: '2.0';
  totalSearches: number;
  totalShares: number;
  totalPostsFromSearch: number;
  recentQueries: string[];
  topics: Record<string, number>;
  typeBias: Record<Exclude<SparkSearchCategory, 'all'>, number>;
}

export interface SparkSearchResult {
  doc: SparkSearchDocument;
  score: number;
  matchPercent: number;
  personalized: boolean;
  matchedTerms: string[];
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);
const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'about', 'find', 'show', 'me', 'my', 'a', 'an', 'in', 'on', 'to', 'of', 'is', 'are']);

function cleanToken(raw: string): string {
  return String(raw || '').toLowerCase().replace(/^#+/, '').replace(/[^a-z0-9_-]/g, '').slice(0, 28);
}

export function tokenizeSearchQuery(raw: string): string[] {
  const parts = String(raw || '').slice(0, 160).toLowerCase().split(/\s+/);
  const out: string[] = [];
  for (const p of parts) {
    const tok = cleanToken(p);
    if (!tok || tok.length < 2 || STOP_WORDS.has(tok) || UNSAFE_KEYS.has(tok)) continue;
    if (!out.includes(tok)) out.push(tok);
    if (out.length >= 8) break;
  }
  return out;
}

export function createEmptySparkSearchMl(): SparkSearchMlState {
  return {
    version: '2.0',
    totalSearches: 0,
    totalShares: 0,
    totalPostsFromSearch: 0,
    recentQueries: [],
    topics: {},
    typeBias: { post: 0, video: 0, circle: 0, person: 0 },
  };
}

function capTopicMap(map: Record<string, number>, maxEntries = 40): Record<string, number> {
  const entries = Object.entries(map).filter(([k, v]) => !UNSAFE_KEYS.has(k) && Number.isFinite(v) && v > 0);
  entries.sort((a, b) => b[1] - a[1]);
  const out: Record<string, number> = {};
  for (const [k, v] of entries.slice(0, maxEntries)) {
    out[k] = Math.min(100, Math.round(v * 100) / 100);
  }
  return out;
}

export function recordSparkSearchQuery(
  prev: SparkSearchMlState,
  query: string,
  extraTags: readonly string[] = [],
): SparkSearchMlState {
  const cleanedQ = String(query || '').trim().slice(0, 100);
  const tokens = tokenizeSearchQuery(cleanedQ);
  const tags = Array.from(new Set([...tokens, ...extraTags.map(cleanToken)])).filter((t) => t && !UNSAFE_KEYS.has(t));
  const topics = { ...(prev?.topics || {}) };
  for (const t of tags) {
    topics[t] = (Number(topics[t]) || 0) + 1.5;
  }
  const recent = cleanedQ
    ? [cleanedQ, ...(prev?.recentQueries || []).filter((q) => q.toLowerCase() !== cleanedQ.toLowerCase())].slice(0, 12)
    : [...(prev?.recentQueries || [])];
  return {
    version: '2.0',
    totalSearches: (prev?.totalSearches || 0) + (cleanedQ ? 1 : 0),
    totalShares: prev?.totalShares || 0,
    totalPostsFromSearch: prev?.totalPostsFromSearch || 0,
    recentQueries: recent,
    topics: capTopicMap(topics),
    typeBias: {
      post: prev?.typeBias?.post || 0,
      video: prev?.typeBias?.video || 0,
      circle: prev?.typeBias?.circle || 0,
      person: prev?.typeBias?.person || 0,
    },
  };
}

export function recordSparkSearchAction(
  prev: SparkSearchMlState,
  doc: Pick<SparkSearchDocument, 'kind' | 'tags' | 'title'>,
  action: 'open' | 'post' | 'share',
): SparkSearchMlState {
  const boost = action === 'share' ? 3.5 : action === 'post' ? 3.0 : 1.5;
  const topics = { ...(prev?.topics || {}) };
  const docTags = Array.from(new Set([...(doc.tags || []).map(cleanToken), ...tokenizeSearchQuery(doc.title)])).filter(
    (t) => t && !UNSAFE_KEYS.has(t),
  );
  for (const t of docTags.slice(0, 6)) {
    topics[t] = (Number(topics[t]) || 0) + boost;
  }
  const typeBias = {
    post: prev?.typeBias?.post || 0,
    video: prev?.typeBias?.video || 0,
    circle: prev?.typeBias?.circle || 0,
    person: prev?.typeBias?.person || 0,
  };
  if (doc.kind && Object.prototype.hasOwnProperty.call(typeBias, doc.kind)) {
    typeBias[doc.kind] = Math.min(40, Math.round((typeBias[doc.kind] + boost) * 100) / 100);
  }
  return {
    version: '2.0',
    totalSearches: prev?.totalSearches || 0,
    totalShares: (prev?.totalShares || 0) + (action === 'share' ? 1 : 0),
    totalPostsFromSearch: (prev?.totalPostsFromSearch || 0) + (action === 'post' ? 1 : 0),
    recentQueries: [...(prev?.recentQueries || [])],
    topics: capTopicMap(topics),
    typeBias,
  };
}

export function rankSparkSearchResults(
  docs: readonly SparkSearchDocument[],
  query: string,
  ml: SparkSearchMlState,
  filterCategory: SparkSearchCategory = 'all',
  limit = 20,
): SparkSearchResult[] {
  if (!Array.isArray(docs)) return [];
  const tokens = tokenizeSearchQuery(query);
  const topics = ml?.topics || {};
  const typeBias = ml?.typeBias || { post: 0, video: 0, circle: 0, person: 0 };
  const results: SparkSearchResult[] = [];

  for (const doc of docs) {
    if (!doc || typeof doc !== 'object') continue;
    if (filterCategory !== 'all' && doc.kind !== filterCategory) continue;

    const titleLow = String(doc.title || '').toLowerCase();
    const snipLow = String(doc.snippet || '').toLowerCase();
    const authorLow = String(doc.author || '').toLowerCase();
    const tags: string[] = (Array.isArray(doc.tags) ? doc.tags : []).map((t: unknown) => cleanToken(String(t))).filter(Boolean);

    let lexical = 0;
    const matchedTerms: string[] = [];
    if (tokens.length > 0) {
      for (const tok of tokens) {
        let hit = false;
        if (titleLow.includes(tok)) { lexical += 32; hit = true; }
        if (tags.some((t: string) => t === tok || t.includes(tok))) { lexical += 24; hit = true; }
        if (authorLow.includes(tok)) { lexical += 18; hit = true; }
        if (snipLow.includes(tok)) { lexical += 14; hit = true; }
        if (hit) matchedTerms.push(tok);
      }
      if (lexical === 0) continue; // strict relevance when user typed a query
    } else {
      lexical = 20;
    }

    // Personalization boost from learned search/post/share topics + content type bias
    let mlBoost = 0;
    for (const t of tags) {
      const w = Number(topics[t] || 0);
      if (Number.isFinite(w) && w > 0) mlBoost += Math.min(14, w * 1.4);
    }
    for (const tok of tokenizeSearchQuery(`${titleLow} ${snipLow}`).slice(0, 6)) {
      const w = Number(topics[tok] || 0);
      if (Number.isFinite(w) && w > 0) mlBoost += Math.min(6, w * 0.6);
    }
    const kindKey = doc.kind as Exclude<SparkSearchCategory, 'all'>;
    const tb = Number(typeBias[kindKey] || 0);
    if (Number.isFinite(tb) && tb > 0) mlBoost += Math.min(10, tb * 0.5);
    const popBoost = Math.min(12, Math.max(0, Number(doc.popularity || 0)) * 0.12);

    const score = Math.round((lexical + Math.min(32, mlBoost) + popBoost) * 100) / 100;
    const matchPercent = Math.max(40, Math.min(99, Math.round(48 + Math.min(51, score * 0.55))));
    results.push({
      doc,
      score,
      matchPercent,
      personalized: mlBoost >= 3,
      matchedTerms,
    });
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, Math.max(1, Math.min(50, limit)));
}

export function buildPersonalizedSuggestions(
  ml: SparkSearchMlState,
  fallbackTopics: readonly string[] = ['sunset', 'music', 'coffee', 'design', 'hiking', 'garden'],
  limit = 6,
): string[] {
  const learned = Object.entries(ml?.topics || {})
    .filter(([k, v]) => !UNSAFE_KEYS.has(k) && Number(v) > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);
  const out: string[] = [];
  for (const t of [...learned, ...fallbackTopics.map(cleanToken)]) {
    if (!t || out.includes(t)) continue;
    out.push(t);
    if (out.length >= limit) break;
  }
  return out;
}
