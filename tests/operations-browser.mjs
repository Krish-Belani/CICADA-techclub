import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fixture } from "./member-fixture.mjs";
const base = process.env.BASE_URL || "http://localhost:3221";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({
  viewport: { width: 1360, height: 900 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(9000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const { account, add, tables, run, restore } = fixture();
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
    const rows = path.includes("/content/") ? [...tables.content.values()] : [];
    return ok({ rows, total: rows.length });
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
  page.getByText(t, { exact: true }).first().waitFor();
const desk = base + "/admin/operations";
const field = (name) => page.locator('dialog [name="' + name + '"]');
const menu = page.getByLabel("Manage section");
try {
  await run("student", "proposeEvent", {
    title: "Fixture proposal",
    description: "Fixture details",
    preferredDate: date(3),
  });
  await page.goto(base + "/dashboard");
  await btn("Admin").click();
  await page.locator('dialog a[href="/admin/operations"]').click();
  await visible("No events yet");
  await capture("opsEmpty");
  await btn("Add event").focus();
  await page.keyboard.press("Enter");
  await field("title").fill("Fixture event");
  await field("text").fill("Test description");
  await field("stage").selectOption("Registration open");
  await field("date").fill("2099-04-30T10:00");
  await field("capacity").fill("2");
  await btn("Publish").click();
  await visible("Fixture event");
  const ref = [...tables.content.keys()][0];
  assert.ok((await run("member", "register", { ref })).ok);
  await btn("Event requests").click();
  await btn("Review").click();
  await field("title").fill("Approved fixture");
  await btn("Approve and publish").click();
  await visible("Request approved. The event is now public.");
  await btn("Events").click();
  await visible("Approved fixture");
  await capture("opsEvents");
  await btn("Attendance").click();
  await page.getByLabel("Filter by event").selectOption(ref);
  await btn("Check in").click();
  await btn("Present · Undo").waitFor();
  await capture("opsRoster");
  await page.setViewportSize({ width: 375, height: 812 });
  await menu.selectOption("news");
  await btn("Add post").click();
  await field("title").fill("Fixture announcement");
  await field("text").fill("Test text");
  await btn("Publish").click();
  await visible("Fixture announcement");
  await capture("opsNewsPhone");
  await menu.selectOption("events");
  await btn("Edit").click();
  await field("date").waitFor();
  await capture("opsEditPhone");
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await page.setViewportSize({ width: 320, height: 740 });
  await capture("opsSmall");
  user = "pr";
  await page.goto(desk);
  await visible("Fixture announcement");
  assert.equal(await menu.locator('[value="attendance"]').count(), 0);
  user = "member";
  await page.goto(desk);
  await visible("This area requires an administrator or division lead role.");
  assert.deepEqual(errors, []);
  console.log(
    "Operations desktop, mobile, keyboard, role and registration workflows passed.",
  );
} catch (e) {
  console.log(errors, (await page.locator("body").innerText()).slice(-700));
  throw e;
} finally {
  restore();
  await browser.close();
}
