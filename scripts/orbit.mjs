// Rebuild the two original orbit layers with node scripts/orbit.mjs.
// Visitors download compressed textures instead of computing noise on the main thread.
import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
  args: ["--no-sandbox", "--disable-gpu"],
});
try {
  const page = await browser.newPage();
  const layers = await page.evaluate(() => {
    function randomSource(seed) {
      return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
    }

    function glow(ctx, x, y, radius, rgb, strength) {
      const color = ctx.createRadialGradient(x, y, 0, x, y, radius);
      color.addColorStop(0, `rgba(${rgb},${strength})`);
      color.addColorStop(0.32, `rgba(${rgb},${strength * 0.35})`);
      color.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = color;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    function sky(ctx) {
      const rand = randomSource(1357);
      ctx.translate(800, 670);
      ctx.rotate(-0.44);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 62; i++) {
        const x = (rand() - 0.5) * 1440;
        glow(
          ctx,
          x,
          (rand() - 0.5) * 300,
          60 + rand() * 240,
          x > 90 && x < 380 ? "255,104,39" : "32,106,168",
          0.035 + rand() * 0.05,
        );
      }
      for (let i = 0; i < 2200; i++) {
        const x = rand() * 1700 - 850,
          y = (rand() - 0.5) * (i < 1000 ? 1450 : rand() * 510);
        const size = rand() ** 5 * 1.6 + 0.44;
        ctx.fillStyle = `rgba(183,221,255,${rand() * 0.7 + 0.12})`;
        ctx.fillRect(x, y, size, size);
        if (i % 62 === 0) {
          glow(ctx, x, y, 11 + size * 3, "92,162,255", 0.68);
          ctx.fillStyle = "#ccecff";
          ctx.fillRect(x - 2, y - 2, 4, 4);
          if (i % 186 === 0) {
            ctx.fillStyle = "#b6ddff90";
            ctx.fillRect(x - 10, y - 0.4, 20, 0.8);
            ctx.fillRect(x - 0.4, y - 10, 0.8, 20);
          }
        }
      }
    }

    // A seeded noise field wrapped around a sphere gives its cloud bands depth
    // at the horizon, without downloading textures or creating a WebGL context.
    function globe(ctx) {
      const rand = randomSource(262);
      const grid = Float32Array.from({ length: 65536 }, () => rand() - 0.5);
      const smooth = (t) => t * t * (3 - 2 * t);
      function noise(x, y) {
        const a = Math.floor(x),
          b = Math.floor(y),
          i = (a + b * 139) & 65535;
        const u = smooth(x - a),
          v = smooth(y - b);
        return (
          (grid[i] * (1 - u) + grid[(i + 1) & 65535] * u) * (1 - v) +
          (grid[(i + 139) & 65535] * (1 - u) + grid[(i + 140) & 65535] * u) * v
        );
      }
      function clouds(x, y) {
        let amplitude = 0.66,
          value = 0;
        for (let i = 0; i < 7; i++) {
          value += noise(x, y) * amplitude;
          const u = x * 1.76 - y * 1.04;
          y = x * 1.04 + y * 1.76;
          x = u;
          amplitude *= 0.57;
        }
        return value;
      }
      const radius = 204,
        image = ctx.getImageData(296, 296, radius * 2, radius * 2),
        pixels = image.data;
      for (let j = 0; j < radius * 2; j++) {
        for (let i = 0; i < radius * 2; i++) {
          const x = (i + 0.5 - radius) / radius,
            y = (j + 0.5 - radius) / radius,
            r2 = x * x + y * y;
          if (r2 > 1) continue;
          const z = Math.sqrt(1 - r2);
          const lat = Math.asin(y),
            lon = Math.atan2(x, z);
          const wind = clouds(lon * 2.4, lat * 3.8);
          const cloud = clouds(lon * 3 + wind * 1.9, lat * 11 + wind * 4);
          const grain = 0.64 + cloud * 0.7 + wind * 0.42 + rand() * 0.07;
          const sun = x * 0.7 - y * 0.714;
          const warmth = Math.max(0, sun - z * 0.38);
          const rim = Math.exp(-z * 7.5);
          const light =
            warmth ** 2 * grain + Math.max(0, sun + 0.13) * rim * 1.7;
          const blue =
            (0.38 + Math.max(0, -sun) * 0.64) *
              (0.65 + wind + cloud) *
              (0.9 - z * 0.66) +
            rim * 0.7;
          const spot = (j * radius * 2 + i) * 4;
          pixels[spot] = 2 + blue * 16 + light * 356;
          pixels[spot + 1] = 10 + blue * 68 + light * 119 + light ** 3 * 14;
          pixels[spot + 2] = 24 + blue * 119 + light * 36 + light ** 3 * 14;
          pixels[spot + 3] = 255;
        }
      }
      ctx.putImageData(image, 296, 296);
    }
    function planet(ctx) {
      const rand = randomSource(651);
      ctx.translate(500, 500);
      glow(ctx, 40, -20, 490, "35,123,208", 0.6);
      glow(ctx, 136, -130, 297, "255,82,21", 0.65);
      glow(ctx, 145, -144, 136, "255,136,42", 1);
      function rings(front) {
        ctx.save();
        ctx.rotate(-0.32);
        ctx.scale(1, 0.225);
        const start = front ? 0 : Math.PI;
        for (let i = 0; i < 430; i++) {
          const radius = 247 + rand() * 212;
          const bright =
            (radius > 293 && radius < 338) ||
            (radius > 352 && radius < 373) ||
            (radius > 404 && radius < 412);
          ctx.lineWidth = 0.6 + rand() * 1.4;
          ctx.strokeStyle = `rgba(${radius < 355 ? "255,155,87" : "164,210,255"},${rand() * (bright ? 0.43 : 0.055)})`;
          ctx.beginPath();
          ctx.arc(0, 0, radius, start, start + Math.PI);
          ctx.stroke();
        }
        for (let i = 0; i < 2700; i++) {
          const angle = start + rand() * Math.PI,
            radius = 240 + Math.pow(rand(), 1.5) * 223;
          ctx.fillStyle = `rgba(255,216,174,${rand() * 0.78})`;
          ctx.fillRect(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius + rand() * 22 - 11,
            rand() * 2.5,
            rand() * 8,
          );
        }
        ctx.restore();
      }
      rings(false);
      globe(ctx);
      const rim = ctx.createLinearGradient(-140, 140, 140, -140);
      rim.addColorStop(0, "#72c5ff55");
      rim.addColorStop(0.55, "#ffa26966");
      rim.addColorStop(1, "#ffdfab");
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 203.8, 0, 2 * Math.PI);
      ctx.stroke();
      rings(true);
      ctx.globalCompositeOperation = "lighter";
      glow(ctx, 152, -135, 78, "255,102,51", 0.9);
      glow(ctx, 152, -135, 26, "255,193,115", 0.93);
      ctx.scale(1, 0.034);
      glow(ctx, 152, -135 / 0.034, 105, "255,151,80", 0.46);
    }

    function draw(width, height, render) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { alpha: render !== sky });
      render(ctx);
      return canvas.toDataURL().split(",")[1];
    }
    return {
      stars: draw(1600, 1340, sky),
      planet: draw(1000, 1000, planet),
    };
  });
  for (const [key, value] of Object.entries(layers))
    await sharp(Buffer.from(value, "base64"))
      .resize(key === "planet" ? 840 : 1600)
      .webp({
        quality: key === "planet" ? 89 : 84,
        alphaQuality: 46,
        effort: 5,
      })
      .toFile("public/orbit-" + key + ".webp");
} finally {
  await browser.close();
}
