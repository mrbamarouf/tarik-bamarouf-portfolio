// Run from the project root. Report the same image order Vite produces after content deduplication.
import { createServer } from "vite";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
const server = await createServer({
  configFile: false,
  resolve: { alias: { "@": resolve("src") } },
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { entrances, imagesOf, localized } = await server.ssrLoadModule(
    "/src/components/city/collection.ts",
  );
  const { bySlug, interior, mark } = await server.ssrLoadModule("/src/components/city/route.ts");
  const { roomUrl } = await server.ssrLoadModule("/src/components/city/exposures5.ts");
  const { legacyProjects } = await server.ssrLoadModule("/src/components/city/plots.ts");
  const { getWhatsappHref } = await server.ssrLoadModule("/src/lib/contact.ts");
  const file = (path) => decodeURIComponent(path.split("?")[0]).replace(/^\//, "");
  const publicFile = (src) => existsSync(file(src)) ? file(src) : "public/" + file(src);
  const sha = (src) =>
    createHash("sha256")
      .update(readFileSync(publicFile(src)))
      .digest("hex");
  const projects = entrances.map((entry) => {
    const seen = new Map();
    const { at, side, motif, zone } = bySlug(entry.slug);
    const images = imagesOf(entry.study).map(({ image }) => {
      const hash = sha(image);
      const duplicate = seen.get(hash);
      if (!duplicate) seen.set(hash, seen.size + 1);
      return {
        path: publicFile(image),
        ...(duplicate ? { sameAs: duplicate } : { position: seen.size }),
        sha256: hash,
      };
    });
    return {
      id: entry.order + 1,
      slug: entry.slug,
      name: { ar: localized(entry, "ar").name, en: localized(entry, "en").name },
      route: "/work/" + entry.slug,
      website: entry.study.url && entry.study.url !== "#" ? entry.study.url : null,
      logo: publicFile(entry.logo),
      crop: entry.crop,
      sign: file(mark(entry.slug)),
      material: entry.style,
      panel: entry.panel,
      palette: [entry.primary, entry.stone, entry.accent].map(
        (n) => "#" + n.toString(16).padStart(6, "0"),
      ),
      walk: { zone, at, side, motif },
      scenes: [
        ...(entry.slug === "kayan-tuwaiq" ? ["/kayan/hero.webp"] : [roomUrl(entry)]),
        ...(entry.slug === "sip" ? [interior(entry, false), "/walk/sip-tall.webp"] : []),
      ].map(file),
      legacy: Object.keys(legacyProjects).filter((key) => legacyProjects[key] === entry.slug),
      contact: Object.fromEntries(
        ["en", "ar"].map((lang) => [lang, getWhatsappHref(lang, localized(entry, lang).name)]),
      ),
      displayCount: seen.size,
      images,
    };
  });
  const report = {
    artwork: [
      "about",
      "contact",
      "idea",
      "planning",
      "design",
      "launch",
      "site",
      "shop",
      "identity",
      "strategy",
    ].map((n) => "walk/v3/" + n + ".webp"),
    count: projects.length,
    sourceImages: projects.reduce((n, e) => n + e.images.length, 0),
    displayImages: projects.reduce((n, e) => n + e.displayCount, 0),
    projects,
  };
  writeFileSync("PORTFOLIO_2027_INVENTORY.json", JSON.stringify(report, null, 2) + "\n");
  console.log(report.count, report.sourceImages, report.displayImages);
} finally {
  await server.close();
}
