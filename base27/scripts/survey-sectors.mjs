import { createHash } from "node:crypto";
import {compileKits} from "./bake-districts.mjs";
// Survey the same path and solid meshes as the live worker. No GL context,
// texture transfers or image decoding are needed to measure the bounds.
import { createServer } from "vite";
import { writeFileSync, readFileSync } from "node:fs";
import * as T from "three";
// Source photos are compiled offline with Pillow. Verify their immutable
// output before bundling, including in environments without native codecs.
const brands=JSON.parse(readFileSync("src/components/city/brandAssets.json","utf8"));
const sources=JSON.parse(readFileSync("scripts/storefront-sources.json","utf8"));
const inventory=JSON.parse(readFileSync("PORTFOLIO_2027_INVENTORY.json","utf8"));
if(Object.keys(brands).length!==inventory.projects.length)throw Error("Incomplete brand manifest");
for(const {slug,walk,sign} of inventory.projects){
  const asset=brands[slug],source=sources[slug];
  if(!asset||asset.slug!==slug||asset.sign!=="/"+sign||asset.at!==walk.at||asset.side!==walk.side||
    asset.day!==source.day||asset.night!==source.night||
    (source.projection&&asset.height!==source.projection[2]-source.projection[1]))
    throw Error("Run scripts/bake-exposures.py for "+slug);
  for(const path of [asset.front,asset.frontMip,asset.dayMip,asset.nightMip]){
    if(!path.startsWith("/walk/baked/"))continue;
    const sum=createHash("sha256").update(readFileSync("public"+path)).digest("hex").slice(0,16);
    if(!path.endsWith("-"+sum+".webp")||!path.startsWith("/walk/baked/"+slug+"-"))
      throw Error("Invalid display texture: "+path);
  }
}
const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": process.cwd() + "/src" } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const load = (name) => server.ssrLoadModule("/src/components/city/" + name + ".ts");
try {
  const { plots, START, END, zoneAt,point } = await load("road3");
  await compileKits(load);
  // Bake the exact Frenet samples used by road vertices and shoreline trim.
  const samples=Array.from({length:Math.floor(END+90)+1},(_,i)=>{
    const s=i-35,p=point(s),a=point(s-.1),b=point(s+.1);
    const yaw=Math.atan2(a.x-b.x,a.z-b.z);
    return [p.x,p.z,yaw,Math.cos(yaw),Math.sin(yaw)];
  });
  writeFileSync("src/components/city/roadSamples.json",JSON.stringify(samples)+"\n");
  const { fitRoad, restoreTrip, survey, isStorefront, stops } = await load("Blocks");
  const { frameDirectory } = await load("kioskPose");
  const { camera, frontage } = await load("lens3");
  const { buildShop } = await load("facades3");
  const { palette } = await load("architecture");
  const { detailing } = await load("finishes4");
  const { measureStorefront, frameStorefronts } = await load("framing");
  const { measureLandmarks, frameLandmarks } = await load("landmarkFraming");
  const { addPublicRealm } = await load("masterPublicRealm");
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
  const east = new T.Scene();
  addPublicRealm(east, m, details);
  east.updateMatrixWorld();
  const landmarks = measureLandmarks(east);
  const frames = [];
  const shops = store.map((p) => {
    const shop = buildShop(p, m, texture, night, texture, details),
      front = frontage(p.at, p.side);
    const g = shop.group;
    g.position.set(front.x, 0, front.z);
    g.rotation.y = front.rotation;
    makeSign(shop, p, night, { base: texture, bind() {} }, plans.bays[p.slug]);
    g.updateMatrixWorld(true);
    frames.push(measureStorefront(g, p.at, p.slug, zoneAt(p.at) === "towers"));
    const materials = new Set();
    g.traverse((o) => {
      for (const [id, mat] of Object.entries(m)) if (o.material === mat) materials.add(id);
    });
    return {
      slug: p.slug,
      at: p.at,
      box: new T.Box3().setFromObject(g).expandByScalar(0.6),
      materials: [...materials].sort(),
    };
  });
  const sizes = [
    [320, 900],
    [390, 844],
    [430, 932],
    [768, 1024],
    [884, 720],
    [1024, 768],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
    [844, 390],
  ];
  const lens = new T.PerspectiveCamera(56, 1, 0.075, 520),
    clip = new T.Matrix4(),
    eye = new T.Frustum(),
    mirror = new T.Frustum();
  const routes = {};
  for (const branch of ["arena", "port"]) {
    const hits = shops.map(() => ({
      eye: [Infinity, -Infinity],
      mirror: [Infinity, -Infinity],
      shadow: [Infinity, -Infinity],
    }));
    for (const [w, h] of sizes)
      for (const reverse of [true, false]) {
        fitRoad(w, h);
        for (let j = 0; j <= END - START; j++) {
          const s = reverse ? END - j : START + j;
          restoreTrip(s, branch);
          const base = camera(s, w, h);
          survey(base, w, h);
          frameDirectory(base, w, h, START);
          const p = frameLandmarks(
            frameStorefronts(base, frames, w, h).pose,
            landmarks,
            w,
            h,
            base,
          ).pose;
          lens.aspect = w / h;
          lens.fov = (2 * Math.atan(h / (2 * p.focal)) * 180) / Math.PI;
          lens.updateProjectionMatrix();
          for (const [pass, d] of [
            [eye, 1],
            [mirror, -1],
          ]) {
            lens.position.set(p.x, d * p.eye, p.z);
            lens.rotation.set(d * p.pitch, -p.yaw, 0, "YXZ");
            lens.updateMatrixWorld();
            pass.setFromProjectionMatrix(
              clip.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse),
            );
          }
          for (const [i, { at, box }] of shops.entries()) {
            if (at - s <= (at >= 505 ? -21 : -12) || at - s >= (at >= 240 ? 185 : 104)) continue;
            const record = (range) => {
              range[0] = Math.min(s, range[0]);
              range[1] = Math.max(s, range[1]);
            };
            if (eye.intersectsBox(box)) record(hits[i].eye);
            if (mirror.intersectsBox(box)) record(hits[i].mirror);
            // Sun directions vary with time. Conservatively include all local casters.
            if (Math.abs(at - s) < 70) record(hits[i].shadow);
          }
        }
      }
    routes[branch] = hits;
  }
  const result = {
    sizes,
    branches: stops.map(({ slug, zone, focus }) => ({ slug, zone, focus })),
    shops: shops.map(({ box, slug, at, materials }, i) => {
      const passes = { port: routes.port[i], arena: routes.arena[i] },
        ranges = Object.values(passes).flatMap((o) => Object.values(o));
      return {
        slug,
        at,
        materials,
        passes,
        begin: Math.max(START, Math.min(...ranges.map((r) => r[0])) - 3),
        end: Math.min(END, Math.max(...ranges.map((r) => r[1])) + 3),
      };
    }),
  };
  writeFileSync("src/components/city/sectorManifest.json", JSON.stringify(result, null, 2) + "\n");
  console.log(result.shops.map((s) => s.slug + "@" + s.begin).join(" "));
} finally {
  await server.close();
}
