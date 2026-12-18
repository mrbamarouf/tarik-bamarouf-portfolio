import pack from "./startupPack.json";

// One cacheable request supplies the shared city finishes. Publish each
// complete entry as it arrives, allowing decoding and GPU upload to overlap
// the rest of the transfer. The original URLs remain the recovery path.
const entries = new Map(pack.entries.map(([url, length, type, preview]) => [String(url), { length: Number(length), type: String(type), preview: Boolean(preview) }]));
const pending = new Map<string, Promise<Response | undefined>>();
let started = false;

export function warmStartupAssets(stream?: ReadableStream<Uint8Array>) {
  if (started) return;
  started = true;
  const publish = new Map<string, (response?: Response) => void>();
  for (const url of entries.keys()) {
    pending.set(url, new Promise(resolve => publish.set(url, resolve)));
  }
  void (async () => {
    try {
      if (!stream) {
        const res = await fetch(pack.url);
        if (!res.ok || !res.body) throw Error("City asset pack unavailable");
        stream = res.body;
      }
      const reader = stream.getReader();
      let chunk: Uint8Array = new Uint8Array(0), offset = 0;
      try {
        for (const [url, { length, type, preview }] of entries) {
          const bytes = new Uint8Array(length);
          let written = 0;
          while (written < length) {
            if (offset === chunk.length) {
              const next = await reader.read();
              if (next.done) throw Error("Incomplete city asset pack");
              chunk = next.value;
              offset = 0;
            }
            const count = Math.min(chunk.length - offset, length - written);
            bytes.set(chunk.subarray(offset, offset + count), written);
            written += count;
            offset += count;
          }
          publish.get(url)?.(new Response(bytes, { headers: { "content-type": type, "x-city-preview": preview ? "1" : "0" } }));
          publish.delete(url);
        }
      } finally {
        await reader.cancel().catch(() => undefined);
        reader.releaseLock();
      }
    } catch {
      for (const resolve of publish.values()) resolve();
    }
  })();
}

export async function startupFetch(url: string, signal?: AbortSignal) {
  const prepared = pending.get(url);
  pending.delete(url);
  if (prepared) {
    const response = await prepared;
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    if (response) return response;
  }
  return fetch(url, { signal });
}
