import { storefrontSurvey } from "./storefront-survey.mjs";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": resolve("src") } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
after(() => server.close());
const { tenants, plots, districts, START, END, point, camera, project } =
  await server.ssrLoadModule("/src/components/city/route.ts");
const { entrances, imagesOf, localized } = await server.ssrLoadModule("/src/components/city/collection.ts");
const { isStorefront } = await server.ssrLoadModule("/src/components/city/Blocks.ts");
const { stadiumProjection } = await server.ssrLoadModule("/src/components/city/lens3.ts");
const inventory = JSON.parse(readFileSync("PORTFOLIO_2027_INVENTORY.json", "utf8"));

test("all canonical projects have one independent master-plan address", () => {
  const expected = {
    "al-balad": ["opal-stones","couture-experience","lily-home-spa","noor-bamarouf","pikmon-store"],
    waterfront: ["circle-section","tarta-de-amor","sip"],
    towers: ["first-advance","mohammed-bawazir-trading","bama-smart-solution","mahn-platform","khalid-bamarouf","double-act","bamarouf-studio"],
    industrial: ["jorof","pakman","norx-paints"],
    aviation: ["giraffe-travel-tourism"],
    legal: ["sultan-maarouf-law-office","osama-bin-mahfouz-law-firm"],
    port: ["kayan-tuwaiq"],
    events: ["ex-events-exhibitions"],
  };
  assert.equal(tenants.length,23);
  assert.deepEqual(tenants.map(t=>t.slug).sort(),entrances.map(t=>t.slug).sort());
  for (const [zone,slugs] of Object.entries(expected))
    assert.deepEqual(tenants.filter(t=>t.zone===zone).map(t=>t.slug).sort(),slugs.sort());
  assert.equal(plots.filter(p=>p.at===62&&p.slug==="noor-bamarouf").length,1);
  assert.equal(new Set(tenants.map(t=>t.at)).size,23);
  assert.ok(!tenants.some(t=>t.slug.includes("salmina")));
  assert.deepEqual(districts.slice(-3).map(d=>d.key),["industrial","aviation","legal"]);
});

test("all original project image bytes and bilingual gallery sequences agree with inventory", () => {
  assert.equal(inventory.count,23);
  for (const entry of entrances) {
    const record=inventory.projects.find(p=>p.slug===entry.slug);
    const t=tenants.find(t=>t.slug===entry.slug);
    assert.deepEqual(record.walk,{zone:t.zone,at:t.at,side:t.side,motif:t.motif});
    for(const img of record.images) {
      assert.equal(createHash("sha256").update(readFileSync(img.path)).digest("hex"),img.sha256);
    }
    for(const lang of ["ar","en"]) {
      const images=imagesOf(localized(entry,lang)).map(i=>decodeURI(i.image).replace(/^\//,""));
      assert.deepEqual(images,record.images.map(i=>i.path.replace(/^public\//,"")));
    }
  }
  assert.equal(inventory.sourceImages,185);
});

test("walking path is continuous and project fronts are framed at each device aspect", async () => {
  const frame=await storefrontSurvey(server);
  for(const [w,h] of [[344,882],[390,844],[768,1024],[884,720],[1440,900],[1920,1080]]) {
    let previous=camera(START,w,h);
    for(let s=START+.1;s<=END;s+=.1){
      const p=camera(s,w,h);
      assert.ok(Math.hypot(p.x-previous.x,p.z-previous.z,p.eye-previous.eye)<.11);
      assert.ok(Math.abs(p.yaw-previous.yaw)<.035);
      previous=p;
    }
    for(const t of tenants.filter(isStorefront)){
      const p=frame(t,w,h),q=project(p,t.at,t.side);
      assert.ok(q.depth>0,t.slug);
      assert.ok(Math.abs(q.x*p.focal/q.depth)<w*.49,t.slug);
    }
  }
  assert.ok(Math.hypot(point(695).x-point(695.01).x,point(695).z-point(695.01).z)<.011);
  assert.equal(stadiumProjection(camera(0,1440,900),1440,900),undefined);
});
