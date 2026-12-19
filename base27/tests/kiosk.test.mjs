import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  directoryStop,
  frameDirectory,
  kioskPose,
  panel,
  placeScreen,
  resumeStreet,
} from "../src/components/city/kioskPose.ts";
import {
  mapBranch,
  restoreTrip,
  survey,
  trip,
  START,
  fitRoad,
  fromRoad,
  toRoad,
} from "../src/components/city/Blocks.ts";
import { houseCamera } from "../src/components/city/houseRoute.ts";

test("Reading the map neither diverts the pier route nor changes the survey", () => {
  for (const branch of ["port", "arena"]) {
    restoreTrip(248, branch);
    const trace = mapBranch(branch);
    // Before the fork, survey itself deliberately clears any port selection.
    for (let s = branch === "port" ? 248 : 227; s < 384; s++) {
      const base = { x: 20, z: -s };
      const expected = survey({ ...base, eye: 1.79, yaw: 0, pitch: 0, s }, 1440, 900);
      assert.deepEqual(trace(s, base), { x: expected.x, z: expected.z });
      assert.equal(trip, branch);
    }
  }
  restoreTrip(START);
});

test("The atlas contains the original marks and available artwork", () => {
  const atlas = JSON.parse(
    readFileSync(new URL("../src/components/city/directoryMarks.json", import.meta.url)),
  );
  assert.equal(Object.keys(atlas.marks).length, 23);
  assert.equal(
    readFileSync(new URL("../public" + atlas.url, import.meta.url)).toString("ascii", 8, 12),
    "WEBP",
  );
  for (const {
    rect: [u, v, w, h],
    ratio,
  } of Object.values(atlas.marks)) {
    assert(u >= 0 && v >= 0 && w > 0 && h > 0 && u + w <= 1 && v + h <= 1 && ratio > 0);
  }
});

for (const [w, h] of [
  [1440, 900],
  [1920, 1080],
  [390, 844],
  [320, 568],
  [344, 882],
  [768, 1024],
  [844, 390],
]) {
  test(
    w + "px directory stays on the left, in frame, with reachable port and stadium landings",
    () => {
      const eye = {
        s: START,
        x: 0,
        z: -START,
        eye: 1.79,
        pitch: 0.095,
        yaw: 0,
        focal: (h * 0.5) / Math.tan((Math.PI * (w < h ? 74 : h < 505 ? 60 : 56)) / 360),
      };
      const stop = { ...eye, s: directoryStop, z: -directoryStop };
      frameDirectory(stop, w, h, START);
      const sign = kioskPose(w, h);
      assert.equal(stop.eye, eye.eye);
      assert.equal(stop.focal, eye.focal);
      assert.equal(stop.yaw, -sign.yaw);
      const along = (stop.x - sign.x) * Math.sin(sign.yaw) + (stop.z - sign.z) * Math.cos(sign.yaw);
      const across =
        (stop.x - sign.x) * Math.cos(sign.yaw) - (stop.z - sign.z) * Math.sin(sign.yaw);
      assert(along > panel.front + 1 && Math.abs(across) < 1e-8);
      // Both ends join the original route. Neither direction changes the lens.
      let previous = eye;
      for (let s = START; s <= resumeStreet; s += 1 / 64) {
        const pose = { ...eye, s, z: -s };
        const original = { ...pose };
        frameDirectory(pose, w, h, START);
        if (s === START || s === resumeStreet) assert.deepEqual(pose, original);
        assert.equal(pose.eye, eye.eye);
        assert.equal(pose.focal, eye.focal);
        assert(pose.z <= previous.z && previous.z - pose.z < 0.05);
        assert(Math.abs(pose.yaw - previous.yaw) < 0.01);
        assert(Math.hypot(pose.x - sign.x, pose.z - sign.z) > 0.85);
        previous = pose;
      }
      const el = { hidden: true, style: {} };
      placeScreen(el, eye, w, h);
      assert(!el.hidden);
      const m = el.style.transform.slice(9, -1).split(",").map(Number);
      for (const i of [0, panel.pixels])
        for (const j of [0, (panel.pixels * panel.height) / panel.width]) {
          const p = (k) => (m[k] * i + m[k + 4] * j + m[k + 12]) / (m[3] * i + m[7] * j + m[15]);
          assert(p(0) > 0 && p(0) < w / 2 && p(1) > 0 && p(1) < h);
        }
      assert(kioskPose(w, h).x < -0.8);
      placeScreen(el, { ...eye, s: 0, z: 0 }, w, h);
      assert(el.hidden);
      fitRoad(w, h);
      for (const [at, branch] of [
        [282, "port"],
        [347.4, "arena"],
        [386, "arena"],
      ]) {
        restoreTrip(at, branch);
        assert(Math.abs(toRoad(Math.round(fromRoad(at) * 64) / 64) - at) < 0.12);
      }
    },
  );
}
test("Desktop crosswalk keeps its focal length and eye height at all stops", () => {
  const eye = houseCamera(0, 1440, 900, "house", undefined, 0, undefined, true);
  assert(eye.focal < houseCamera(0, 1440, 900).focal);
  for (let i = 0; i <= 300; i++) {
    const p = houseCamera(0, 1440, 900, "house", undefined, i / 100, undefined, true);
    assert.equal(p.focal, eye.focal);
    assert.equal(p.eye, eye.eye);
  }
});
