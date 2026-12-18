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
  const viewport = page.locator(
    '.v2[data-ready=true] .viewport[data-renderer="webgl"][data-distance][data-end]',
  );
  await viewport.waitFor();
  await page.waitForSelector('canvas[data-fitted="true"]');
  const walk = page.locator(".walk[data-stride]");
  const distance = async () => Number(await viewport.getAttribute("data-distance"));
  const stride = Number(await walk.getAttribute("data-stride"));
  const first = await distance();
  const end = Number(await viewport.getAttribute("data-end"));
  assert(stride > 0 && first === 0 && end > 0);
  assert.equal(await walk.evaluate((el) => el.scrollTop), 0);
  assert.equal(await page.locator(".miles, button[data-zone]").count(), 0);
  assert.equal(await page.locator(".walk-finale .finale-instagram").getAttribute("href"),
    "https://www.instagram.com/tarikbamarouf/");
  assert.match(await page.locator(".walk-finale .finale-whatsapp").getAttribute("href"),
    /^https:\/\/wa\.me\/966503938398/);
  const waitAt = (s) =>
    page.waitForFunction(
      ({ s, stride }) => {
        const v = document.querySelector('.viewport[data-renderer="webgl"][data-distance]');
        return v && Math.abs(Number(v.dataset.distance) - s) <= 1 / stride;
      },
      { s, stride },
    );
  const seek = async (s) => {
    await walk.evaluate((el, top) => (el.scrollTop = top), (s - first) * stride);
    await waitAt(s);
  };
  // Wheel events can still be in transit when the end coordinate is observed.
  // Keep the wheel sweep separate from each precise touchscreen sample.
  await walk.evaluate((el) => {
    const record = () => (window.lastMovement = performance.now());
    el.addEventListener("wheel", record, { passive: true });
    el.addEventListener("scroll", record, { passive: true });
  });
  const start = await page.evaluate(() => history.length);
  await page.mouse.move(width * 0.48, height * 0.55);
  for (const direction of [1, -1]) {
    const target = direction === 1 ? end : first;
    for (let i = 0; i < Math.ceil((end - first) / 4) + 1; i++)
      await page.mouse.wheel(0, 4 * stride * direction);
    await waitAt(target);
    await page.waitForFunction(() => performance.now() - window.lastMovement > 500);
    assert.equal(await distance(), target);
    assert.equal((await viewport.getAttribute("data-finale")) !== null, direction === 1);
    if (direction === 1 && lang === "ar")
      assert.equal(await page.locator(".walk-finale p").textContent(), "لعلامتك عالمها الخاص");
    assert.equal(await page.evaluate(() => history.length), start);
    assert.equal(await page.locator(".showroom").count(), 0);
  }
  // Catch even a transient copy of a sign between two painted frames.
  await page.evaluate(() => {
    window.crossings = [];
    new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes)
          if (node.matches?.(".flying"))
            window.crossings.push(document.querySelector(".jc").dataset.page);
    }).observe(document.body, { childList: true });
  });
  let galleryControls;
  for (const { slug, displayCount, images } of projects) {
    const door = page.locator(`button[data-door="${slug}"][data-at]`);
    const at = Number(await door.getAttribute("data-at"));
    assert(at >= 9 && at - 9 <= end, slug);
    await seek(at - 9);
    const plaque = door.locator(".plaque");
    await plaque.waitFor();
    const hit = await plaque.evaluate((el) => {
      const r = el.getBoundingClientRect(),
        x = r.x + r.width / 2,
        y = r.y + r.height / 2;
      return document.elementFromPoint(x, y)?.closest("button") === el.closest("button")
        ? { x, y }
        : null;
    });
    assert.ok(hit, `${slug} cannot be tapped from 9 m at ${width}×${height}`);
    const animated = ["circle-section", "opal-stones", "sip"].includes(slug);
    if (animated) await page.emulateMedia({ reducedMotion: "no-preference" });
    const s = await distance();
    assert.equal(s, at - 9, slug);
    await page.touchscreen.tap(hit.x, hit.y);
    await page.waitForSelector('[data-world="' + slug + '"]');
    await page.waitForFunction(() => document.querySelector(".zoom img")?.naturalWidth > 0);
    const count = await page.locator(".thumbs button").count();
    assert.ok([displayCount, images.length].includes(count), slug);
    assert.equal(
      await page.locator(".see-room, .room-view, .about-project .lucide-arrow-up-right").count(),
      0,
    );
    const controls = () =>
      page.locator(".gallery > button").evaluateAll((buttons) =>
        buttons.map((b) => {
          const r = b.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        }),
      );
    if (!galleryControls) galleryControls = await controls();
    assert.equal(galleryControls.length, 2);
    assert.deepEqual(await controls(), galleryControls, slug);
    const [x, y, w, h] = galleryControls[1];
    assert(w >= 44 && h >= 44);
    for (let i = 1; i <= count; i++) {
      await page.touchscreen.tap(x + w / 2, y + h / 2);
      await page
        .locator('.thumbs [data-slide="' + (i % count) + '"][aria-pressed=true]')
        .waitFor({ state: "attached" });
      assert.deepEqual(await controls(), galleryControls, slug);
    }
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
    if (animated) {
      // Reproduce a residual scroll event on the hidden walk.
      await walk.evaluate((el) => (el.scrollTop -= 32));
    }
    await page.locator(".return").tap();
    await page.waitForSelector(".walk:not([inert]) .viewport");
    await waitAt(s);
    assert.equal(await distance(), s, slug);
    if (animated) {
      assert.deepEqual(await page.evaluate(() => window.crossings.splice(0)), ["project"], slug);
      assert.equal(await page.locator(".flying, .spritz").count(), 0);
      await page.emulateMedia({ reducedMotion: "reduce" });
    }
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
  assert.equal(await page.locator(".posters button").count(), 6);
  assert.deepEqual(errors, []);
  console.log(width, height, lang, projects.length, "doors, walk, back and index passed");
  await page.close();
}
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || "chrome" });
  try {
    for (const device of [
      [280, 653, "ar"],
      [390, 844, "ar"],
      [884, 720, "en"],
      [768, 1024, "en"],
      [1440, 900, "ar"],
    ])
      await exercise(browser, ...device);
  } finally {
    await browser.close();
  }
})();
