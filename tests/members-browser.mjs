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
const put = (table, kind, data, key, ref = "club") =>
  add(table, { kind, body: JSON.stringify(data), ref, owner: user }, key);
put(
  "profiles",
  "Profile",
  {
    values: {
      fullName: "Private Name",
      roll: "secret",
      programme: "MBA",
      bio: "Ideas",
      skills: "AI",
      interests: "AI",
      batch: "2026",
      division: "Coding",
    },
    photo: "private-photo",
  },
  user,
);
put(
  "content",
  "Event",
  { title: "Building your first language model", date: date(1) },
  "event",
);
put(
  "content",
  "Contest",
  { title: "Algorithm sprint", date: date(3) },
  "contest",
);
put(
  "content",
  "Announcement",
  {
    title: "Project showcase",
    text: "Share your project with the club this week.",
  },
  "news",
);
put(
  "activity",
  "Registration",
  { title: "Building your first language model" },
  "reg",
  "event",
);
for (const day of [0, 0, 1, 2, 2, 2, 4, 5, 5]) {
  const row = put("activity", "Submission", {
    title: day % 2 ? "Next term" : "Team handshakes",
    passed: 12,
  });
  row.$createdAt = date(-day);
}
await run("other", "chatAlias", { alias: "SunsetOwl" });
await run("other", "chat", {
  ref: "general",
  text: "Does anyone want to practice graph algorithms this evening?",
});
await run("other", "chat", {
  ref: "coding",
  text: "I shared the example in the workshop.",
});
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
try {
  await page.goto(base + "/dashboard");
  await visible("75%");
  assert.equal(await page.locator(".numbers b").last().textContent(), "3");
  await visible("Closes in");
  await page.locator(".memberNav .badge").filter({ hasText: "2" }).waitFor();
  assert.equal(await page.locator(".week>div").count(), 7);
  await capture("dash");
  for (const width of [1121, 940, 820, 360, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await capture("dash" + width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("dashphone");
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.locator(".memberNav a[href='/chat']").click();
  await btn("Reply").waitFor();
  await page.locator(".memberNav .badge").filter({ hasText: "1" }).waitFor();
  assert.equal(await page.locator(".onlinePerson").count(), 2);
  assert.doesNotMatch(
    await page.locator(".chatFrame").innerText(),
    /Private Name|private-photo/,
  );
  await btn("Change chat username").click();
  await page.getByPlaceholder("e.g. PixelMoth").fill("BlueRay");
  await btn("Save username").click();
  await visible("Username updated for new messages.");
  await btn("Dismiss").click();
  await btn("React").click();
  await btn("🔥").click();
  await page.locator(".reactCount[aria-pressed=true]").waitFor();
  await btn("Reply").click();
  await page
    .getByLabel("Message", { exact: true })
    .fill("Count me in. Shall we start at seven?");
  await btn("Send message").click();
  await page.locator(".self blockquote").waitFor();
  assert.match(await page.locator(".self").innerText(), /BlueRay/);
  await capture("chat");
  for (const width of [1121, 940, 820, 360, 320]) {
    await page.setViewportSize({ width, height: 820 });
    await capture("chat" + width);
  }
  await btn("Report message").click();
  await page
    .getByPlaceholder("Tell moderators what happened")
    .fill("Fixture reason");
  await btn("Send report").click();
  await visible("Your report was sent to the club moderators.");
  await btn("Show rooms").click();
  await btn("Moderation").click();
  await visible("Fixture reason");
  await page.locator(".moderation").getByText("Dismiss").click();
  await visible("No open reports.");
  await page.keyboard.press("Escape");
  await btn("Dismiss").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("chatphone");
  await btn("Show online members").click();
  await btn("Close members").click();
  await btn("Show rooms").click();
  await capture("drawer");
  await page.getByRole("button", { name: /Competitive Coding/ }).click();
  await visible("I shared the example in the workshop.");
  await page.locator(".memberNav .badge").waitFor({ state: "hidden" });
  await page.reload();
  await visible("I shared the example in the workshop.");
  await btn("Show rooms").click();
  await btn("Data & Analytics").click();
  await visible("Start the conversation");
  await btn("Sign out").click();
  await page.waitForURL(base + "/");
  await page.goto(base + "/chat");
  await page.getByLabel("Institute email").waitFor();
  assert.equal(await page.locator(".chatFrame").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS · dashboard, badges, chat, alias, reactions, replies, moderation, drawers, direct rooms, logout and guest gate with simulated Appwrite",
  );
} catch (e) {
  console.log(errors, (await page.locator("body").innerText()).slice(-650));
  throw e;
} finally {
  restore();
  await browser.close();
}
