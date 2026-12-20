import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";

import { createServer } from "vite";

// Resolve the application's actual TS modules and image imports without an HTTP listener.
const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": resolve("src") } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const { START, END, streetLength, districts, plots, zoneAt, point } =
  await server.ssrLoadModule("/src/components/city/road3.ts");
const { stops } = await server.ssrLoadModule("/src/components/city/Blocks.ts");
await server.close();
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
  assert.deepEqual([START, ...districts.map(d => d.at), END], [-31,0,128,239,295,385,505,595,647,695]);
  assert.deepEqual(districts.map(d => d.key), ["al-balad","waterfront","port","events","towers","industrial","aviation","legal"]);
  assert.deepEqual(districts.map(d => tenants.filter(t=>zoneAt(t.at)===d.key).length), [5,3,0,0,7,3,1,2]);
  assert.deepEqual(stops.map(t=>[t.slug,t.zone]), [["kayan-tuwaiq","port"],["ex-events-exhibitions","events"]]);
  assert.deepEqual(tenants.map(t=>t.slug), [
    "opal-stones","couture-experience","lily-home-spa","noor-bamarouf","pikmon-store",
    "circle-section","tarta-de-amor","sip","first-advance","mohammed-bawazir-trading",
    "bama-smart-solution","mahn-platform","khalid-bamarouf","double-act","bamarouf-studio",
    "jorof","pakman","norx-paints","giraffe-travel-tourism","sultan-maarouf-law-office","osama-bin-mahfouz-law-firm"
  ]);
  assert.deepEqual(plots.filter(t=>!t.slug).map(t=>t.at),[190,436]);
  assert.equal(new Set([...tenants,...stops].map(t=>t.slug)).size,23);
  districts.forEach((d,i) => {
    assert.equal(zoneAt(d.at),d.key);
    if(i)assert.equal(zoneAt(d.at-1e-3),districts[i-1].key);
    for (const t of tenants.filter(t=>zoneAt(t.at)===d.key)) {
      assert.equal(zoneAt(t.at-9),d.key);
      assert(t.at < (districts[i+1]?.at ?? streetLength));
      assert.equal(t.level,0);
      if(d.key==="waterfront")assert.equal(t.side,1);
    }
  });
  assert.equal(END-tenants.at(-1).at,10);
});

test("arc length, velocity continuity, smooth turns and extension beyond each end", (t) => {
  let sum = 0,
    maxSpeedError = 0,
    maxBend = 0, peakAt = 0;
  const step = 0.05;
  for (let i = START / step; i < (END + 30) / step; i++) {
    const s = i * step,
      a = point(s),
      b = point(s + step);
    assert.ok(a.z > b.z);
    const delta = distance(a, b);
    if (i >= 0 && i < END / step) sum += delta;
    maxSpeedError = Math.max(maxSpeedError, Math.abs(delta / step - 1));
    const bend = distance(frame(s), frame(s + step)) / step;
    if (bend > maxBend) { maxBend = bend; peakAt = s; }
    if (s < 492 || s >= 510) assert(bend < .025, "Unexpected curvature at " + s);
  }
  t.diagnostic(
    JSON.stringify({ measuredMetres: sum, maxSpeedError, maxBendRadiansPerMetre: maxBend }),
  );
  assert.ok(Math.abs(sum - END) < 0.001);
  assert.ok(maxSpeedError < 1e-5);
  // The 29°→11° turn from 492 to 510 m uses smoothstep (peak derivative 1.5).
  // Check its location and magnitude, allowing for 1 m Hermite interpolation.
  assert.ok(Math.abs(peakAt - 501) < 1);
  assert.ok(Math.abs(maxBend - 1.5 * Math.PI / 180) < .00006);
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
