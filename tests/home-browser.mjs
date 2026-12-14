import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: [
    "--no-sandbox",
    "--enable-unsafe-swiftshader",
    "--use-angle=swiftshader",
  ],
});
const base = process.env.BASE_URL || "http://localhost:3221";
const p = await browser.newPage({
  viewport: { width: 1400, height: 900 },
  reducedMotion: "no-preference",
});
const errors = [];
const artwork = [];
p.on("request", (r) => {
  if (/\/(emergence|flight-still)\.webp/.test(r.url()))
    artwork.push(new URL(r.url()).pathname);
});
p.on("pageerror", (e) => errors.push(e.message));
await p.addInitScript(() =>
  Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 8 }),
);
await p.routeWebSocket(/appwrite.io/, () => {});
await p.route("https://sgp.cloud.appwrite.io/**", async (route) =>
  route.fulfill({
    status: 200,
    json: { total: 0, rows: [] },
    headers: {
      "access-control-allow-origin": new URL(base).origin,
      "access-control-allow-credentials": "true",
      "access-control-allow-headers":
        route.request().headers()["access-control-request-headers"] || "*",
    },
  }),
);
const capture = async (name) => {
  if (process.env.SHOTS)
    await p.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
};
try {
  await p.goto(base, { waitUntil: "domcontentloaded" });
  await p.locator(".opening").waitFor({ timeout: 5000 });
  await p.getByText("Skip intro").dispatchEvent("click");
  await p.locator(".opening").waitFor({ state: "hidden", timeout: 9000 });
  await p.locator(".art.rendered").waitFor({ timeout: 45000 });
  assert.deepEqual(artwork, []);
  assert.equal(await p.locator(".art img").count(), 0);
  await p.waitForTimeout(1600);
  assert.equal(await p.locator(".rail button").count(), 0);
  assert.equal(await p.locator(".rail a").getAttribute("href"), "#about");
  await capture("homeE");
  assert.equal(
    await p.getByLabel("Buzz sound").getAttribute("aria-pressed"),
    "false",
  );
  await p.getByLabel("Buzz sound").click();
  for (let n = 0; n < 4; n++) {
    await p.waitForTimeout(270);
    await p.getByLabel("Wake the cicada").dispatchEvent("click");
  }
  assert.equal(await p.getByRole("meter").getAttribute("aria-valuenow"), "4");
  await p.mouse.move(200, 250);
  await p.waitForTimeout(600);
  await capture("chase");
  await p.waitForFunction(
    () =>
      document.querySelector('[role="meter"]').getAttribute("aria-valuenow") ===
      "0",
  );
  await p.locator(".slideMode").waitFor({ timeout: 6000 });
  await p.locator('a[href="/#divisions"]').first().click();
  await p.waitForTimeout(1300);
  await capture("track");
  assert.equal(await p.locator(".divisionTrack details").count(), 5);
  await p.goto(base);
  assert(!(await p.locator(".opening").isVisible()));
  await p.setViewportSize({ width: 390, height: 844 });
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.reload();
  assert(!(await p.locator(".opening").isVisible()));
  await p.locator(".flight.still").waitFor();
  await p.waitForLoadState("networkidle");
  assert.deepEqual(artwork, ["/flight-still.webp"]);
  await p.getByLabel("Wake the cicada").press("Enter");
  assert.equal(await p.getByRole("meter").getAttribute("aria-valuenow"), "1");
  await capture("phoneE");
  await p.locator("summary").filter({ hasText: "Competitive Coding" }).click();
  await p.getByRole("link", { name: "Open CICADA Code" }).first().waitFor();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS · intro skip and repeat visit, WebGL, four taps, landing, GSAP division panels and reduced motion mobile",
  );
} catch (e) {
  console.log(errors, (await p.locator("body").innerText()).slice(0, 350));
  await capture("errorE");
  throw e;
} finally {
  await browser.close();
}
