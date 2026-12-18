import { chromium } from "playwright";
import { fixture } from "./member-fixture.mjs";
import assert from "node:assert/strict";
const url =
  (process.env.BASE || "http://localhost:3211") + "/divisions/game-dev";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const f = fixture();
async function player(uid) {
  const p = await browser.newPage({
    ignoreHTTPSErrors: true,
    viewport: { width: 1400, height: 990 },
  });
  p.on("pageerror", (e) => console.error(e.message));
  p.on("console", (e) => {
    if (e.type() === "error") console.error(e.text().slice(0, 160));
  });
  await p.route("https://sgp.cloud.appwrite.io/**", async (route) => {
    const req = route.request();
    if (req.method() !== "POST") return route.fulfill({ json: {} });
    const body = JSON.parse(req.postDataJSON().body);
    const result = await f.run(uid, body.action, body);
    console.log(uid, body.op, result.error || "ok");
    await route.fulfill({
      json: { responseBody: JSON.stringify(result), responseStatusCode: 200 },
    });
  });
  await p.goto(url, { waitUntil: "domcontentloaded" });
  await p.getByText("Start duel").waitFor({ timeout: 45000 });
  return p;
}
try {
  const a = await player("member");
  await a.waitForTimeout(1000);
  await a.screenshot({ path: "../arena.png" });
  const press = (p, name) =>
    p.getByRole("button", { name, exact: true }).click();
  await press(a, "Online");
  await press(a, "Create room");
  const b = await player("reader");
  await press(b, "Online");
  const code = await a.locator(".roomCode").innerText({ timeout: 16000 });
  await b.getByLabel("Room code").fill(code);
  await press(b, "Join room");
  await a
    .getByText("Start duel")
    .waitFor({ timeout: 34000 })
    .catch(async (e) => {
      console.log(
        await a.locator(".lobby").innerText(),
        await b.locator(".lobby").innerText(),
      );
      throw e;
    });
  await press(b, "Spear");
  await a.locator(".life").last().getByText(/Spear/).waitFor({ timeout: 7000 });
  await press(a, "Start duel");
  await b.getByText("Pause", { exact: true }).count();
  await b.locator(".armory").waitFor({ state: "detached", timeout: 9000 });
  await b.keyboard.down("w");
  await b.waitForTimeout(1500);
  await b.keyboard.up("w");
  for (let i = 0; i < 3; i++) {
    await b.keyboard.down("f");
    await b.waitForTimeout(180);
    await b.keyboard.up("f");
    await b.waitForTimeout(550);
  }
  await a.screenshot({ path: "../duel.png" });
  const health = async (p) =>
    +(await p.locator(".life strong").first().innerText());
  console.log("hp", await health(a), await health(b));
  assert.ok((await health(a)) < 100);
  assert.equal(await health(a), await health(b));
  await press(b, "Leave room");
  await a.getByText(/disconnected/).waitFor({ timeout: 15000 });
  console.log("Room passed");
} finally {
  f.restore();
  await browser.close();
}
