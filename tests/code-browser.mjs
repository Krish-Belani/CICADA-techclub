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
page.setDefaultTimeout(22000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const { account, add, tables, run, judge, restore } = fixture();
let user = "staff";
const network = global.fetch;
global.fetch = (url, o) =>
  url.startsWith("https://ce.judge0.com")
    ? Response.json(
        o.body
          ? { token: "00000000-0000-0000-0000-000000000000" }
          : {
              status: { id: 3 },
              time: "0.017",
              memory: 3400,
              stdout: Buffer.from("0").toString("base64"),
            },
      )
    : network(url, o);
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
  if (path === "/functions/judge/executions")
    return ok({
      responseBody: JSON.stringify(
        await judge(user, JSON.parse(req.postDataJSON().body)),
      ),
    });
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
  await page.goto(base + "/code");
  await visible("My progress");
  await capture("library");
  await page.getByLabel("Difficulty").selectOption("Hard");
  assert.equal(await page.locator("a.rowC").count(), 2);
  await btn("Reset filters").click();
  await page.getByLabel("Search problems").fill("handshakes");
  await page.locator("a.rowC").click();
  await page.locator(".monaco-editor .view-lines").first().waitFor();
  await capture("workspace");
  await page.getByLabel("Language", { exact: true }).selectOption("cpp");
  await page
    .locator(".view-lines")
    .getByText(/include/)
    .first()
    .waitFor();
  await page.getByLabel("Language", { exact: true }).selectOption("python");
  await page.locator(".view-lines").getByText(/def/).first().waitFor();
  await page.locator(".view-lines").first().click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("#LocalDraft");
  await page.reload();
  await page
    .locator(".view-lines")
    .getByText(/LocalDraft/)
    .first()
    .waitFor();
  await btn("Run").click();
  await visible("Wrong answer");
  await btn("Submit").click();
  await page.getByText(/0 \/ 12 passed/).waitFor();
  await btn("Submissions").click();
  await page.locator("summary").first().waitFor();
  await btn("Discuss").click();
  await page.getByLabel("Comment").fill("Try counting pairs.");
  await btn("Post comment").click();
  await visible("Try counting pairs.");
  await page.setViewportSize({ width: 390, height: 844 });
  await capture("codePhone");
  await page.goto(base + "/code");
  await visible("My progress");
  await capture("libraryPhone");
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.getByLabel("Host competitions").click();
  await btn("New competition").click();
  for (const [label, value] of Object.entries({
    Title: "Test round",
    Rules: "Solo",
    "Problem title": "Sum",
    "Problem statement": "Add two integers.",
    "Sample input": "1 2",
    "Sample output": "3",
    "Private test input": "4 6",
    "Private expected output": "10",
  }))
    await page.getByLabel(label, { exact: true }).fill(value);
  await btn("Save draft").click();
  await btn("Publish schedule").click();
  await page.getByText(/Host desk · scheduled/i).waitFor();
  await capture("host");
  const ref = new URL(page.url()).searchParams.get("contest");
  page.once("dialog", (d) => d.accept());
  await btn("Start now").click();
  await btn("Pause").waitFor();
  user = "participant";
  await page.goto(base + "/code?contest=" + ref);
  await btn("Register").click();
  await visible("Registered ✓");
  await capture("round");
  await page.getByRole("link", { name: /A. Sum/ }).click();
  await page.locator(".monaco-editor .view-lines").first().waitFor();
  await btn("Submit").click();
  await visible("Wrong answer");
  assert.deepEqual(errors, []);
  console.log(
    "PASS · code, Monaco drafts, execution UI, discussion, mobile, host creation, live registration and submission using simulated services",
  );
} catch (e) {
  console.log(errors, (await page.locator("body").innerText()).slice(0, 750));
  throw e;
} finally {
  restore();
  await browser.close();
}
