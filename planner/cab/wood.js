/* Wood, drawn on a canvas: the 3D view's stained cabinets, butcher block and the
   finish swatches all come from here, so a swatch looks like the cabinet it names.
   The grain runs down the canvas (v). Kinds: oak (flat sawn, cathedral arches and
   open pores), rift (straight, tight), maple (fine, quiet), walnut (dark, wavy
   figure), block (butcher block strips). Everything is low contrast on purpose:
   a stained door reads as one color with grain in it, not as stripes. */

const hex = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const css = ([r, g, b], a = 1) => `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const lighten = (c, k) => c.map((v) => Math.min(255, v * k));
/* Draw at x and again one tile over, so a mark near an edge wraps. */
const wrapX = (W, draw) => { for (const ox of [-W, 0, W]) draw(ox); };

const KIND = {
  //        grain lines, their strength, arches per tile, arch strength, pores, waviness
  oak: { lines: 170, a: 0.26, arches: 3, archA: 0.55, pores: 3200, wave: 1 },
  rift: { lines: 280, a: 0.22, arches: 0, archA: 0, pores: 2600, wave: 0.25 },
  maple: { lines: 120, a: 0.14, arches: 1, archA: 0.2, pores: 0, wave: 0.6 },
  walnut: { lines: 150, a: 0.26, arches: 2, archA: 0.45, pores: 1200, wave: 1.6 },
  block: { lines: 100, a: 0.14, arches: 0, archA: 0, pores: 0, wave: 0.4 },
};

/* g: a 2D context W × H; c: { color, grain, wood, knots }; r: a seeded random. */
export function paintWood(g, W, H, c, r) {
  const K = KIND[c.wood] || KIND.oak, base = hex(c.color), dark = hex(c.grain), px = W / 12; // the tile is 12" across
  g.globalAlpha = 1; g.fillStyle = css(base); g.fillRect(0, 0, W, H);

  // butcher block: strips 1 1/2" wide, each a little lighter or darker, with a thin glue line
  if (c.wood === 'block') {
    const n = 8, sw = W / n;
    for (let i = 0; i < n; i++) { g.fillStyle = css(lighten(base, 0.9 + r() * 0.2)); g.fillRect(i * sw, 0, sw, H); g.fillStyle = css(dark, 0.35); g.fillRect(i * sw, 0, Math.max(1, px * 0.03), H); }
  }

  // tone: a few very soft, wide bands so the board isn't flat, never a stripe
  for (let i = 0; i < 7; i++) {
    const x = r() * W, bw = W * (0.15 + r() * 0.35), tone = r() < 0.5 ? dark : lighten(base, 1.12);
    wrapX(W, (ox) => {
      const gr = g.createLinearGradient(ox + x - bw / 2, 0, ox + x + bw / 2, 0);
      gr.addColorStop(0, css(tone, 0)); gr.addColorStop(0.5, css(tone, 0.07 + r() * 0.05)); gr.addColorStop(1, css(tone, 0));
      g.fillStyle = gr; g.fillRect(ox + x - bw / 2, 0, bw, H);
    });
  }
  // and down the length, a slow drift in color
  for (let i = 0; i < 4; i++) {
    const y = r() * H, bh = H * (0.2 + r() * 0.3), tone = r() < 0.5 ? dark : lighten(base, 1.1);
    const gr = g.createLinearGradient(0, y - bh / 2, 0, y + bh / 2);
    gr.addColorStop(0, css(tone, 0)); gr.addColorStop(0.5, css(tone, 0.05)); gr.addColorStop(1, css(tone, 0));
    g.fillStyle = gr; g.fillRect(0, y - bh / 2, W, bh);
  }

  const lineCol = mix(base, dark, 0.75);
  const wavy = (x0, amp, y) => x0 + amp * Math.sin((y / H) * 6.283 * 2 + x0) + amp * 0.4 * Math.sin((y / H) * 6.283 * 7 + x0 * 3);
  // the straight grain: many fine lines, nearly parallel
  for (let i = 0; i < K.lines; i++) {
    const x0 = c.wood === 'rift' ? ((i + r() * 0.6) / K.lines) * W : r() * W, amp = px * 0.08 * K.wave * (0.5 + r());
    g.strokeStyle = css(lineCol, K.a * (0.35 + r() * 0.9)); g.lineWidth = Math.max(0.6, px * (0.012 + r() * 0.03));
    wrapX(W, (ox) => { g.beginPath(); for (let y = 0; y <= H; y += 6) { const x = ox + wavy(x0, amp, y); if (y) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); });
  }

  // cathedral arches: the growth rings of a flat-sawn board, nested and pointing along it
  for (let a = 0; a < K.arches; a++) {
    const cx = W * (0.25 + 0.5 * r()), tip = r() * H, rings = 6 + Math.floor(r() * 5);
    const gap = px * (0.16 + r() * 0.12), taper = px * (5 + r() * 6), len = H * (0.35 + r() * 0.2);
    for (let j = 1; j <= rings; j++) {
      const half = j * gap, t0 = tip + j * px * (0.9 + r() * 0.5), N = 36;
      const wOf = (dd) => half * Math.min(1, Math.sqrt(dd / taper)) + Math.sin(dd / (px * 3) + j) * px * 0.04 * K.wave;
      const pts = [];
      for (let k = N; k >= 0; k--) { const dd = len * (k / N) ** 2; pts.push([cx - wOf(dd), t0 + dd]); }
      for (let k = 1; k <= N; k++) { const dd = len * (k / N) ** 2; pts.push([cx + wOf(dd), t0 + dd]); }
      g.strokeStyle = css(lineCol, K.archA * (0.5 + r() * 0.7)); g.lineWidth = Math.max(0.7, px * (0.02 + r() * 0.035));
      for (const oy of [-H, 0, H]) wrapX(W, (ox) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(ox + x, oy + y) : g.moveTo(ox + x, oy + y))); g.stroke(); });
    }
  }

  // open pores (oak, walnut): short dark dashes along the grain
  g.fillStyle = css(mix(base, dark, 0.9), 0.16);
  for (let i = 0; i < K.pores; i++) { const w = Math.max(0.6, px * 0.02), h = px * (0.06 + r() * 0.18); g.globalAlpha = 0.4 + r() * 0.6; g.fillRect(r() * W, r() * H, w, h); }
  g.globalAlpha = 1;

  // knots (rustic alder): small, dark, with rings bending round them
  if (c.knots) for (let i = 0; i < 2; i++) {
    const x = r() * W, y = r() * H, kr = px * (0.12 + r() * 0.15);
    for (let k = 6; k >= 1; k--) { g.strokeStyle = css(lineCol, 0.12); g.lineWidth = Math.max(0.7, px * 0.02); g.beginPath(); g.ellipse(x, y, kr + k * px * 0.1, (kr + k * px * 0.1) * 2.4, 0, 0, 6.283); g.stroke(); }
    g.fillStyle = css(mix(dark, [20, 12, 8], 0.4), 0.8); g.beginPath(); g.ellipse(x, y, kr, kr * 1.3, 0, 0, 6.283); g.fill();
  }

  // soften it all a touch, the way a finish coat does
  if ('filter' in g) {
    const cv = g.canvas, tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
    const t = tmp.getContext('2d'); t.drawImage(cv, 0, 0);
    g.save(); g.filter = `blur(${Math.max(0.4, px * 0.012)}px)`; g.drawImage(tmp, 0, 0); g.restore();
  }
}

/* A small square of the wood, for a swatch: a data URL, drawn once per finish. */
const swatchCache = new Map();
export function woodSwatch(c, size = 96) {
  const key = `${c.color}|${c.grain}|${c.wood}|${c.knots ? 1 : 0}|${size}`;
  if (swatchCache.has(key)) return swatchCache.get(key);
  let url = '';
  try {
    // paint a 12" × 12" piece so the grain is at the cabinet's scale, shown at swatch size
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    let s = 1234567; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    paintWood(cv.getContext('2d'), 256, 256, c, r);
    const out = document.createElement('canvas'); out.width = size; out.height = size;
    out.getContext('2d').drawImage(cv, 0, 0, 256, 256, 0, 0, size, size);
    url = out.toDataURL('image/jpeg', 0.85);
  } catch { url = ''; }
  swatchCache.set(key, url);
  return url;
}
