// Run with node --experimental-strip-types --test scripts/check-road3.mjs on Node 22.6+.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
const modulePath = ["candidate/", "../", "./"]
  .map((prefix) => new URL(prefix + "src/components/city/road3.ts", import.meta.url))
  .find((url) => existsSync(url));
assert.ok(modulePath, "road3.ts not found inside the project or patch package");
const { START, END, streetLength, districts, plots, zoneAt, point } = await import(modulePath.href);
const tenants = plots.filter((p) => p.slug);
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function frame(s) {
  const a = point(s - 0.01),
    b = point(s + 0.01);
  const d = distance(a, b);
  return { x: (b.x - a.x) / d, z: (b.z - a.z) / d };
}
function front(plot, setback) {
  const p = point(plot.at),
    f = frame(plot.at);
  return { x: p.x - f.z * setback * plot.side, z: p.z + f.x * setback * plot.side };
}

test("district cuts, approach room, originals and reserved lots", () => {
  assert.deepEqual([START, ...districts.map((d) => d.at), END], [0, 0, 128, 253, 343]);
  assert.deepEqual(
    districts.map((d) => d.key),
    ["al-balad", "waterfront", "towers"],
  );
  assert.deepEqual(
    districts.map((d) => tenants.filter((t) => zoneAt(t.at) === d.key).length),
    [7, 6, 9],
  );
  assert.equal(plots.length, 25);
  assert.equal(new Set(tenants.map((t) => t.slug)).size, 22);
  assert.deepEqual(
    tenants.map((t) => t.slug),
    [
      "circle-section",
      "tarta-de-amor",
      "opal-stones",
      "couture-experience",
      "noor-bamarouf",
      "pakman",
      "norx-paints",
      "sip",
      "jorof",
      "lily-home-spa",
      "giraffe-travel-tourism",
      "pikmon-store",
      "ex-events-exhibitions",
      "first-advance",
      "osama-bin-mahfouz-law-firm",
      "sultan-maarouf-law-office",
      "mahn-platform",
      "bama-smart-solution",
      "khalid-bamarouf",
      "bamarouf-studio",
      "double-act",
      "mohammed-bawazir-trading",
    ],
  );
  districts.forEach((d, i) => {
    assert.equal(zoneAt(d.at), d.key);
    if (i) assert.equal(zoneAt(d.at - 1e-3), districts[i - 1].key);
    const local = plots.filter((p) => zoneAt(p.at) === d.key);
    assert.equal(local.filter((p) => !p.slug).length, 1);
    assert.ok(local.every((p) => p.at >= d.at && p.at < (districts[i + 1]?.at ?? streetLength)));
  });
  const left = plots.filter((p) => p.side < 0);
  assert.equal(left[left.findIndex((p) => p.slug === "opal-stones") + 1].slug, null);
  assert.ok(
    plots
      .filter((p) => zoneAt(p.at) === "waterfront")
      .every((p) => (p.slug && p.slug !== "ex-events-exhibitions" ? p.side === 1 : p.side === -1)),
  );
  assert.ok(plots.every((p) => p.level === 0));
  assert.ok(tenants.every((p) => p.at >= START + 9 && p.at - 9 < END - 1.5));
  const ex = tenants.find((p) => p.slug === "ex-events-exhibitions");
  assert.equal(zoneAt(ex.at), "waterfront");
  assert.equal(zoneAt(ex.at + 1), "towers");
  assert.ok(tenants.at(-1).at - END > 0 && tenants.at(-1).at - END <= 4);
});

test("arc length, velocity continuity, smooth turns and extension beyond each end", (t) => {
  let sum = 0,
    maxSpeedError = 0,
    maxBend = 0;
  const step = 0.05;
  for (let i = START / step; i < (END + 30) / step; i++) {
    const s = i * step,
      a = point(s),
      b = point(s + step);
    assert.ok(a.z > b.z);
    const delta = distance(a, b);
    if (i >= 0 && i < END / step) sum += delta;
    maxSpeedError = Math.max(maxSpeedError, Math.abs(delta / step - 1));
    maxBend = Math.max(maxBend, distance(frame(s), frame(s + step)) / step);
  }
  t.diagnostic(
    JSON.stringify({ measuredMetres: sum, maxSpeedError, maxBendRadiansPerMetre: maxBend }),
  );
  assert.ok(Math.abs(sum - END) < 0.001);
  assert.ok(maxSpeedError < 1e-5 && maxBend < 0.025);
  assert.ok(frame(0).z < -0.999 && frame(130).x < -0.4 && frame(252).x > 0.5);
  for (let i = 0; i <= END; i++) {
    const a = point(i - 1e-4),
      b = point(i),
      c = point(i + 1e-4);
    assert.ok(Math.hypot(a.x + c.x - 2 * b.x, a.z + c.z - 2 * b.z) < 1e-8);
  }
});

test("staggered frontage and measured bank spacing for 5–10 metre setbacks", (t) => {
  let nearest = Infinity;
  for (const side of [-1, 1]) {
    const lots = plots.filter((p) => p.side === side && !p.level);
    for (let i = 1; i < lots.length; i++) {
      const a = lots[i - 1],
        b = lots[i];
      assert.ok(b.at - a.at >= 20);
      for (const offset of [5, 6, 7, 8, 9, 10]) {
        const d = distance(front(a, offset), front(b, offset));
        nearest = Math.min(nearest, d);
        assert.ok(d >= 15, a.face + " → " + b.face + " = " + d);
      }
    }
  }
  for (let i = 1; i < tenants.length; i++) assert.ok(tenants[i].at - tenants[i - 1].at >= 10);
  t.diagnostic("Minimum measured same-bank ground-centre distance = " + nearest.toFixed(3) + " m");
});
