import { storefrontSurvey } from "./storefront-survey.mjs";
// node --test scripts/check-city.mjs
import { gunzipSync } from "node:zlib";
import { after, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";

// Resolve the application's actual TS modules and image imports without an HTTP listener.
const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": resolve("src") } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
const { portfolioProjects } = await server.ssrLoadModule("/src/lib/portfolio-projects.ts");
const { entrances, imagesOf, galleryOf, localized, buildCollection } = await server.ssrLoadModule(
  "/src/components/city/collection.ts",
);
const { itinerary, through, stops } = await server.ssrLoadModule(
  "/src/components/city/legacy-route.ts",
);

const { wheelGesture } = await server.ssrLoadModule("/src/components/city/navigation.ts");
const { tenants, plots, camera, project, START, END, zoneAt, facade, interior } =
  await server.ssrLoadModule("/src/components/city/route.ts");
const { motifs } = await server.ssrLoadModule("/src/components/city/motifs.ts");
after(() => server.close());
const { kayanStudy } = await server.ssrLoadModule("/src/components/city/kayanData.ts");
const { isStorefront, operators, venues } = await server.ssrLoadModule("/src/components/city/Blocks.ts");
const { districts } = await server.ssrLoadModule("/src/components/city/road3.ts");
const { roomSetting } = await server.ssrLoadModule("/src/components/city/roomSetting.ts");
const port = kayanStudy("en").slug;
// The three legacy photo plates and atlas predate the independent pier.
const onPlates = entrances.filter(e => e.slug !== port);
function file(url) {
  const name = decodeURIComponent(url.split("?")[0]).slice(1);
  return name.startsWith("src/") ? name : "public/" + name;
}

test("every project has a unique accessible door and the original ordered files in both languages", () => {
  assert.deepEqual(
    entrances.map((e) => e.slug).sort(),
    [...portfolioProjects.map((e) => e.slug), port].sort(),
  );
  assert.equal(new Set(stops.map((s) => s.x + "," + s.z)).size, entrances.length);
  assert.equal(new Set(entrances.map((e) => e.order)).size, entrances.length);
  for (const [i, entry] of entrances.entries()) {
    assert.equal(stops[i].entry.slug, entry.slug);
    assert(entry.style && entry.layout && entry.logo, entry.slug);
    const gallery = entry.study.gallery?.map((g) => g.image) ?? [];
    if (!gallery.includes(entry.study.image)) gallery.unshift(entry.study.image);
    for (const src of [entry.logo, ...gallery]) {
      assert(
        src.startsWith("data:") || existsSync(resolve(file(src))),
        src,
      );
    }
    for (const lang of ["en", "ar"]) {
      const study = localized(entry, lang);
      assert(study.name && study.intro && study.details, entry.slug);
      assert.deepEqual(
        imagesOf(study).map((g) => g.image),
        gallery,
        entry.slug + " " + lang,
      );
    }
  }
  assert.throws(() => buildCollection([...entrances, entrances[0]]), /Invalid world/);
});

test("production image deduplication retains the full localized chapter list", () => {
  for (const entry of entrances) {
    for (const lang of ["en", "ar"]) {
      const study = localized(entry, lang);
      const hash = (url) =>
        createHash("sha256")
          .update(
            url.startsWith("data:")
              ? url
              : readFileSync(resolve(file(url))),
          )
          .digest("hex");
      const bundled = {
        ...study,
        image: hash(study.image),
        gallery: study.gallery?.map((g) => ({ ...g, image: hash(g.image) })),
      };
      const captions = ({ title, caption }) => [title, caption];
      assert.deepEqual(galleryOf(bundled).map(captions), galleryOf(study).map(captions));
      const expected = new Set(galleryOf(study).map(({ image }) => hash(image)));
      assert.deepEqual(
        imagesOf(bundled).map(({ image }) => image),
        [...expected],
      );
    }
  }
});

test("each device path reaches the correct side of each door, crosses and returns to the same pose", () => {
  for (const aspect of [390 / 844, 820 / 1180, 1024 / 768, 16 / 9]) {
    const path = itinerary(aspect);
    for (const [i, stop] of stops.entries()) {
      const start = path(i + 1);
      const forward = stop.local(0, 0, 1).sub(stop.local(0, 0, 0));
      const depth = (pose) =>
        pose.eye
          .clone()
          .sub(stop.local(0, 0, 0))
          .dot(forward);
      assert(depth(start) > 0, stop.entry.slug);
      let previous = Infinity;
      for (let k = 0; k <= 50; k++) {
        const pose = through(stop, start, k / 50, aspect);
        const d = depth(pose);
        assert(Number.isFinite(d) && d <= previous + 0.0001, stop.entry.slug);
        if (Math.abs(d) < 0.55)
          assert(pose.eye.distanceTo(stop.local(0, 2.5, 0)) < 1, stop.entry.slug);
        previous = d;
      }
      assert(previous < -3);
      assert.deepEqual(through(stop, start, 0, aspect), path(i + 1));
    }
  }
});

test("the gallery mark fits its backing without distorting the source or sharing a second texture", async () => {
  const { nameplate } = await server.ssrLoadModule("/src/components/city/signage.ts");
  const { MeshStandardMaterial, Texture } = await import("three");
  const palette = { signage: new MeshStandardMaterial(), metal: new MeshStandardMaterial() };
  for (const entry of entrances) {
    const kit = nameplate(entry, palette, 0x111921);
    const [, , w, h] = entry.crop;
    const ratio = (w / h) * (w <= 1 ? 1.96 : 1);
    kit.fit(ratio, 5.56);
    const map = new Texture();
    kit.apply(map);
    for (const mark of [kit.logo, kit.brand]) {
      assert(Math.abs(mark.scale.x / mark.scale.y - ratio) < 0.00001, entry.slug);
      assert.equal(mark.material.map, map);
      assert.equal(mark.children[0].material.map, map);
      assert(mark.children[0].position.z < 0);
    }
    assert(kit.brand.scale.x <= 3.88 && kit.brand.scale.y <= 1);
    kit.apply(null);
    assert.equal(kit.brand.visible, false);
    assert.equal(kit.logo.material.map, null);
    assert.equal(kit.brand.children[0].material.map, null);
    map.dispose();
  }
  palette.signage.dispose();
  palette.metal.dispose();
});

test("the MBT sign retains the original embedded image at native resolution", () => {
  const svg = readFileSync("src/assets/client-logos/mohammed-bawazir-trading-logo.svg", "utf8");
  const png = readFileSync("src/assets/city-marks/mbt.png");
  assert(png.equals(Buffer.from(svg.match(/base64,([^"]+)/)[1], "base64")));
  const mbt = entrances.find((e) => e.slug === "mohammed-bawazir-trading");
  assert.deepEqual(mbt.crop, [0, 0, png.readUInt32BE(16), png.readUInt32BE(20)]);
});

test("every district view, room, editorial scene and light exposure has its own WebP", () => {
  const names = ["sea-day", "sea-night", "bay-day", "bay-night", "coast-day", "coast-night"];
  for (const [i, entry] of entrances.entries()) {
    assert.equal(entry.order, i);
    if (entry.slug === port) names.push("../kayan/hero", "../kayan/hero-mobile");
    else names.push("e" + i + "-day", "e" + i + "-night");
    names.push("i" + i, "i" + i + "-night");
  }
  for (let i = 0; i < 12; i++) names.push("p" + i);
  const hashes = new Set();
  for (const name of names) {
    const bytes = readFileSync(resolve("public/district", name + ".webp"));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP", name);
    const digest = createHash("sha256").update(bytes).digest("hex");
    assert(!hashes.has(digest), name + " repeats a scene");
    hashes.add(digest);
  }
});

test("the work index and day/night backgrounds use distinct WebPs and the approved signature", () => {
  const sources = [
    ...entrances.map(({ slug }) => slug === port ? "../../public/kayan/hero" : "bands/" + slug),
    ...["atelier", "pavilion", "showroom", "terrace"].flatMap((place) =>
      ["day", "night"].map((mode) => "../../public/studio/" + place + "-" + mode),
    ),
  ];
  const hashes = new Set();
  for (const name of sources) {
    const bytes = readFileSync(resolve("src/assets", name + ".webp"));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP", name);
    const hash = createHash("sha256").update(bytes).digest("hex");
    assert(!hashes.has(hash), name + " repeats an asset");
    hashes.add(hash);
  }
  const signature = readFileSync("src/assets/signature.webp");
  assert.equal(
    createHash("sha256").update(signature).digest("hex"),
    "438d7de0152498d930c40f03e3a8c8f59de4aa094f71249e001cb74799a4126b",
  );
});

test("a long wheel stream and its momentum advance a single stop", () => {
  const send = wheelGesture();
  const series = [450, 310, 150, 109, 82, 60, 44, 28, 19, 16, 12, 8, 6, 4, 2, 1];
  assert.deepEqual(
    series.map((deltaY, i) => send({ deltaX: 0, deltaY, deltaMode: 0 }, i * 88)),
    [1, ...series.slice(1).map(() => 0)],
  );
  assert.equal(send({ deltaMode: 1, deltaY: -1, deltaX: 0 }, 1600), -1);
});
test("delayed momentum after a fast fling does not skip a project", () => {
  const send = wheelGesture();
  const at = (time, deltaY) => send({ deltaX: 0, deltaY, deltaMode: 0 }, time);
  const times = [0, 91, 176, 391, 478, 565, 660, 750, 830, 911, 990];
  const amounts = [780, 420, 210, 96, 45, 29, 20, 15, 10, 6, 4];
  assert.deepEqual(
    times.map((time, i) => at(time, amounts[i])),
    [1, ...times.slice(1).map(() => 0)],
  );
  assert.equal(at(1100, 100), 1);
  assert.equal(at(1110, -100), -1);
});
test("trackpad accumulation, reversal and native zoom are independent of transitions", () => {
  const send = wheelGesture();
  const at = (time, deltaX, ctrlKey = false) =>
    send({ deltaMode: 0, deltaX, deltaY: 0, ctrlKey }, time);
  assert.deepEqual([at(0, 4), at(18, 5), at(32, 3), at(60, 5)], [0, 0, 1, 0]);
  assert.equal(at(68, -1), 0);
  assert.equal(at(72, -22), -1);
  assert.equal(at(79, -9), 0);
  assert.equal(at(95, 150, true), 0);
  assert.equal(at(107, 15), 1);
});
test("identical wheel ticks and deliberate re-acceleration do not need a silent interval", () => {
  const send = wheelGesture();
  const at = (t, deltaY, deltaMode = 0) => send({ deltaMode, deltaY, deltaX: 0 }, t);
  assert.deepEqual([at(0, 100), at(112, 100), at(150, -100)], [1, 1, -1]);
  assert.deepEqual([at(172, -82), at(211, -40), at(232, -12), at(265, -42)], [0, 0, 0, -1]);
  assert.equal(at(355, 1, 2), 1);
  assert.equal(at(411, -1, 1), -1);
});

test("the index and project introduction share a distinct caption for every language and world", async () => {
  const { galleryCaption } = await server.ssrLoadModule("/src/components/city/captions.ts");
  for (const language of ["ar", "en"]) {
    const summaries = entrances.map((entry) => {
      const study = localized(entry, language);
      const text = galleryCaption(study, language);
      assert.ok(text && text !== study.intro && text.length < 170, entry.slug);
      assert.equal(/[ء-ي]/.test(text), language === "ar", entry.slug);
      return text;
    });
    assert.equal(new Set(summaries).size, entrances.length);
  }
});

test("the release inventory matches every bilingual route, original mark and ordered image", () => {
  const inventory = JSON.parse(readFileSync("PORTFOLIO_2027_INVENTORY.json", "utf8"));
  assert.equal(inventory.count, entrances.length);
  assert.equal(inventory.projects.length, entrances.length);
  let count = 0,
    source = 0;
  for (const [i, entry] of entrances.entries()) {
    const record = inventory.projects[i];
    assert.equal(record.slug, entry.slug);
    const { zone, at, side, motif } = tenants.find((t) => t.slug === entry.slug);
    assert.deepEqual(record.walk, { zone, at, side, motif });
    for (const asset of [record.sign, ...record.scenes])
      assert.ok(existsSync(resolve("public", asset)), asset);
    assert.equal(record.id, i + 1);
    assert.equal(record.route, "/work/" + entry.slug);
    for (const locale of ["ar", "en"])
      assert.equal(record.name[locale], localized(entry, locale).name);
    assert.equal(
      record.website,
      entry.study.url && entry.study.url !== "#" ? entry.study.url : null,
    );
    const path = file;
    assert.equal(record.logo, path(entry.logo));
    assert.deepEqual(record.crop, entry.crop);
    assert.deepEqual(
      record.images.map((img) => img.path),
      imagesOf(entry.study).map((s) => path(s.image)),
    );
    const seen = new Map();
    for (const img of record.images) {
      const hash = createHash("sha256").update(readFileSync(img.path)).digest("hex");
      assert.equal(img.sha256, hash);
      if (seen.has(hash)) assert.equal(img.sameAs, seen.get(hash));
      else {
        seen.set(hash, seen.size + 1);
        assert.equal(img.position, seen.size);
      }
    }
    assert.equal(record.displayCount, seen.size);
    count += seen.size;
    source += record.images.length;
  }
  assert.equal(count, inventory.displayImages);
  assert.equal(source, inventory.sourceImages);
});

test("all three camera surveys have separated hit areas and a corresponding door and logo", async () => {
  const { sites, plates, footprint, fascia, signSrc } = await server.ssrLoadModule(
    "/src/components/city/plots.ts",
  );
  assert.deepEqual(Object.keys(sites).sort(), onPlates.map((e) => e.slug).sort());
  for (const [cameraIndex, camera] of Object.keys(plates).entries()) {
    const stops = [];
    for (const e of onPlates) {
      const plot = sites[e.slug][cameraIndex];
      const b = footprint(plot, camera);
      assert(b.x > b.w / 2 && b.x + b.w / 2 < 1 && b.y > b.h / 2 && b.y + b.h / 2 < 1, e.slug);
      assert(plot[4] > plot[1] && fascia[e.order][3] > fascia[e.order][1], e.slug);
      for (const prior of stops)
        assert(
          Math.abs(prior.x - b.x) * 2 >= prior.w + b.w ||
            Math.abs(prior.y - b.y) * 2 >= prior.h + b.h,
          camera + " " + e.slug + " overlaps " + prior.slug,
        );
      stops.push({ ...b, slug: e.slug });
      assert.equal(readFileSync("public" + signSrc(e.slug)).toString("ascii", 8, 12), "WEBP");
    }
  }
});

test("all eight districts share one reversible, continuous path independent of tenancy", async (testCase) => {
  const frame = await storefrontSurvey(server);
  for (const [w, h] of [
    [280, 653],
    [320, 568],
    [344, 882],
    [720, 720],
    [884, 720],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1440, 900],
    [2560, 1080],
  ]) {
    const walk = [];
    let maxDistance = 0;
    let maxYaw = 0;
    for (let i = START * 10; i <= END * 10; i++) {
      const p = camera(i / 10, w, h);
      assert.equal(p.s, i / 10);
      assert([p.x, p.z, p.eye, p.yaw, p.pitch, p.flight, p.focal].every(Number.isFinite));
      assert(p.focal > 0);
      const last = walk.at(-1);
      if (last && last.s >= 0) {
        const distance = Math.hypot(p.x - last.x, p.z - last.z, p.eye - last.eye);
        const yaw = Math.abs(p.yaw - last.yaw);
        maxDistance = Math.max(maxDistance, distance);
        maxYaw = Math.max(maxYaw, yaw);
        assert(distance < 0.11, `${w}×${h} at ${p.s} m: moved ${distance} m`);
        assert(yaw < 0.03, `${w}×${h} at ${p.s} m: turned ${yaw} rad`);
      }
      walk.push(p);
    }
    testCase.diagnostic(
      `${w}×${h} peak step: ${maxDistance.toFixed(6)} m, ${maxYaw.toFixed(6)} rad`,
    );
    assert.deepEqual([...new Set(walk.map((p) => p.zone))], districts.map(d => d.key));
    walk.reverse().forEach((p, i) => assert.deepEqual(camera((END * 10 - i) / 10, w, h), p));
    for (const t of tenants.filter(isStorefront)) {
      const p = frame(t,w,h),
        q = project(p, t.at, t.side);
      // The entrance at eye height must be ahead and inside the pitched camera's frustum.
      const depth = q.depth * Math.cos(p.pitch);
      assert(depth > 0, t.slug);
      assert(Math.abs((q.x * p.focal) / depth) < w * 0.48, t.slug);
      assert(Math.abs(Math.tan(p.pitch) * p.focal) < h * 0.48, t.slug);
    }
  }
});
test("storefronts, reversible motifs, reserved spaces and brand interiors", () => {
  assert.deepEqual(plots.filter(p => !p.slug).map(p => p.at), [190, 436]);
  assert.equal(plots.length - tenants.filter(isStorefront).length, 2);
  assert.deepEqual(tenants.map((t) => t.slug).sort(), entrances.map((e) => e.slug).sort());
  assert.equal(new Set(tenants.map((t) => t.motif)).size, 23);
  for (const t of tenants) {
    if (isStorefront(t)) assert(motifs[t.motif],t.slug);
    else assert([...operators, ...venues].some(item => item.slug === t.slug));
    assert.equal(t.zone, zoneAt(t.at));
    const front = isStorefront(t) ? facade(t.face) : t.zone === "port" ? "/kayan/logo.webp" : "/walk/v5/auditorium.webp";
    for (const path of [front, interior(t.entry, false), interior(t.entry, true)])
      assert(existsSync(resolve("public" + path)), path);
  }
});
test("SIP exhibits the five soft drink screens in both languages", async () => {
  const { galleryCaption } = await server.ssrLoadModule("/src/components/city/captions.ts");
  const sip = tenants.find((t) => t.slug === "sip");
  assert.equal(sip.entry.style, "soda");
  for (const lang of ["ar", "en"]) {
    const study = localized(sip.entry, lang);
    assert.match(study.category, /غازية|carbonated/i);
    assert.doesNotMatch(
      JSON.stringify([study, galleryCaption(study, lang)]),
      /coffee|barista|espresso|قهوة|القهوة|باريستا/i,
    );
    assert.deepEqual(
      imagesOf(study).map((i) => i.image.split("/").pop().split(".")[0]),
      ["01-hero", "02-product-lineup", "03-zero-range", "04-brand-story", "05-product-cards"],
    );
  }
});

test("the auditorium is an independent stop and every tenant has a distinct full interior", async () => {
  const { artwork, exposure } = await server.ssrLoadModule("/src/components/city/exposures5.ts");
  const views = new Set();
  for (const t of tenants) {
    for (const night of [false,true]) {
      const room = roomSetting(t.entry, night);
      for (const asset of [room.landscape,room.portrait]) {
        const bytes = readFileSync("public" + asset);
        assert.equal(bytes.toString("ascii",8,12), "WEBP", asset);
      }
    }
    if (t.slug === port) {
      assert.equal(t.zone,"port");
      views.add(roomSetting(t.entry,false).portrait);
      continue;
    }
    const shot = exposure(t.entry);
    assert.ok(shot?.visible > 380, t.slug);
    assert.ok(shot.width >= 1200, t.slug);
    const data = readFileSync("public" + shot.image);
    assert.equal(data.toString("ascii", 8, 12), "WEBP");
    const art=artwork(t.slug);
    assert.equal(art.slug,t.slug);
    assert.equal(art.front,shot.image);
    assert.equal(art.height,shot.height);
    assert(!views.has(shot.image));
    assert.equal(zoneAt(t.at - 9), t.zone);
    views.add(shot.image);
  }
  assert.equal(views.size, tenants.length);
  const firstTower = tenants.findIndex((t) => t.zone === "towers");
  assert.equal(tenants[firstTower - 1].slug, "ex-events-exhibitions");
  assert.equal(tenants[firstTower].slug, "first-advance");
});

test("the first rendered street has both exposures, signage and complete metal geometry for each door", () => {
  const plan = JSON.parse(readFileSync("src/components/city/streetMaps.json", "utf8"));
  const directory = JSON.parse(readFileSync("src/components/city/directoryMarks.json"));
  assert.deepEqual(Object.keys(directory.marks).sort(), entrances.map(e => e.slug).sort());
  assert.equal(readFileSync("public"+directory.url).toString("ascii",8,12),"WEBP");
  assert.deepEqual(Object.keys(plan.bays).sort(), onPlates.map((e) => e.slug).sort());
  const checked = new Map();
  function asset(url) {
    if (!checked.has(url)) {
      const data = readFileSync("public" + url);
      const hash = createHash("sha256").update(data).digest("hex").slice(0, 12);
      assert.equal(url.split(".")[0].slice(-12), hash, url);
      checked.set(url, data);
    }
    return checked.get(url);
  }
  for (const url of [plan.marks, plan.sky, ...Object.values(plan.materials)])
    asset(url);
  let end = 0;
  for (const bay of Object.values(plan.bays)) {
    for (const url of [bay.face, bay.compact]) asset(url);
    for (const [x, y, w, h] of [bay.rect]) {
      assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1 && y + h <= 1);
    }
    assert.equal(bay.offset, end);
    assert.ok(bay.count > 0 && bay.count <= 65536);
    end += bay.count * 20;
  }
  assert.equal(gunzipSync(asset(plan.metal)).length, end);
});
