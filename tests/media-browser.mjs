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
page.setDefaultTimeout(18000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const { account, add, tables, run, restore } = fixture();
const date = (n) => new Date(Date.now() + 86400000 * n).toISOString();
let user = "";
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
const home = base + "/divisions/pr";
const visible = async (text) =>
  page.getByText(text, { exact: true }).first().waitFor();
const db = global.fetch;
global.fetch = (url, opts) =>
  url === "https://challenges.cloudflare.com/turnstile/v0/siteverify"
    ? Response.json({
        success: true,
        hostname: "cicada-iim-sambalpur.vercel.app",
        action: opts.body.get("response"),
      })
    : db(url, opts);
delete process.env.TURNSTILE_SITE_KEY;
delete process.env.TURNSTILE_SECRET_KEY;
let count = 0;
await page.route("https://challenges.cloudflare.com/**", (route) => {
  count++;
  return route.fulfill({
    contentType: "application/javascript",
    body: "window.turnstile={render(el,options){options.callback(options.action);return options.action},remove(){},reset(){}}",
  });
});
await page.route("https://www.youtube-nocookie.com/**", (route) =>
  route.fulfill({ contentType: "text/html", body: "Fixture video" }),
);
await page.route("**/buckets/assets/files/**", (route) =>
  route.fulfill({
    contentType: "image/svg+xml",
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="160"><rect width="300" height="160" fill="#ff733e"/></svg>',
  }),
);
try {
  await page.goto(home);
  await visible("Newsletter sign-up is currently closed.");
  assert.equal(count, 0);
  assert.equal(await page.locator("form").count(), 0);
  assert.equal(await page.locator(".prGrid,.prNumbers,.prStory").count(), 0);
  const download = page.waitForEvent("download");
  await page.getByText("Download press kit", { exact: true }).click();
  assert.equal((await download).suggestedFilename(), "cicada-press.zip");
  await capture("press");
  const put = (kind, data, key) =>
    add("content", { kind, body: JSON.stringify(data) }, key);
  put(
    "Event",
    { title: "Fixture event", date: date(-1), report: { attendance: 7 } },
    "event",
  );
  put("Announcement", { title: "Fixture news", text: "Update" });
  put("Social", {
    title: "Fixture post",
    url: "https://example.org/",
    text: "Our post",
  });
  put("Project", { title: "Fixture project", text: "Test project" });
  put("Member", { title: "Published fixture" });
  add("gallery", { title: "Photo", ref: "event", fileId: "photo" });
  add("gallery", {
    title: "Highlights",
    ref: "event",
    videoUrl: "https://youtu.be/01234567890",
  });
  add("sponsors", {
    title: "Fixture sponsor",
    url: "https://example.org/",
    fileId: "logo",
  });
  add("testimonials", { quote: "Test quote", attribution: "Test participant" });
  process.env.TURNSTILE_SITE_KEY = "fixture-only-public-site";
  process.env.TURNSTILE_SECRET_KEY = "fixture-only-secret-value";
  await page.reload();
  await visible("Fixture news");
  await visible("Test participant");
  assert.equal(await page.locator(".prNumbers strong").count(), 4);
  assert.equal(await page.locator("iframe").count(), 0);
  await btn("Photo").focus();
  await page.keyboard.press("Enter");
  await page.locator("dialog img").waitFor();
  await page.keyboard.press("ArrowRight");
  await page.locator("dialog iframe").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await page.getByLabel("Enquiry type").selectOption("Sponsor");
  await page.getByLabel("Your name").fill("Fixture");
  await page.getByLabel("Email address").first().fill("outside@example.org");
  await page.getByLabel("Message", { exact: true }).fill("Fixture enquiry");
  await btn("Send enquiry").click();
  await visible("Your enquiry is in the club’s private inbox.");
  assert.equal([...tables.contact_messages.values()][0].category, "Sponsor");
  await page.getByLabel("Email address").last().fill("outside@example.org");
  await btn("Subscribe").click();
  assert.equal(tables.subscribers.size, 0);
  await page.getByRole("checkbox").check();
  await btn("Subscribe").click();
  await visible("Thank you. Your subscription request has been received.");
  const exported = await run("pr", "operations", {
    op: "list",
    section: "subscribers",
    exportCSV: true,
  });
  const token = new URL(exported.rows[0].unsubscribeUrl).hash;
  await page.goto(home + token);
  await btn("Unsubscribe").click();
  await visible("You’ve been unsubscribed.");
  assert.equal(
    (await run("pr", "operations", { op: "list", section: "subscribers" })).rows
      .length,
    0,
  );
  for (const width of [1440, 930, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 860 });
    await capture("press" + width);
  }
  assert.deepEqual(errors, []);
  console.log(
    "PR guest, closed forms, downloads, gallery, keyboard, simulated Turnstile, consent and unsubscribe passed",
  );
} catch (e) {
  console.log(errors, (await page.locator("body").innerText()).slice(-750));
  throw e;
} finally {
  restore();
  await browser.close();
}
