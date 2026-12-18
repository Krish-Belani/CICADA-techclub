import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({
  ignoreHTTPSErrors: true,
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
  hasTouch: true,
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const press = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const check = async (count) => {
  await p.locator(".lesson>summary").press("Enter");
  const actions = p.getByRole("button", { name: /Show me in the game/ });
  await actions.first().waitFor();
  assert.equal(await actions.count(), count);
  for (let i = 0; i < count; i++) {
    const action = actions.nth(i);
    await action.press("Enter");
    await p.locator("#live-panel:focus").waitFor({ timeout: 5000 });
    if (i === 6 && count === 8) {
      await press("Try to cheat · 20 ms");
      await p.getByText(/Server · Rejected/).waitFor();
    }
    await p.getByRole("button", { name: /Back to lesson/ }).press("Enter");
    assert.ok(await action.evaluate((el) => el === document.activeElement));
  }
  await press("Glossary");
  await p.getByLabel("Search glossary").first().fill("Input");
  await p.keyboard.press("Escape");
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  );
  console.log(count + " overlays passed");
};
try {
  await p.goto(
    (process.env.BASE || "http://localhost:3211") + "/divisions/game-dev",
    { waitUntil: "domcontentloaded" },
  );
  await p.getByText("Start duel").waitFor({ timeout: 45000 });
  await p.waitForTimeout(700);
  await p.screenshot({ path: "../arc-mobile.png" });
  await press("Start duel");
  await p.keyboard.down("w");
  await p.waitForTimeout(450);
  await p.keyboard.up("w");
  await p.keyboard.press("Escape");
  await p.getByText("Paused", { exact: true }).waitFor();
  await check(12);
  await press("Active");
  await p.getByText(/Correct. Only the active/).waitFor();
  await press("F1 Lights Out");
  await p.screenshot({ path: "../arc-lights.png" });
  await p.getByText("Start run").press("Space");
  await p.getByText("Launch", { exact: true }).press("Space");
  await p.getByText("False start").waitFor();
  await press("Try again");
  await p.getByText("GO!", { exact: true }).waitFor();
  await p.getByText("Launch", { exact: true }).press("Space");
  await p.getByText("Try again").waitFor();
  await check(8);
  assert.deepEqual(errors, []);
  console.log("Arcade mobile, reduced motion and keyboard passed");
} finally {
  await browser.close();
}
