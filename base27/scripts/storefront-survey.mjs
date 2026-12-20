// Exercise the production camera including the measured storefront step.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as T from "three";
export async function storefrontSurvey(server) {
  const originalFetch = globalThis.fetch, canvas = globalThis.OffscreenCanvas;
  const load = (name) => server.ssrLoadModule("/src/components/city/" + name + ".ts");
try {
  const { plots, zoneAt } = await load("road3");
  const { isStorefront } = await load("Blocks");
  const { camera, frontage } = await load("lens3");
  const { buildShop } = await load("facades3");
  const { palette } = await load("architecture");
  const { detailing } = await load("finishes4");
  const { measureStorefront, frameStorefronts } = await load("framing");
  const { makeSign } = await load("signage5");
  const plans = JSON.parse(readFileSync("src/components/city/streetMaps.json"));
  const store = plots.filter((p) => p.slug && isStorefront(p));
  globalThis.fetch = async () => new Response(null, { status: 404 });
  globalThis.OffscreenCanvas = class {
    getContext() {
      return { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} };
    }
  };
  const night = { value: 0 },
    mgr = new T.LoadingManager(),
    m = detailing(palette(undefined, true, mgr), night, () => {}, mgr);
  const texture = new T.Texture(),
    details = { load: () => texture };
  const shops = store.map((p) => {
    const shop = buildShop(p, m, texture, night, texture, details),
      front = frontage(p.at, p.side);
    const g = shop.group;
    g.position.set(front.x, 0, front.z);
    g.rotation.y = front.rotation;
    makeSign(shop, p, night, { base: texture, bind() {} }, plans.bays[p.slug]);
    g.updateMatrixWorld(true);
    return measureStorefront(g, p.at, p.slug, zoneAt(p.at) === "towers");
  });
  return (tenant,w,h) => {
    const shot = frameStorefronts(camera(tenant.at - 9,w,h), shops,w,h);
    assert.equal(shot.framing?.slug, tenant.slug);
    const b = shot.framing.bounds;
    assert(b && b.left < w * .5 && b.right > w * .5 && b.top < h && b.bottom > 0,tenant.slug);
    return shot.pose;
  };
  } finally {
    globalThis.fetch = originalFetch;
    if (canvas === undefined) delete globalThis.OffscreenCanvas;
    else globalThis.OffscreenCanvas = canvas;
  }
}
