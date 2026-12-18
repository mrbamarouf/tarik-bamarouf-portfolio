// Delta lanes are stored consecutively but consumed interleaved by the GPU.
// Stage one sign at a time so scatter writes cannot clobber unread indices.
export function decodeRelief(packed: Uint8Array, bays: { offset: number; count: number }[]) {
  const data = packed.byteOffset === 0 && packed.byteLength === packed.buffer.byteLength
    ? packed.buffer as ArrayBuffer : packed.slice().buffer;
  const bytes = new Uint8Array(data);
  const source = new Uint8Array(Math.max(...bays.map(b => b.count)) * 8);
  for (const { offset, count } of bays) {
    let at = offset;
    for (const [stride, size] of [[6, count * 6], [3, count * 3], [3, count * 3], [24, count * 8]]) {
      source.set(bytes.subarray(at, at + size));
      let cursor = 0;
      for (let i = 0; i < stride; i++) {
        let prev = 0;
        for (let j = i; j < size; j += stride) bytes[at + j] = prev += source[cursor++];
      }
      at += size;
    }
  }
  return data;
}
