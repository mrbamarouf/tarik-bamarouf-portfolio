// Run with Playwright on NODE_PATH and the Vite development server running.
// WALK_URL=http://127.0.0.1:5287 node scripts/check-walk-browser.cjs
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { projects } = require("../PORTFOLIO_2027_INVENTORY.json");

async function exercise(browser, width, height, lang) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript((lang) => localStorage.setItem("tarik-bamarouf-language", lang), lang);
  await page.goto(process.env.WALK_URL || "http://127.0.0.1:5173", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector(".v2[data-ready=true] .viewport[data-distance]");
  const distance = async () =>
    Number(await page.locator(".viewport").getAttribute("data-distance"));
  const seek = async (s) => {
    await page.locator(".walk").evaluate((el, s) => (el.scrollTop = (s + 12) * 78), s);
    await page.waitForFunction(
      (s) => Math.abs(Number(document.querySelector(".viewport").dataset.distance) - s) < 0.02,
      s,
    );
  };
  const start = await page.evaluate(() => history.length);
  await page.mouse.move(width * 0.48, height * 0.55);
  for (const direction of [1, -1]) {
    for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 312 * direction);
    await page.waitForTimeout(380);
    assert.equal(await distance(), direction === 1 ? 148 : -12);
    assert.equal(await page.evaluate(() => history.length), start);
    assert.equal(await page.locator(".showroom").count(), 0);
  }
  for (const { slug, walk, displayCount, images } of projects) {
    let hit;
    for (const ahead of [9, 10, 8, 11, 7, 12]) {
      await seek(Math.max(0, walk.at - ahead));
      hit = await page.locator('[data-door="' + slug + '"] .plaque').evaluate((el) => {
        const r = el.getBoundingClientRect(),
          x = r.x + r.width / 2,
          y = r.y + r.height / 2;
        return document.elementFromPoint(x, y)?.closest("button") === el.closest("button")
          ? { x, y }
          : null;
      });
      if (hit) break;
    }
    assert.ok(hit, slug);
    const s = await distance();
    await page.touchscreen.tap(hit.x, hit.y);
    await page.waitForSelector('[data-world="' + slug + '"]');
    await page.waitForFunction(() => document.querySelector(".zoom img")?.naturalWidth > 0);
    const count = await page.locator(".thumbs button").count();
    assert.ok([displayCount, images.length].includes(count), slug);
    if (["sip", "first-advance", "circle-section"].includes(slug)) {
      await page.locator(".thumbs button").nth(2).tap();
      await page.locator(".zoom").tap();
      await page.waitForSelector(".fa-view[open]");
      await page.goBack();
      await page.waitForSelector(".fa-view", { state: "detached" });
      assert.equal(
        await page.locator(".thumbs button").nth(2).getAttribute("aria-pressed"),
        "true",
      );
    }
    await page.locator(".return").tap();
    await page.waitForSelector(".viewport[data-distance]");
    assert.equal(await distance(), s, slug);
  }
  await page.locator(".switcher button").last().tap();
  await page.waitForSelector(".directory");
  assert.equal(await page.locator("[data-card]").count(), projects.length);
  await page.locator(".work-title button").nth(2).tap();
  const card = page.locator("[data-card=sip]");
  await card.scrollIntoViewIfNeeded();
  const top = () => page.locator(".directory").evaluate((el) => el.scrollTop);
  const y = await top();
  await card.tap();
  await page.waitForSelector("[data-world=sip]");
  await page.goBack();
  await card.waitFor();
  assert.equal(await top(), y);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.card), "sip");
  assert.equal(await page.locator(".posters button").count(), 5);
  assert.deepEqual(errors, []);
  console.log(width, height, lang, projects.length, "doors, walk, back and index passed");
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  try {
    for (const device of [
      [390, 844, "ar"],
      [768, 1024, "en"],
      [1440, 900, "ar"],
    ])
      await exercise(browser, ...device);
  } finally {
    await browser.close();
  }
})();
