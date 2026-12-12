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
let user = "member";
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
const visible = async (t) =>
  page
    .getByText(t, { exact: true })
    .filter({ visible: true })
    .first()
    .waitFor();
const home = base + "/divisions/logistics";
const act = (name) =>
  page.locator("dialog").getByRole("button", { name, exact: true }).click();
const fill = (name, value) =>
  page.locator('dialog [name="' + name + '"]').fill(value);
const workshop = {
  title: "Fixture session",
  text: "Private test environment",
  stage: "Registration open",
  date: date(2),
  end: date(3),
  fee: "Fixture fee",
  capacity: 1,
  venueId: "venue",
  audience: "Club",
  schedule: "Welcome",
  faq: "Fixture FAQ",
};
const put = (name, values) =>
  add("content", { kind: "Event", body: JSON.stringify(values) }, name);
put("session", workshop);
put("past", {
  title: "Past fixture",
  date: date(-1),
  report: { attendance: 2, registrations: 3, outcome: "Fixture outcome" },
});
add(
  "venues",
  {
    title: "Test venue",
    capacity: 10,
    directions: "Follow signs",
    location: "Test campus",
    mapUrl: "https://example.org",
  },
  "venue",
);
add("equipment", {
  title: "Test display",
  venue: "venue",
  quantity: 2,
  requestNote: "Request in proposal",
});
try {
  await page.goto(home);
  await visible("Fixture session");
  await visible("Test venue");
  await visible("Fixture outcome");
  await capture("log-fixture");
  await btn("Next month").click();
  await btn("Previous month").click();
  if (
    !(await page
      .locator(".monthGrid button:enabled")
      .filter({ hasText: /./ })
      .count())
  )
    await btn("Next month").click();
  await page.locator(".monthGrid button:enabled").first().click();
  await page.locator(".dateChoice").first().waitFor();
  await btn("Propose an event").focus();
  await page.keyboard.press("Enter");
  await fill("title", "Test proposal");
  await fill("description", "Test proposal details");
  await fill("preferredDate", "2099-01-01T12:00");
  await act("Send proposal");
  await act("Done");
  assert.equal(
    [...tables.event_requests.values()][0].preferredDate,
    "2099-01-01T06:30:00.000Z",
  );
  await btn("Volunteer").click();
  await fill("text", "Help with setup");
  await act("Sign up to help");
  await act("Done");
  assert.equal([...tables.activity.values()][0].kind, "Volunteer");
  const download = page.waitForEvent("download");
  await page.getByText("Download .ics", { exact: true }).first().click();
  assert.equal((await download).suggestedFilename(), "cicada-session.ics");
  await page.getByText("View & register", { exact: true }).click();
  await btn("Register").click();
  await act("Confirm registration");
  await act("Done");
  await btn("Cancel registration").waitFor();
  await visible("Full");
  await capture("log-registered");
  await btn("Cancel registration").click();
  await act("Release my place");
  await act("Done");
  await btn("Register").waitFor();
  await visible("Open");
  await page.setViewportSize({ width: 375, height: 812 });
  await capture("log-event-phone");
  await page.goto(home);
  await visible("Fixture session");
  await capture("log-phone");
  await page.getByText("View event & give feedback", { exact: true }).click();
  await btn("Give feedback").click();
  await page.locator('dialog [name="rating"]').selectOption("5");
  await fill("comment", "Private comment");
  await act("Send feedback");
  await act("Done");
  assert.equal([...tables.feedback.values()][0].rating, 5);
  assert.doesNotMatch(
    await page.locator("body").innerText(),
    /Private comment/,
  );
  user = "";
  await page.goto(home);
  await btn("Propose an event").click();
  await visible("Student login");
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "hidden" });
  for (const width of [320, 390, 760, 900, 1024, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    await capture("log" + width);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Logistics desktop, phone, keyboard, calendar, proposals, volunteer, booking, cancellation and feedback passed.",
  );
} catch (e) {
  console.log(errors, (await page.locator("body").innerText()).slice(-850));
  throw e;
} finally {
  restore();
  await browser.close();
}
