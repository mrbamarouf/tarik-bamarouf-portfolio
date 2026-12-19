import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  houseCamera,
  houseRooms,
  entries,
  doorX,
  landing,
  HOUSE_END,
  ROOM_STOPS,
} from "../src/components/city/houseRoute.ts";

const views = [
  [344, 882],
  [390, 844],
  [768, 1024],
  [1440, 900],
  [1920, 1080],
];
for (const pack of ["house", "hall"]) test(pack + " pack streams in manifest order and upgrades to full textures", () => {
  const manifest = JSON.parse(
    readFileSync(new URL("../src/components/city/" + pack + "Pack.json", import.meta.url)),
  );
  const asset = (path) => readFileSync(new URL("../public" + path, import.meta.url));
  const bytes = asset(manifest.url);
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 16);
  assert.equal(manifest.url, "/walk/baked/" + pack + "-" + hash + ".bin");
  let off = 0;
  for (const [path, length, type, preview] of manifest.entries) {
    assert.equal(type, "image/webp");
    assert.equal(bytes.toString("ascii", off + 8, off + 12), "WEBP");
    assert.equal(bytes.readUInt32LE(off + 4) + 8, length);
    if (preview) assert.equal(asset(path).toString("ascii", 8, 12), "WEBP");
    off += length;
  }
  assert.equal(off, bytes.length);
});
for (const [w, h] of views) {
  const camera = (s, e) => houseCamera(s, w, h, "house", e);
  test(w + "px — reversible approach, clear threshold, natural stair ascent", () => {
    let prior = camera(0);
    for (let i = 1; i <= HOUSE_END * 20; i++) {
      const s = i / 20,
        p = camera(s);
      assert(Math.hypot(p.x - prior.x, p.eye - prior.eye, p.z - prior.z) < 0.09);
      assert(Math.abs(p.yaw - prior.yaw) < 0.02);
      assert(Math.abs(p.focal - prior.focal) < h * 0.008);
      if (p.z < -14.93 && p.z > -15.73) assert(p.x < -2.97, "central flower bed");
      if (p.z < -17.32 && p.z > -18.5) assert(p.x > -3.29, "left planting bed");
      if (p.z < -18.56 && p.z > -21) assert(Math.abs(p.x - doorX) < 1.1, "stair return");
      if (Math.abs(p.z + 21.49) < 0.15) {
        assert(Math.abs(p.x - doorX) < 0.55);
        assert(p.eye - landing < 1.92);
      }
      prior = p;
    }
  });
  test(w + "px — each labelled room has an unobstructed round trip", () => {
    for (const room of houseRooms) {
      const { x, z, yaw, width } = entries[room];
      const dx = Math.sin(yaw),
        dz = -Math.cos(yaw);
      for (const s of [44, 48, 50.75, ROOM_STOPS[room] - 2, ROOM_STOPS[room]]) {
        const path = (t) => camera(s, { room, progress: t });
        assert.deepEqual(path(0), camera(s));
        let prev = path(0);
        for (let i = 1; i <= 200; i++) {
          const p = path(i / 200);
          const along = dx * (p.x - x) + dz * (p.z - z);
          if (along > -0.12) assert(Math.abs(dz * (p.x - x) - dx * (p.z - z)) < width * 0.45);
          assert(Math.hypot(p.x - prev.x, p.z - prev.z, p.eye - prev.eye) < 0.17);
          assert(Math.abs(p.yaw - prev.yaw) < 0.04);
          assert(p.focal > 0);
          prev = p;
        }
        assert(Math.abs(dx * (prev.x - x) + dz * (prev.z - z) - 1.09) < 1e-6);
        assert.deepEqual(path(0), camera(s));
      }
    }
  });
}

import { plazaStops, nextStop, ATRIUM, nearestRoom } from "../src/components/city/houseRoute.ts";

test("The crosswalk has three level, reversible stops and no automatic spur", () => {
  assert.deepEqual(plazaStops, ["classic-sign", "house-sign", "city-sign"]);
  for (const [w, h] of views) {
    let prior;
    for (let i = 0; i <= 300; i++) {
      const p = houseCamera(0, w, h, "house", undefined, i / 100);
      assert.equal(p.eye, 1.79);
      if (prior) {
        assert(Math.abs(p.yaw - prior.yaw) < 0.012);
        assert(Math.hypot(p.x - prior.x, p.z - prior.z) < 0.21);
      }
      if (i % 100 === 0) {
        for (const to of ["classic", "city"]) {
          assert.deepEqual(houseCamera(0, w, h, to, undefined, i / 100), p);
        }
      }
      prior = p;
    }
  }
});
test("Atrium order, optional entries, exact returns and direct approaches", () => {
  let n = ATRIUM;
  for (const r of houseRooms) {
    const previous = n;
    n = nextStop(n, 1);
    assert.equal(nearestRoom(n), r);
    assert.equal(nextStop(n, -1), previous);
    const at = (s, via) => houseCamera(s, 390, 844, "house", undefined, 2, via);
    assert.deepEqual(at(ATRIUM, [ATRIUM, n]), at(ATRIUM));
    assert.deepEqual(at(n, [ATRIUM, n]), at(n));
    assert.equal(houseCamera(n, 390, 844, "house", { room: r, progress: 1 }, 2).focal, at(n).focal);
  }
  assert.equal(nextStop(n, 1), undefined);
  assert.equal(nextStop(ATRIUM, -1), 0);
});
