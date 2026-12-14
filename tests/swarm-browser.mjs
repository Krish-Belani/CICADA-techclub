import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
const base = process.env.BASE_URL || "http://localhost:3360";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({
  viewport: { width: 1360, height: 900 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(20000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const { account, add, tables, run, judge, restore } = fixture();
const date = (n) => new Date(Date.now() + 86400000 * n).toISOString();
let user = "staff";
await page.routeWebSocket(/appwrite.io/, () => {});
await page.route("https://sgp.cloud.appwrite.io/**", async (route) => {
  const req = route.request(),
    path = new URL(req.url()).pathname.replace("/v1", "");
  const ok = (json, status = 200) =>
    route.fulfill({
      status,
      json,
      headers: {
        "access-control-allow-origin": new URL(base).origin,
        "access-control-allow-credentials": "true",
        "access-control-allow-headers":
          req.headers()["access-control-request-headers"] || "*",
        "access-control-allow-methods": "GET,POST,PUT,OPTIONS,DELETE",
      },
    });
  if (req.method() === "OPTIONS") return ok({});
  if (path === "/account")
    return user ? ok(account(user)) : ok({ message: "Session required" }, 401);
  if (path === "/account/sessions/current") {
    user = "";
    return ok({});
  }
  if (path.includes("/rows")) {
    const rows = [...tables[path.split("/").at(-2)].values()];
    return ok({ rows, total: rows.length });
  }
  if (path === "/functions/judge/executions") {
    const input = JSON.parse(req.postDataJSON().body);
    const result = await judge(user, input);
    if (result.error) errors.push(result.error);
    return ok({ responseBody: JSON.stringify(result) });
  }
  if (path === "/functions/api/executions") {
    const input = JSON.parse(req.postDataJSON().body);
    const answer = await run(user, input.action, input);
    if (answer.error) errors.push(input.action + " " + answer.error);
    return ok({ responseBody: JSON.stringify(answer) });
  }
  errors.push(path);
  return ok({}, 404);
});
const btn = (name) => page.getByRole("button", { name, exact: true }).first();
const capture = async (name) => {
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    name + " overflows",
  );
  if (process.env.SHOTS)
    await page.screenshot({
      path: process.env.SHOTS + "/" + name + ".png",
      fullPage: true,
    });
};
const visible = async (t) =>
  page
    .getByText(t, { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor();
async function sketch(n) {
  const pad = page.locator(".padSM svg");
  await pad.scrollIntoViewIfNeeded();
  const b = await pad.boundingBox();
  const pos = (x, y) =>
    page.mouse.move(b.x + x * b.width, b.y + y * b.height, { steps: 9 });
  await pos(0.1, 0.1 + 0.1 * n);
  await page.mouse.down();
  await pos(0.8, 0.8 - 0.08 * n);
  await pos(0.16, 0.7);
  await page.mouse.up();
}
const stage = async (i) => {
  await page.locator(".tabsSM button").nth(i).click();
  await page.waitForTimeout(120);
};
const finished = async () => {
  await page.waitForTimeout(140);
  await page.getByText("Working…").waitFor({ state: "hidden", timeout: 45000 });
  const toast = page.locator(".toastSM");
  if (await toast.count()) console.log((await toast.innerText()).slice(0, 160));
};
try {
  user = "staff";
  await page.goto(base + "/divisions/ai");
  await visible("Lead desk");
  if (process.env.SHOTS)
    await page.screenshot({ path: process.env.SHOTS + "/swarm.png" });
  for (let j = 0; j < 20; j++) await btn(j % 2 ? "Left" : "Right").click();
  await page.getByText(/20 predicted/).waitFor();
  await stage(0);
  await sketch(1);
  await page.getByRole("checkbox").check();
  await btn("Share drawing").click();
  await finished();
  assert.equal(tables.drawings.size, 1);
  await page.getByText(/Three-question quiz/).click();
  for (const name of ["The rarest", "Little variety", "Many drawing styles"])
    await btn(name).click();
  await btn("Check answers").click();
  await finished();
  await page.getByText(/Your cicada molted/).waitFor();
  await stage(1);
  await btn("Yes").press("Enter");
  await stage(2);
  for (let c = 0; c < 2; c++) {
    await page
      .getByRole("button", { name: c ? /Bicycle · 0/ : /Samosa · 0/ })
      .click();
    await sketch(c);
    await page.getByRole("button", { name: /Record ·/ }).click();
    await finished();
  }
  await btn("Train network").click();
  await finished();
  await sketch(3);
  await btn("Predict sketch").click();
  await finished();
  await page.getByLabel("Pixel occlusion map").waitFor();
  if (process.env.SHOTS)
    await page
      .locator(".boardSM")
      .screenshot({ path: process.env.SHOTS + "/brain.png" });
  await stage(3);
  await btn("Load my contributions").click();
  await stage(4);
  for (let c = 0; c < 2; c++) {
    await page
      .getByRole("button", { name: c ? /Bicycle · 0/ : /Samosa · 0/ })
      .click();
    for (let j = 0; j < 3; j++) {
      await sketch(j + c * 3);
      await page.getByRole("button", { name: /Record ·/ }).click();
      await finished();
    }
  }
  await page.getByLabel("Target category").selectOption({ label: "Samosa" });
  await btn("Train private copy").click();
  await finished();
  await page.locator("tbody").waitFor();
  await stage(5);
  for (let j = 0; j < 3; j++) {
    await sketch(j);
    await page.getByRole("button", { name: /Record ·/ }).click();
    await finished();
  }
  await btn("Train network").click();
  await finished();
  await sketch(2);
  await btn("Cast spell").click();
  await finished();
  await page.locator(".resultSM").waitFor();
  await btn("Lead desk").click();
  await page.getByText("Lab editor").waitFor();
  await page.locator("textarea").fill("Samosa\nBicycle");
  await btn("Save categories & quizzes").click();
  await finished();
  for (const [j, ref] of ["Samosa", "Bicycle"].entries())
    for (let n = 0; n < 80; n++)
      add("drawings", {
        kind: "Accepted",
        ref,
        owner: "other",
        body: JSON.stringify({
          lines: [[8, n * 3, 128, 10 + 16 * (n % 13), 245, 20 + j * 195]],
        }),
      });
  await btn("Train new molt").click();
  await btn("Publish model & dataset").waitFor({ timeout: 90000 });
  await btn("Publish model & dataset").click();
  await finished();
  await page.getByText(/1 molt/).waitFor();
  const pack = await run("", "swarmBundle");
  assert.ok(pack.examples.length >= 60);
  assert.equal(pack.weights.length, 4);
  await stage(2);
  await btn("Load published model").click();
  await finished();
  await sketch(1);
  await btn("Predict sketch").click();
  await finished();
  await page.getByLabel("Pixel occlusion map").waitFor();
  await run("reader", "swarm", { op: "report", key: pack.examples[0].key });
  assert.equal(
    (await run("", "swarmBundle")).examples.length,
    pack.examples.length - 1,
  );

  add("drawings", {
    kind: "Accepted",
    owner: "other",
    ref: "Bicycle",
    body: JSON.stringify({ lines: [[1, 2, 80, 30, 60, 120, 180, 40]] }),
  });
  await btn("Showdown Night").click();
  await btn("Start round").click();
  await finished();
  await page.locator(".sketchSM").waitFor();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 850 });
    for (let j = 0; j < 6; j++) {
      await stage(j);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "overflow " + width + " stage " + j,
      );
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS · prediction, consent, quiz, review, training, occlusion, sabotage, wand, lead desk, showdown, narrow layouts",
  );
} catch (e) {
  console.log(
    errors,
    (
      await page
        .locator(".boardSM")
        .innerText()
        .catch(() => "")
    ).slice(0, 620),
  );
  throw e;
} finally {
  restore();
  await browser.close();
}
