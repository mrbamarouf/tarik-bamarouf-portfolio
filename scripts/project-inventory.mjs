// Run from the project root. Report the same image order Vite produces after content deduplication.
import { createServer } from "vite";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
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
  const { sites, plates, fascia, legacyProjects, signSrc } = await server.ssrLoadModule(
    "/src/components/city/plots.ts",
  );
  const { getWhatsappHref } = await server.ssrLoadModule("/src/lib/contact.ts");
  const file = (path) => decodeURIComponent(path.split("?")[0]).replace(/^\//, "");
  const sha = (src) =>
    createHash("sha256")
      .update(readFileSync(file(src)))
      .digest("hex");
  const projects = entrances.map((entry) => {
    const seen = new Map();
    const images = imagesOf(entry.study).map(({ image }) => {
      const hash = sha(image);
      const duplicate = seen.get(hash);
      if (!duplicate) seen.set(hash, seen.size + 1);
      return {
        path: file(image),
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
      logo: file(entry.logo),
      crop: entry.crop,
      sign: file(signSrc(entry.slug)),
      material: entry.style,
      panel: entry.panel,
      palette: [entry.primary, entry.stone, entry.accent].map(
        (n) => "#" + n.toString(16).padStart(6, "0"),
      ),
      plots: sites[entry.slug],
      entrance: fascia[entry.order],
      scenes: [
        "e" + entry.order + "-day",
        "e" + entry.order + "-night",
        "i" + entry.order,
        "i" + entry.order + "-night",
      ].map((s) => "district/" + s + ".webp"),
      legacy: Object.keys(legacyProjects).filter((key) => legacyProjects[key] === entry.slug),
      contact: Object.fromEntries(
        ["en", "ar"].map((lang) => [lang, getWhatsappHref(lang, localized(entry, lang).name)]),
      ),
      displayCount: seen.size,
      images,
    };
  });
  const report = {
    plates,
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
