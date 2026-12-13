import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const base = process.env.BASE_URL || "http://localhost:3291";
const errors = [];
async function open(options = {}) {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 760 },
    reducedMotion: "no-preference",
    ...options,
  });
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/appwrite.io/, () => {});
  await page.route(/appwrite.io/, (r) =>
    r.fulfill({ status: 401, json: { message: "Sign in" } }),
  );
  await page.addInitScript(() => {
    window.cues = [];
    document.addEventListener("animationstart", (e) => {
      if (["cinemaIn", "cinemaOut", "emblem"].includes(e.animationName))
        window.cues.push(e.animationName);
    });
  });
  await page.goto(base + "/divisions/coding");
  await page.waitForLoadState("networkidle");
  return page;
}
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function move(page, button) {
  const box = await button.boundingBox();
  await page.mouse.move(box.x + box.width - 9, box.y + 7);
  await delay(300);
  return { before: box, after: await button.boundingBox() };
}
try {
  const page = await open();
  const cta = page.locator("a.btn.primary").first();
  const { before, after } = await move(page, cta);
  assert.ok(after.x - before.x > 4 && after.x - before.x <= 11);
  assert.ok(before.y - after.y > 1 && before.y - after.y <= 7);
  assert.equal(
    await cta.evaluate((el) => getComputedStyle(el).color),
    "rgb(6, 22, 35)",
  );
  await page.mouse.move(15, 15);
  await delay(550);
  assert.deepEqual(await cta.boundingBox(), before);
  await page.mouse.move(before.x - 9, before.y + before.height / 2);
  await delay(220);
  assert.ok((await cta.boundingBox()).x < before.x - 2);
  await cta.focus();
  await page.keyboard.press("Enter");
  await page.waitForURL(base + "/code");
  await page.waitForFunction(() => window.cues.includes("cinemaIn"));
  await delay(750);
  assert.deepEqual(await page.evaluate(() => window.cues.sort()), [
    "cinemaIn",
    "cinemaOut",
    "emblem",
  ]);
  await page
    .getByRole("link", { name: "Contests", exact: true })
    .first()
    .click();
  await page.waitForURL("**/code?view=contests");
  await delay(380);
  assert.equal(await page.evaluate(() => window.cues.length), 3);
  await page.goBack();
  await page.waitForURL(base + "/code");
  await page.close();
  const touch = await open({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  const mobile = touch.locator("a.btn.primary").first();
  await mobile.tap();
  await touch.waitForURL(base + "/code");
  await delay(860);
  assert.equal(await touch.locator("[data-magnetic]").count(), 0);
  assert.equal(
    await touch.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  await touch.close();
  const reduced = await open({ reducedMotion: "reduce" });
  const still = reduced.locator("a.btn.primary").first();
  const bounds = await move(reduced, still);
  assert.deepEqual(bounds.before, bounds.after);
  await still.click();
  await reduced.waitForURL(base + "/code");
  await delay(300);
  assert.deepEqual(await reduced.evaluate(() => window.cues), []);
  await reduced.close();
  assert.deepEqual(errors, []);
  console.log(
    "PASS · proximity, hover contrast, spring return, keyboard navigation, route transitions, tab changes, touch and reduced motion",
  );
} finally {
  await browser.close();
}
