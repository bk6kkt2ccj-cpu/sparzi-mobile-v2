import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  extractUnitConversion,
  generateSierraReply,
  safeEvalMath,
  SIERRA_AI_VERSION,
} from '../src/utils/sierraAiEngine.ts';

describe('Sierra AI 3.0 — On-Device Reasoning Engine', () => {
  it('exposes version 3.0 and evaluates safe arithmetic without eval', () => {
    assert.equal(SIERRA_AI_VERSION, '3.0');
    assert.equal(safeEvalMath('24 * 17'), 408);
    assert.equal(safeEvalMath('(150 + 45) / 3'), 65);
    assert.equal(safeEvalMath('10 / 0'), null);
    assert.equal(safeEvalMath('alert(1)'), null);
  });

  it('converts temperature, distance, and weight units accurately', () => {
    assert.match(extractUnitConversion('convert 72 F to C') || '', /22\.2°C/);
    assert.match(extractUnitConversion('5 miles to km') || '', /8\.05 km/);
    assert.match(extractUnitConversion('10 kg to lbs') || '', /22\.05 lbs/);
  });

  it('supports multi-turn draft creation and follow-up refinements (funny, emojis, reel script)', () => {
    const r1 = generateSierraReply('Write a post about golden hour', {}, ['sunset', 'music']);
    assert.equal(r1.intent, 'draft_post');
    assert.ok(r1.memoryPatch.lastDraft);
    assert.equal(r1.action?.type, 'use_draft');

    const r2 = generateSierraReply('make it funnier', r1.memoryPatch, ['sunset', 'music']);
    assert.equal(r2.intent, 'refine_draft');
    assert.match(r2.text, /peaked today/i);

    const r3 = generateSierraReply('turn into 30s reel', r2.memoryPatch, ['sunset', 'music']);
    assert.equal(r3.intent, 'refine_draft');
    assert.match(r3.text, /0:00–0:03 Hook/);
  });

  it('handles A vs B comparisons, polls, rewrites, math prompts, and safety shield', () => {
    const cmp = generateSierraReply('Should I post a photo or a reel?');
    assert.equal(cmp.intent, 'compare');
    assert.match(cmp.text, /vs\./i);

    const poll = generateSierraReply('Create a poll about coffee');
    assert.equal(poll.intent, 'poll');
    assert.equal(poll.action?.type, 'use_poll');

    const math = generateSierraReply('What is (12 + 8) * 5?');
    assert.equal(math.intent, 'math');
    assert.match(math.text, /100/);

    const rw = generateSierraReply('rewrite: this app looks really cool today');
    assert.equal(rw.intent, 'rewrite');
    assert.match(rw.text, /This app looks really cool today\./);

    const pii = generateSierraReply('call me at 555-123-4567');
    assert.equal(pii.intent, 'safety_pii');
  });
});
