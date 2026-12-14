// node --test scripts/check-city.mjs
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
after(() => server.close());
const { portfolioProjects } = await server.ssrLoadModule("/src/lib/portfolio-projects.ts");
const { entrances, imagesOf, galleryOf, localized, buildCollection } = await server.ssrLoadModule(
  "/src/components/city/collection.ts",
);
const { itinerary, through, stops } = await server.ssrLoadModule("/src/components/city/route.ts");

test("every project has a unique accessible door and the original ordered files in both languages", () => {
  assert.deepEqual(
    entrances.map((e) => e.slug).sort(),
    portfolioProjects.map((e) => e.slug).sort(),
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
        src.startsWith("data:") || existsSync(resolve("." + decodeURI(src.split("?")[0]))),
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
              : readFileSync(resolve("." + decodeURI(url.split("?")[0]))),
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
