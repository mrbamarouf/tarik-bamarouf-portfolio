// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { projectCatalog } from "../shared/projectCatalog";
import { readFileSync, readdirSync } from "node:fs";
import { execSync } from "node:child_process";
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { projectCopy, projectDisplay } from "./src/lib/projectDetails";

const summaries = Object.fromEntries(Object.keys(projectCopy).map(slug=>[
  slug,Object.fromEntries((["ar","en"] as const).map(lang=>{
    const {name,category,disciplines,intro}=projectDisplay(slug,lang);
    return [lang,{name,category,disciplines,intro}];
  })),
]));

function getBuildVersion() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) return process.env.VERCEL_GIT_COMMIT_SHA;
  if (process.env.SOURCE_VERSION) return process.env.SOURCE_VERSION;

  try {
    return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "dev";
  }
}

const appBuildVersion = getBuildVersion();

export default defineConfig({
  vite: {
    plugins: [projectCatalog(true), {
      name: "classic-kayan-public-images",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (/^\/kayan\/[a-z-]+\.webp$/.test(req.url ?? ""))
            req.url = req.url!.replace("/kayan/", "/src/assets/projects/kayan-tuwaiq/");
          next();
        });
      },
      generateBundle() {
        const root = "src/assets/projects/kayan-tuwaiq/";
        for (const file of readdirSync(root).filter(name => name.endsWith(".webp")))
          this.emitFile({type: "asset", fileName: "kayan/" + file, source: readFileSync(root + file)});
      },
    }],
    define: {
      __CLASSIC_SUMMARIES__: JSON.stringify(summaries),
      __APP_BUILD_VERSION__: JSON.stringify(appBuildVersion),
    },
  },
  nitro: {
    preset: "vercel",
    output: {
      dir: ".vercel/output",
      serverDir: ".vercel/output/functions/__server.func",
      publicDir: ".vercel/output/static",
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
