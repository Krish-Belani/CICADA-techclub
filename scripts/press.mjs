// Regenerate the one-page press brief and downloadable identity files.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import sharp from "sharp";
const dir = "public/press";
await mkdir(dir, { recursive: true });
const mark = await readFile("public/mark.svg", "utf8");
const logotype = mark.trim();
const club = "https://cicada-iim-sambalpur.vercel.app";
const font = await readFile(
  "node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2",
  "base64",
);
const image = (
  await sharp("public/emergence.webp")
    .resize({ width: 940 })
    .jpeg({ quality: 88 })
    .toBuffer()
).toString("base64");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>CICADA | Club overview</title>
<style>
@font-face{font-family:Space;src:url(data:font/woff2;base64,${font});font-weight:300 700}
@page{size:A4;margin:0}
*{box-sizing:border-box}
body{margin:0;color:#031526;background:#f1f9fa;font:16px/1.42 Space;print-color-adjust:exact}
header{padding:31px 54px;background:#031526;color:#f1f9fa;position:relative;isolation:isolate;height:292px;overflow:hidden}
header img{position:absolute;width:440px;top:0;right:-8px;mask-image:radial-gradient(ellipse closest-side,#000 60%,transparent 100%);z-index:-1}
header svg{width:59px;display:block}
h1{font-size:78px;letter-spacing:-.06em;line-height:1;margin:24px 0 14px}
header p{font-size:23px;line-height:1.35;margin:0}
small{font:600 13px/1.5 monospace;color:#a13b13;letter-spacing:.14em;text-transform:uppercase}
main{padding:32px 54px 0}
h2{font:600 36px/1.1 Space;letter-spacing:-.04em;margin:10px 0 14px}
main p{margin:0 0 28px}
section{border-top:1px solid #b9c8d1;display:grid;grid-template-columns:157px 1fr;gap:15px;padding:17px 0}
section p{margin:0}
h3{margin:0;font-size:20px;letter-spacing:-.025em}
footer{margin:9px 54px;border-top:4px solid #ff733e;padding-top:22px}
a{color:#063a5d;text-decoration:underline}
footer div{margin-top:10px;display:flex;justify-content:space-between;font-size:15px}
</style></head><body>
<header><img src="data:image/jpeg;base64,${image}" alt="">${logotype}<h1>CICADA</h1><p>Technology &amp; AI Club<br>IIM Sambalpur</p></header>
<main><small>Club overview</small><h2>Technology through student projects</h2>
<p>CICADA is the student-led Technology &amp; AI Club at the Indian Institute of Management Sambalpur. We help management students understand how technology works by building projects, solving coding problems and exploring AI together.</p>
<section><h3>What we do</h3><p>Members practise programming in CICADA Code, find teammates for hackathons and propose workshops. Student organisers coordinate event logistics and share outcomes with the club.</p></section>
<section><h3>Who we reach</h3><p>Our community brings together IIM Sambalpur students interested in technology and management. Students can contribute as participants, project teammates or volunteers.</p></section>
<section><h3>Work with us</h3><p>We welcome proposals for technical workshops, mentoring and industry challenges. Share a topic, the intended audience and the kind of support you can offer.</p></section>
<section><h3>Media use</h3><p>Credit the club as “CICADA, Technology &amp; AI Club at IIM Sambalpur”. The brand kit includes club artwork only. Use of institute marks requires separate approval.</p></section></main>
<footer><small>Club links</small><div><a href="${club}/divisions/pr">Press &amp; brand materials</a><a href="${club}/divisions/logistics">Event calendar</a><a href="${club}/code">CICADA Code</a></div></footer>
</body></html>`;
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: dir + "/cicada-overview.pdf",
    preferCSSPageSize: true,
    printBackground: true,
    tagged: true,
  });
} finally {
  await browser.close();
}
await writeFile(dir + "/cicada.svg", mark);
await sharp(Buffer.from(mark), { density: 1200 })
  .resize({ width: 1600 })
  .png()
  .toFile(dir + "/cicada.png");
await writeFile(
  dir + "/brand-guide.txt",
  `CICADA
Technology & AI Club at IIM Sambalpur

Use the included CICADA symbol at its original proportions.
Keep clear space around the wings. Choose a contrasting background.
Club artwork conveys no institute endorsement or permission to use institute marks.

Sunset orange   #FF733E
Deep sea blue   #031526
Foam white      #F1F9FA

The original SVG uses #FF723E. Preserve its original fill.
Display type    Space Grotesk
Body type       Manrope
Labels          IBM Plex Mono

Club site       ${club}/
Media page      ${club}/divisions/pr
`,
);
execFileSync(
  "zip",
  [
    "-q",
    "-j",
    "cicada-brand.zip",
    "cicada.svg",
    "cicada.png",
    "brand-guide.txt",
  ],
  { cwd: dir },
);
execFileSync(
  "zip",
  [
    "-q",
    "-j",
    "cicada-press.zip",
    "cicada.svg",
    "cicada.png",
    "brand-guide.txt",
    "cicada-overview.pdf",
  ],
  { cwd: dir },
);
