import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'three/examples/jsm/libs/fflate.module.js';
import { decodeRelief } from '../src/components/city/decodeRelief.ts';

test('All relief meshes retain valid GPU indices and the original decoded bytes', () => {
  const { metal, bays } = JSON.parse(readFileSync(new URL('../src/components/city/streetMaps.json', import.meta.url)));
  const packed = gunzipSync(new Uint8Array(readFileSync(new URL('../public' + metal, import.meta.url))));
  const original = new Uint8Array(packed.length);
  for (const {offset, count} of Object.values(bays)) {
    let at = offset;
    for (const [stride, size] of [[6, count*6], [3, count*3], [3, count*3], [24, count*8]]) {
      const start = at;
      for (let i = 0; i < stride; i++) {
        let prev = 0;
        for (let j = i; j < size; j += stride) original[start+j] = prev += packed[at++];
      }
    }
  }
  const padded = new Uint8Array(packed.length + 2);
  padded.set(packed, 1);
  for (const payload of [padded.subarray(1, -1), packed]) {
    const data = decodeRelief(payload, Object.values(bays));
    for (const [slug, {offset, count}] of Object.entries(bays)) {
      const indices = new Uint16Array(data, offset + count * 12, count * 4);
      assert(indices.every(i => i < count), slug);
    }
    assert.deepEqual(new Uint8Array(data), original);
  }
});
