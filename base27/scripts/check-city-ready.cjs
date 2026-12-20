// Run on the assembled preview with Playwright on NODE_PATH.
// WALK_URL=http://127.0.0.1:4316 node scripts/check-city-ready.cjs [phone|desktop|tablet]
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const url = process.env.WALK_URL || "http://127.0.0.1:4316";
const mode = process.argv[2] || "phone";
const [width, height] = { phone: [390, 844], tablet: [820, 1180], desktop: [1440, 900] }[mode];
const touch = mode !== "desktop";
const delays = [250, 500, 750, 1100, 1250, 2000, 4000];

// Delay delivery, not the actual GL draw. The worker can answer the retry
// before the first reply arrives. Do not synthesise any successful frames.
function intercept(delay) {
  const workers = (window.probes = []);
  const Base = window.Worker;
  window.Worker = class extends Base {
    constructor(...args) {
      super(...args);
      if (!String(args[0]).includes("walk.worker")) return;
      const log = { latest: 0, received: 0, ready: 0, invalid: 0 };
      workers.push(log);
      const post = this.postMessage.bind(this);
      this.postMessage = (message, ...rest) => {
        if (message.p) log.latest = message.serial;
        post(message, ...rest);
      };
      let first = true;
      this.addEventListener("message", (e) => {
        const m = e.data;
        if (!m.pose || !m.doors) return;
        if (first) {
          first = false;
          log.first = m.serial;
          log.at = performance.now();
          e.stopImmediatePropagation();
          setTimeout(() => {
            log.late = performance.now() - log.at;
            log.superseded = log.latest !== m.serial;
            const stage = document.querySelector(".viewport:not(.house-viewport)");
            const previous = stage?.dataset.distance;
            this.dispatchEvent(new MessageEvent("message", { data: m }));
            if (log.superseded && stage?.dataset.distance !== previous) log.invalid++;
          }, delay);
          return;
        }
        if (m.serial === log.latest) {
          log.received++;
          if (m.ready === true) log.ready++;
        }
      });
      const observer = new MutationObserver(() => {
        const canvas = document.querySelector(".viewport:not(.house-viewport) canvas[data-fitted]");
        if (log.terminated || !canvas) return;
        if (!log.received) log.invalid++;
        log.fit ??= performance.now() - log.at;
      });
      observer.observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-fitted"],
      });
      const terminate = this.terminate.bind(this);
      this.terminate = () => {
        log.terminated = true;
        observer.disconnect();
        terminate();
      };
    }
  };
}
async function gesture(page) {
  const distance = () => +document.querySelector(".viewport:not(.house-viewport)").dataset.distance;
  const at = await page.evaluate(distance);
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    try {
      for (const y of [510, 465, 418, 366, 318, 0]) {
        const type = y === 510 ? "touchStart" : y ? "touchMove" : "touchEnd";
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: y ? [{ x: width / 2, y }] : [],
        });
        await page.waitForTimeout(28);
      }
    } finally {
      await cdp.detach();
    }
  } else {
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.wheel(0, 420);
  }
  await page.waitForFunction(
    (s) => +document.querySelector(".viewport:not(.house-viewport)").dataset.distance > s + 1,
    at,
    { timeout: 2000 },
  );
}
async function check(browser, delay, direct) {
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: touch,
    hasTouch: touch,
    deviceScaleFactor: touch ? 2 : 1,
  });
  const errors = [];
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/City renderer recovery/.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(intercept, delay);
  const act = (selector) =>
    touch ? page.locator(selector).first().tap() : page.locator(selector).first().click();
  try {
    await page.goto(url + (direct ? "/2027?weather=clear#city" : "/?weather=clear"), {
      waitUntil: "commit",
    });
    const origin = await page.evaluate(() => performance.timeOrigin);
    for (let i = 0; i < (direct ? 1 : 2); i++) {
      if (!direct) {
        await page.locator(".plaza-forward").waitFor();
        await page.locator(".overture").waitFor({ state: "detached" });
        await act(
          touch ? ".house-arrival-controls button:nth-child(3)" : "[data-house-target=city-sign]",
        );
      }
      await page.waitForFunction(
        () =>
          location.hash === "#city" &&
          document.querySelector(
            ".walk[data-portal=false] .viewport:not(.house-viewport) canvas[data-fitted=true]",
          ) &&
          getComputedStyle(document.querySelector(".arrival-caption")).display === "none",
      );
      if (!direct && i === 0) {
        await page.locator(".cd-stop").waitFor();
        await act(".cd-open");
        await page.locator(".cd-modal[open]").waitFor();
        assert.equal(await page.locator("dialog [data-project]").count(), 23);
        await act(".cd-close");
      }
      await gesture(page);
      await page.waitForFunction((i) => window.probes[i]?.late, i);
      await page.waitForTimeout(140);
      const log = await page.evaluate((i) => window.probes[i], i);
      assert.equal(log.invalid, 0);
      assert(log.fit >= 0);
      assert(
        log.received > 0 && log.ready === log.received,
        "all current drawn replies must carry readiness",
      );
      assert.equal(
        await page.evaluate(() => window.probes.length),
        i + 1,
        "unexpected renderer replacement",
      );
      assert.equal(await page.evaluate(() => performance.timeOrigin), origin, "document reloaded");
      assert.equal(
        await page.evaluate(() => performance.getEntriesByName("city:ready").length),
        i + 1,
      );
      assert.equal(
        await page.locator(".viewport:not(.house-viewport)").getAttribute("data-thread"),
        "worker",
      );
      assert(
        +(await page.locator(".viewport:not(.house-viewport)").getAttribute("data-distance")) > -30,
        "late pose replaced walk",
      );
      if (delay >= 1100)
        assert(
          log.superseded && log.fit < log.late,
          "watchdog retry did not present independently",
        );
      assert.deepEqual(errors, []);
      console.log(JSON.stringify({ mode, direct, delay, entry: i + 1, ...log }));
      if (!direct && i === 0) {
        await act(".plaza-return");
        await page.locator(".plaza-forward").waitFor();
        await page.locator(".viewport:not(.house-viewport)").waitFor({ state: "detached" });
      }
    }
  } finally {
    await page.close();
  }
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    for (const delay of delays) {
      await check(browser, delay, true);
      await check(browser, delay, false);
    }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
