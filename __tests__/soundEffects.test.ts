import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getSparziSfxSpec, SPARZI_SFX_SPECS, type SparziSfxKind } from '../src/utils/soundEffects.ts';

describe('Sparzi Cute UI Sound Effects', () => {
  it('defines distinct gentle sound specs for all 8 core interactions', () => {
    const kinds: SparziSfxKind[] = ['post', 'like', 'comment', 'repost', 'message', 'receive', 'typing', 'refresh'];
    assert.deepEqual(Object.keys(SPARZI_SFX_SPECS).sort(), [...kinds].sort());
    for (const k of kinds) {
      const spec = getSparziSfxSpec(k);
      assert.equal(spec.id, k);
      assert.ok(spec.notesHz.length >= 2);
      assert.ok(spec.durationMs >= 40 && spec.durationMs <= 350);
      spec.notesHz.forEach((hz) => assert.ok(hz >= 400 && hz <= 1600, `Expected gentle pitch, got ${hz}`));
    }
  });
});
