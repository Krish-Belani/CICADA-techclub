import { chromium } from "playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
const page = await browser.newPage({
  viewport: { width: 1250, height: 900 },
  reducedMotion: "reduce",
});
const base = process.env.BASE_URL || "http://localhost:3221";
const capture = async (name) => {
  if (process.env.SHOTS)
    await page.screenshot({ path: process.env.SHOTS + "/" + name + ".png" });
};
let logged = false,
  verified = false,
  profile = { values: { bio: "Older bio" }, visibility: {}, photo: "" };
const actions = [];
page.setDefaultTimeout(10000);
page.on("pageerror", (e) => console.log(e.message));
await page.routeWebSocket(/appwrite.io/, () => {});
await page.route("https://sgp.cloud.appwrite.io/**", async (route) => {
  const r = route.request(),
    url = new URL(r.url()),
    path = url.pathname.replace("/v1", "");
  const headers = {
    "access-control-allow-origin": new URL(base).origin,
    "access-control-allow-credentials": "true",
    "access-control-allow-headers":
      r.headers()["access-control-request-headers"] || "*",
    "access-control-allow-methods": "GET,POST,PUT,OPTIONS,DELETE",
  };
  const ok = (json, status = 200) => route.fulfill({ status, json, headers });
  if (r.method() === "OPTIONS") return ok({});
  if (path === "/account")
    return logged
      ? ok({
          $id: "qa",
          name: "Learner",
          email: "learner@iimsambalpur.ac.in",
          emailVerification: verified,
          status: true,
        })
      : ok({ message: "Session required" }, 401);
  if (path === "/account/sessions/email") {
    logged = true;
    return ok({});
  }
  if (path === "/account/verifications/email/otp") {
    if (r.method() === "PUT") verified = true;
    return ok({});
  }
  if (path.includes("/rows")) return ok({ total: 0, rows: [] });
  if (path === "/functions/api/executions") {
    const input = JSON.parse(r.postDataJSON().body);
    actions.push(input.action);
    if (!verified) return ok({ message: "Not verified" }, 403);
    if (input.action === "profile") profile = input;
    const reply = {
      access: { verified: true, admin: true },
      activity: {
        rows: [
          {
            $id: "a",
            kind: "Submission",
            ref: "practice",
            body: JSON.stringify({ title: "Team handshakes", passed: 12 }),
            $createdAt: new Date().toISOString(),
          },
        ],
      },
      profileProgress: { completed: 1, total: 12 },
      chatState: { counts: {} },
      myProfile: profile,
      profile: { ok: true },
    }[input.action];
    return ok({ responseBody: JSON.stringify(reply) });
  }
  console.log("Unhandled test route", path);
  return ok({ message: "Unknown" }, 404);
});
const btn = (name) => page.getByRole("button", { name, exact: true }).first();
try {
  await page.goto(base);
  await page.waitForTimeout(700);
  await btn("Student Login").click();
  await page.getByLabel("Institute email").fill("learner@example.com");
  await page.getByLabel("Password").fill("testpassword");
  await btn("Sign in").click();
  await page.locator("dialog").getByRole("alert").waitFor();
  assert(!logged);
  await page.getByLabel("Institute email").fill("learner@IIMSAMBALPUR.AC.IN");
  await btn("Sign in").click();
  await page.getByLabel("Verification code").fill("123456");
  assert.equal(actions.length, 0);
  await btn("Verify and continue").click();
  await btn("My profile").click();
  await page.locator("#field-fullName").fill("Demo student");
  assert.equal(await page.locator("#field-bio").inputValue(), "Older bio");
  assert.equal(
    await page.getByLabel("Roll number visibility").inputValue(),
    "private",
  );
  await page.getByLabel("Skills visibility").selectOption("members");
  await page.getByLabel("Full name visibility").selectOption("public");
  await page.locator("input[type=file]").setInputFiles("public/emergence.webp");
  await btn("Apply crop").click();
  await capture("profile");
  await btn("Save profile").click();
  await page.getByText("Profile and privacy settings saved.").waitFor();
  assert.equal(profile.visibility.fullName, "public");
  const m = await sharp(Buffer.from(profile.photo, "base64")).metadata();
  assert.deepEqual([m.width, m.height, m.format], [512, 512, "webp"]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("dialog").evaluate((el) => (el.scrollTop = 0));
  await capture("mobile");
  assert(
    await page
      .locator("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  await btn("Activity").click();
  await page.getByText("Team handshakes solved").waitFor();
  assert.equal(await page.locator(".heat button").count(), 112);
  await capture("heat");
  await btn("Details").click();
  await btn("Remove").click();
  await btn("Save profile").click();
  await page.getByText("Profile and privacy settings saved.").waitFor();
  assert.equal(profile.clearPhoto, true);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("dialog").isVisible(), false);
  console.log(
    "PASS · simulated Appwrite verification, admin navigation, profile, privacy, crop, removal, activity, keyboard and mobile",
  );
} catch (e) {
  console.log(
    await page
      .locator("dialog")
      .innerText()
      .catch(() => ""),
  );
  throw e;
} finally {
  await browser.close();
}
