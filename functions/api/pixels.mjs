// Rasterise a 256-unit stroke pad into a packed 16 x 16 binary image.
export function pixels(lines) {
  const cells = new Uint8Array(64);
  for (const line of lines) {
    for (let j = 0; j < line.length; j += 2) {
      const x = line[j],
        y = line[j + 1],
        dx = (line[j + 2] ?? x) - x,
        dy = (line[j + 3] ?? y) - y,
        n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 5));
      for (let i = 0; i <= n; i++) {
        const k =
          Math.floor((x + (dx * i) / n) / 16) +
          16 * Math.floor((y + (dy * i) / n) / 16);
        cells[k >> 2] |= 1 << (k % 4);
      }
    }
  }
  return Array.from(cells, (x) => x.toString(16)).join("");
}
