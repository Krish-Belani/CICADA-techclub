import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const base = process.env.BASE_URL || "http://localhost:3293";
const errors = [];
async function open({
  width = 1400,
  touch = false,
  reduce = false,
  extra = 0,
  renamed = false,
} = {}) {
  const p = await browser.newPage({
    viewport: { width, height: touch ? 850 : 960 },
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: reduce ? "reduce" : "no-preference",
  });
  p.setDefaultTimeout(20000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() =>
    Object.defineProperty(navigator, "hardwareConcurrency", { get: () => 2 }),
  );
  await p.routeWebSocket(/appwrite.io/, () => {});
  const rows = Array.from({ length: extra }, (_, i) => ({
    $id: "extra" + i,
    kind: "Division",
    body: JSON.stringify({
      title: "Test division " + i,
      text: "Another division",
    }),
  }));
  if (renamed) {
    for (const [$id, title] of [
      ["intelligence", "AI & Data Science"],
      ["build", "Game Development"],
      ["analytics", "PR & Media"],
    ]) {
      rows.push({
        $id,
        kind: "Division",
        body: JSON.stringify({
          title,
          text: $id === "analytics" ? "Our custom division description." : "",
        }),
      });
    }
  }
  await p.route(/appwrite.io/, (route) =>
    route.fulfill({
      status: 200,
      json: { total: rows.length, rows },
      headers: {
        "access-control-allow-origin": new URL(base).origin,
        "access-control-allow-credentials": "true",
        "access-control-allow-headers":
          route.request().headers()["access-control-request-headers"] || "*",
      },
    }),
  );
  await p.goto(base + "/#explore");
  await p.waitForLoadState("networkidle");
  await p.waitForFunction(
    () => document.querySelector(".orbitWorld")?.naturalWidth > 0,
  );
  return p;
}
const selected = (p) =>
  p.locator(".orbitNode[aria-pressed=true]").getAttribute("aria-label");
const btn = (p, name) =>
  p.locator("#explore").getByRole("button", { name, exact: true });
const viewport = async (p) =>
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
try {
  const p = await open();
  assert.equal(await p.locator(".orbitNode").count(), 5);
  await btn(p, "Software Development").click();
  assert.equal(await selected(p), "Software Development");
  await p.waitForTimeout(820);
  const node = p.locator(".orbitNode[aria-pressed=true]");
  const x = await node.boundingBox(),
    box = await p.locator(".orbitMap").boundingBox();
  assert.ok(Math.abs(x.x + x.width / 2 - box.x - box.width * 0.875) < 3);
  await node.focus();
  await p.keyboard.press("ArrowRight");
  assert.equal(await selected(p), "Data & Analytics");
  await p.keyboard.press("Home");
  assert.equal(await selected(p), "AI & Machine Learning");
  await p.waitForTimeout(760);
  const cx = box.x + box.width * 0.5,
    cy = box.y + box.height * 0.5;
  await p.mouse.move(cx, cy);
  await p.mouse.down();
  await p.mouse.move(cx - box.width * 0.26, cy, { steps: 10 });
  await p.mouse.up();
  assert.equal(await selected(p), "Software Development");
  await btn(p, "Surprise me").click();
  assert.notEqual(await selected(p), "Software Development");
  await btn(p, "Take the quiz").click();
  await btn(p, "A prediction tool").click();
  await btn(p, "Previous question").click();
  for (const label of ["A campus app", "Shipping features", "Web development"])
    await btn(p, label).click();
  assert.equal(await selected(p), "Software Development");
  assert.ok(
    (await p.locator(".matchReason").innerText()).includes("campus app"),
  );
  await btn(p, "SQL").click();
  await p.getByText(/Not quite/).waitFor();
  for (const [n, label] of [
    "CSS",
    "Median",
    "One",
    "One working flow",
    "Detect spam",
  ].entries()) {
    await btn(p, label).click();
    assert.equal(await p.locator(".nodeDone").count(), n + 1);
    if (n < 4) await btn(p, "Next challenge").click();
  }
  await p.getByText(/All challenges solved!/).waitFor();
  await btn(p, "Play again").click();
  assert.equal(await p.locator(".nodeDone").count(), 0);
  await btn(p, "Meet the team").click();
  await p.waitForURL("**/chat?room=intelligence");
  await p.close();
  const mobile = await open({ width: 390, touch: true });
  await viewport(mobile);
  const m = await mobile.locator(".orbitMap").boundingBox();
  const session = await mobile.context().newCDPSession(mobile);
  const finger = (type, x) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints:
        x == null ? [] : [{ x: m.x + x * m.width, y: m.y + 0.5 * m.height }],
    });
  await finger("touchStart", 0.5);
  for (let i = 1; i <= 8; i++) await finger("touchMove", 0.5 - i * 0.033);
  await finger("touchEnd");
  assert.equal(await selected(mobile), "Software Development");
  await mobile.waitForTimeout(760);
  await btn(mobile, "Hackathons").tap();
  assert.equal(await selected(mobile), "Hackathons");
  await btn(mobile, "Next division").tap();
  assert.equal(await selected(mobile), "AI & Machine Learning");
  await mobile.close();
  const tiny = await open({ width: 320, touch: true, reduce: true, extra: 3 });
  await tiny.getByLabel("Browse divisions").selectOption("7");
  assert.equal(await selected(tiny), "Test division 2");
  await btn(tiny, "Next division").tap();
  assert.equal(await selected(tiny), "AI & Machine Learning");
  assert.equal(
    await tiny
      .locator(".orbitMap")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
    0,
  );
  await viewport(tiny);
  await tiny.close();
  const updated = await open({
    width: 390,
    touch: true,
    reduce: true,
    renamed: true,
  });
  await btn(updated, "Take the quiz").tap();
  for (const label of ["A playable game", "Designing levels", "Game physics"])
    await btn(updated, label).tap();
  assert.equal(await selected(updated), "Game Development");
  await btn(updated, "Gravity").tap();
  await btn(updated, "Next challenge").tap();
  assert.equal(await selected(updated), "PR & Media");
  await updated
    .locator("#orbitPanel")
    .getByText("Our custom division description.")
    .waitFor();
  await btn(updated, "Robotics demo at 4 PM").tap();
  await updated.getByText("2 / 5 solved").waitFor();
  await viewport(updated);
  await updated.close();
  assert.deepEqual(errors, []);
  console.log(
    "PASS · orbit map, spin and swipe, keyboard, quiz history and result, all five challenges, replay, chat link, extra divisions, small screen and reduced motion",
  );
} finally {
  await browser.close();
}
