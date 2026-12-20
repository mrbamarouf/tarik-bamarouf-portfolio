import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { createServer } from "vite";
import * as T from "three";
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => server.close());
const { streamQueue, resourceScope, programSet } = await server.ssrLoadModule(
  "/src/components/city/sectorStream.ts",
);
const manifest = (name) => JSON.parse(readFileSync("src/components/city/" + name + ".json"));
const { shops, sizes, branches } = manifest("sectorManifest");
const files = manifest("spatial");
test("both directions, all stores, special routes, measured eye, mirror and caster intervals", () => {
  const slugs = new Set([...shops, ...branches].map((b) => b.slug));
  assert.equal(slugs.size, 23);
  assert.deepEqual(slugs, new Set(Object.keys(manifest("directoryMarks").marks)));
  assert.equal(sizes.length, 10);
  assert.equal(shops.filter((s) => s.begin === -31).length, 4);
  for (const shop of shops) {
    assert(shop.begin < shop.at && shop.at <= shop.end);
    for (const branch of ["arena", "port"])
      for (const key of ["eye", "shadow", "mirror"]) {
        const [begin, end] = shop.passes[branch][key];
        if (begin === null && end === null) continue;
        assert(
          begin >= shop.begin && end <= shop.end && begin <= end,
          shop.slug + " " + branch + key,
        );
      }
  }
});
test("sector files are immutable, complete and uniquely addressed", () => {
  const all = new Set();
  for (const pack of [manifest("startupPack"), ...files.packs]) {
    const b = readFileSync("public" + pack.url);
    assert(pack.url.includes(createHash("sha256").update(b).digest("hex").slice(0, 16)));
    assert.equal(
      b.length,
      pack.entries.reduce((sum, [, n]) => sum + n, 0),
    );
    for (const [key] of pack.entries) {
      assert(!all.has(key));
      all.add(key);
    }
  }
  for (const url of [
    ...Object.values(files.coverage),
    ...Object.values(files.alternates),
    ...files.regions.flatMap((r) => [r.url, r.marks]),
  ]) {
    assert(
      url.includes(
        createHash("sha256")
          .update(readFileSync("public" + url))
          .digest("hex")
          .slice(0, 16),
      ),
    );
  }
});
test("a failed speculative sector never blocks a sibling, concurrent keys retain both claims", () => {
  const a = resourceScope(() => {}),
    b = resourceScope(() => {});
  b.manager.itemStart("b");
  b.manager.itemError("b");
  assert.equal(a.ready, true);
  assert.equal(b.error, "b");
  for (let i = 0; i < 2; i++) a.manager.itemStart("texture");
  a.manager.itemEnd("texture");
  assert.equal(a.ready, false);
  a.manager.itemEnd("texture");
  assert.equal(a.ready, true);
  b.manager.itemEnd("b");
  assert.equal(b.ready, true);
});
test("prediction follows a reversal, a directory jump drains only required jobs", () => {
  const q = streamQueue(),
    calls = [];
  for (const i of [-80, 0, 80, 500]) q.add(i, i + 2, () => calls.push(i));
  q.run(0, 100, true, true);
  assert.deepEqual(calls, [0]);
  q.run(0, -100, false, true);
  assert.deepEqual(calls, [0, -80]);
  q.run(0, 100, false, true);
  assert.deepEqual(calls, [0, -80, 80]);
  q.run(500, 0, true, false);
  q.run(0, 0, false, false);
  assert.deepEqual(calls, [0, -80, 80, 500]);
});
test("shader warm-up never reparents objects or traverses hidden children twice", () => {
  const scene = new T.Scene(),
    outer = new T.Mesh(),
    child = new T.Mesh();
  scene.add(outer);
  outer.add(child);
  child.visible = false;
  const before = child.matrixWorld.clone();
  assert.equal(programSet(scene, true).children.length, 1);
  const complete = programSet(scene, false);
  let count = 0;
  complete.traverse((m) => {
    if (m.material) count++;
  });
  assert.equal(count, 2);
  assert.equal(outer.parent, scene);
  assert.equal(child.parent, outer);
  assert(child.matrixWorld.equals(before));
});
