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
const { account, add, tables, run, judge, restore } = fixture();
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
add(
  "content",
  {
    kind: "Event",
    body: JSON.stringify({
      date: date(1),
      end: date(2),
      title: "Campus workshop",
      text: "Sample event",
      capacity: 5,
    }),
  },
  "workshop",
);
await run(user, "register", { ref: "workshop" });
try {
  await page.goto(base + "/");
  const quiz = btn("Take the quiz");
  await quiz.focus();
  await page.keyboard.press("Enter");
  await btn("A campus app").click();
  await btn("Shipping features").click();
  await btn("Web development").click();
  await visible("Software Development");
  await page.getByText("Your suggested division", { exact: false }).waitFor();
  await page
    .locator(".constellation")
    .screenshot({ path: (process.env.SHOTS || "/tmp") + "/orbit.png" });
  await page.getByLabel("Club command").fill("projects");
  await page.getByLabel("Club command").press("Enter");
  await btn("New post").click();
  await page.locator("dialog input[name=title]").fill("My first demo");
  await page.locator("dialog textarea[name=text]").fill("Join our team");
  await btn("Publish").click();
  await visible("My first demo");
  await page.getByRole("link", { name: "My progress" }).click();
  await page.getByLabel("Battle division").selectOption("coding");
  await visible("0 XP");
  await capture("campus-desktop");
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("campus-mobile");
  await page.goto(base + "/events/workshop");
  await visible("4 seats left");
  await btn("Show my QR ticket").click();
  await page.waitForFunction(
    () => document.querySelector(".ticketBox canvas")?.width === 216,
  );
  await capture("ticket-mobile");
  const qr = await page
    .locator(".ticketBox canvas")
    .evaluate((canvas) => canvas.toDataURL());

  await page.getByRole("link", { name: /Event Q&A/ }).click();
  await btn("Ask anonymously").click();
  await page.locator("dialog input[name=title]").fill("When is lunch?");
  await page.locator("dialog textarea").fill("Please confirm");
  await btn("Send for review").click();
  await visible("Awaiting review");
  await capture("questions-mobile");
  user = "staff";
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.goto(base + "/admin/operations");
  await btn("Attendance").click();
  await page.getByLabel("Filter by event").selectOption("workshop");
  await page.evaluate((image) => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas"),
        pic = new Image();
      canvas.width = 640;
      canvas.height = 480;
      pic.src = image;
      await pic.decode();
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 640, 480);
      ctx.drawImage(pic, 104, 24, 432, 432);
      const stream = canvas.captureStream(10);
      setInterval(() => ctx.drawImage(pic, 104, 24, 432, 432), 100);
      return stream;
    };
  }, qr);
  await btn("Scan QR ticket").click();
  await btn("Present · Undo").waitFor();
  assert.equal(tables.attendance.size, 1);
  user = "member";
  add(
    "content",
    {
      kind: "Event",
      body: JSON.stringify({
        date: date(-2),
        end: date(-1),
        title: "Campus workshop",
        text: "Sample event",
      }),
    },
    "workshop",
  );
  await page.goto(base + "/events/workshop");
  await btn("Print or save certificate").waitFor();
  await page.emulateMedia({ media: "print" });
  await visible("Certificate of participation");
  assert.equal(await page.locator(".regBox").isVisible(), false);
  await capture("certificate");
  await page.emulateMedia({ media: "screen" });
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto(base + "/code?match=new");
  await btn("Create a duel").click();
  const ref = new URL(
    await page.getByLabel("Duel invitation").inputValue(),
  ).searchParams.get("match");
  await judge("opponent", { action: "acceptDuel", ref });
  await page
    .getByText("First accepted solution wins.", { exact: true })
    .waitFor({ timeout: 12000 });
  await capture("match-mobile");
  await page.goto(base + "/");
  await btn("Take the quiz").waitFor();
  await capture("home-campus-mobile");
  assert.deepEqual(errors, []);
  console.log("Campus, ticket, duel, quiz, keyboard and reduced motion passed");
} catch (e) {
  console.log(errors, (await page.locator("body").innerText()).slice(-540));
  throw e;
} finally {
  restore();
  await browser.close();
}
