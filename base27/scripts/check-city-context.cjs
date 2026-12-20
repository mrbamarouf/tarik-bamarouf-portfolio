// Exercise the production worker and WebGL. Only inject faults into local test pages.
// WALK_URL=http://127.0.0.1:4316 node scripts/check-city-context.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const url = process.env.WALK_URL || "http://127.0.0.1:4316";

// Withhold real completion, without ever returning a synthetic success.
function instrumentGL() {
  const get = OffscreenCanvas.prototype.getContext;
  OffscreenCanvas.prototype.getContext = function (...args) {
    const gl = get.apply(this, args);
    if (args[0] !== "webgl2" || !gl || self.testGL) return gl;
    self.testGL = gl;
    self.blocked = 0;
    const wait = gl.clientWaitSync.bind(gl);
    gl.clientWaitSync = (...args) => {
      if (!self.holdFence) return wait(...args);
      self.blocked++;
      return gl.TIMEOUT_EXPIRED;
    };
    return gl;
  };
}
async function exercise(browser, kind) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  try {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(10500);
    await page.route("**/walk.worker-*.js", async (route) => {
      const response = await route.fetch();
      await route.fulfill({
        response,
        body:
          "(" +
          instrumentGL.toString() +
          ")();self.holdFence=" +
          (kind === "fence") +
          ";\n" +
          (await response.text()),
      });
    });
    await page.addInitScript((kind) => {
      window.starts = 0;
      window.omitted = 0;
      window.poses = [];
      const Base = Worker;
      window.Worker = class extends Base {
        constructor(...args) {
          super(...args);
          if (!String(args[0]).includes("walk.worker")) return;
          starts++;
          this.addEventListener("message", (e) => {
            const m = e.data;
            if (!m.pose) return;
            if (kind === "drop" && !omitted) {
              omitted++;
              e.stopImmediatePropagation();
              return;
            }
            if (kind === "hold" && !window.releaseFrames) {
              e.stopImmediatePropagation();
              const replay = () => this.dispatchEvent(new MessageEvent("message", { data: m }));
              if (!window.held) window.held = [];
              held.push(replay);
              return;
            }
            if (kind === "timings" && m.timings) {
              delete m.timings;
              omitted++;
            }
            poses.push([m.serial, m.generation, m.pose.s, !!m.timings]);
            if (!window.replay)
              window.replay = () => this.dispatchEvent(new MessageEvent("message", { data: m }));
          });
        }
      };
    }, kind);
    const [worker] = await Promise.all([
      page.waitForEvent("worker", (w) => w.url().includes("walk.worker")),
      page.goto(url + "/2027?weather=clear#city", { waitUntil: "commit" }),
    ]);
    const fitted = page.locator('.viewport canvas[data-fitted="true"]');
    const caption = page.locator(".arrival-caption");
    const origin = await page.evaluate(() => performance.timeOrigin);
    const waitForStop = async () => {
      await fitted.waitFor();
      await page.waitForFunction(
        () => document.querySelector(".viewport")?.dataset.distance === "-27.0000",
      );
      await caption.waitFor({ state: "hidden" });
    };
    if (kind === "hold") {
      // Both replies exist. Neither an empty canvas nor a superseded
      // success is allowed to open the plaza gate.
      await page.waitForFunction(() => window.held?.length === 2);
      await page.evaluate(() => {
        window.releaseFrames = true;
        held[0]();
      });
      await page.waitForTimeout(80);
      assert.equal(await fitted.count(), 0);
      assert(await caption.isVisible());
      await page.evaluate(() => held[1]());
    }
    if (kind === "fence" || kind === "restore") {
      if (kind === "restore") {
        await waitForStop();
        await worker.evaluate(() => {
          const loss = self.testGL.getExtension("WEBGL_lose_context");
          self.holdFence = true;
          loss.loseContext();
          setTimeout(() => loss.restoreContext(), 180);
        });
      }
      for (let i = 0; i < 100 && !(await worker.evaluate(() => self.blocked > 0)); i++)
        await page.waitForTimeout(60);
      assert(await worker.evaluate(() => self.blocked > 0), "no real fence withheld");
      if (kind === "restore") await page.evaluate(() => window.replay());
      await page.waitForTimeout(850);
      assert.equal(await fitted.count(), 0, "ready without a completed GPU frame");
      assert(await caption.isVisible(), "premature reveal");
      assert.equal(await page.locator(".viewport canvas[data-aligned]").count(), 0);
      if (kind === "fence") assert.equal(await page.evaluate(() => poses.length), 0);
      await worker.evaluate(() => (self.holdFence = false));
    }
    await waitForStop();
    const result = await page.evaluate(() => ({
      workers: starts,
      omitted,
      origin: performance.timeOrigin,
      first: poses[0],
      last: poses.at(-1),
      ready: performance.getEntriesByName("city:ready").length,
    }));
    console.log(JSON.stringify({ kind, ...result }));
    assert.equal(result.origin, origin);
    assert.equal(result.workers, 1);
    assert.equal(result.ready, kind === "restore" ? 2 : 1);
    assert.equal(result.last[1], kind === "restore" ? 1 : 0);
    if (kind === "timings" || kind === "drop") {
      assert.equal(result.omitted, 1);
      assert.equal(result.first[3], false);
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const mode of ["drop", "timings", "hold", "fence", "restore"])
      await exercise(browser, mode);
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
