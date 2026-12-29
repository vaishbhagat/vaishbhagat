// Draws every profile card twice (light and dark) into profile/cards/ and writes README.md.
// Cards are plain SVG with CSS keyframes only: no JavaScript, no hover, no outside files.
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as SI from 'simple-icons';
import subsetFont from 'subset-font';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const CARDS = path.join(HERE, 'cards');
const CFG = JSON.parse(await readFile(path.join(HERE, 'config.json'), 'utf8'));
const DATA_FILE = path.join(HERE, 'data', 'github.json');

const realData = existsSync(DATA_FILE) ? JSON.parse(await readFile(DATA_FILE, 'utf8')) : null;
const SAMPLE = !(realData && realData.source === 'github');
const DATA = SAMPLE ? makeSample() : realData;

const FONT_DIR = path.join(ROOT, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');
const FONT_REG = await readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2'));
const FONT_BOLD = await readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2'));

// ---------- helpers ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f = (n) => Number(n).toFixed(2).replace(/\.?0+$/, '');
const fmt = (n) => Number(n).toLocaleString('en-US');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Text is collected per card so the font can be cut down to exactly the letters used.
let TXT = '';
const tx = (s) => {
  TXT += s;
  return esc(s);
};
const text = (x, y, s, attrs = '') => `<text x="${f(x)}" y="${f(y)}" ${attrs}>${tx(s)}</text>`;
const rect = (x, y, w, h, fill, extra = '') =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${extra}/>`;

async function fontCss(chars) {
  const set = [...new Set((chars + ' ').split(''))].join('');
  const reg = Buffer.from(await subsetFont(FONT_REG, set, { targetFormat: 'woff2' })).toString('base64');
  const bold = Buffer.from(await subsetFont(FONT_BOLD, set, { targetFormat: 'woff2' })).toString('base64');
  return (
    `@font-face{font-family:'JBM';font-weight:400;src:url(data:font/woff2;base64,${reg}) format('woff2')}` +
    `@font-face{font-family:'JBM';font-weight:700;src:url(data:font/woff2;base64,${bold}) format('woff2')}`
  );
}

// Animation rules. Every animated item is drawn in its finished state by default and the
// keyframes run the build, hold, clear loop (12 seconds). With reduced motion, animations stop.
const CSS_ANIM = `
text{font-family:'JBM',monospace}
.p{transform-box:fill-box;transform-origin:center;animation:pop 12s linear infinite both;animation-delay:var(--d,0s)}
.f{transform-box:fill-box;transform-origin:center;animation:flip 12s linear infinite both;animation-delay:var(--d,0s)}
.q{animation:slide 12s linear infinite both;animation-delay:var(--d,0s)}
.g{animation:drop 12s linear infinite both;animation-delay:var(--d,0s)}
.draw{stroke-dasharray:100;stroke-dashoffset:0;animation:draw 12s linear infinite both}
.shine{animation:shine 12s linear infinite both}
@keyframes pop{0%{opacity:0;transform:scale(.2)}4%,72%{opacity:1;transform:scale(1)}80%,100%{opacity:0;transform:scale(.2)}}
@keyframes slide{0%{opacity:0;transform:translateY(12px)}6%,72%{opacity:1;transform:none}80%,100%{opacity:0;transform:translateY(12px)}}
@keyframes flip{0%{opacity:0;transform:perspective(500px) rotateX(90deg)}8%,72%{opacity:1;transform:perspective(500px) rotateX(0)}80%,100%{opacity:0;transform:perspective(500px) rotateX(90deg)}}
@keyframes drop{0%{opacity:0;transform:translateY(-220px)}10%,72%{opacity:1;transform:none}80%,100%{opacity:0;transform:translateY(-40px)}}
@keyframes draw{0%{stroke-dashoffset:100}40%,72%{stroke-dashoffset:0}80%,100%{stroke-dashoffset:100}}
@keyframes shine{0%,28%{opacity:0;transform:translateX(0)}30%{opacity:1}50%{opacity:1;transform:translateX(930px)}52%,100%{opacity:0;transform:translateX(930px)}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
`;

// ---------- themes ----------
const LANG_COLORS = {
  light: ['#1f6feb', '#7cc4ff', '#0b3d91', '#4a90c2', '#8aa3bf', '#bcd7f5', '#2c4a7a'],
  dark: ['#5aa9f0', '#c2e2ff', '#2f7be0', '#3d7fb0', '#9fb3cc', '#dbeaff', '#6b8fbf'],
};

const THEMES = {
  light: {
    bg: '#f4f8ff',
    panel: '#ffffff',
    bar: '#e8f1ff',
    line: '#c4d8f2',
    text: '#0b2a5c',
    muted: '#4f6f9e',
    accent: '#1f6feb',
    accent2: '#3b82d9',
    lit: '#0b2f6b',
    hi: '#081f4a',
    empty: '#e3edfb',
    tile: '#f0f6ff',
    shine: '#ffffff',
    photo: ['#0b2f6b', '#15478f', '#1f62c2', '#3a86e0', '#6aaef0', '#8ec6f5', '#b5dafa'],
    levels: ['#bcd8fb', '#7fb6f0', '#3f8ae6', '#1c5bbf'],
  },
  dark: {
    bg: '#0a1426',
    panel: '#0f1d35',
    bar: '#14284a',
    line: '#213f6b',
    text: '#e3efff',
    muted: '#8aa8d6',
    accent: '#5aa9f0',
    accent2: '#2f7be0',
    lit: '#c2e2ff',
    hi: '#e3f2ff',
    empty: '#14294d',
    tile: '#12233f',
    shine: '#ffffff',
    photo: ['#0a1f45', '#12346e', '#1d4f9a', '#2f6fcc', '#4f97e8', '#7ebdf5', '#c2e2ff'],
    levels: ['#1d4a86', '#2f6fcc', '#4f97e8', '#7ebdf5'],
  },
};

// ---------- logos (simple-icons, drawn in the accent colour) ----------
const ICONS = new Map(Object.values(SI).filter((x) => x && x.slug && x.path).map((x) => [x.slug, x]));

function logo(slug, x, y, size, color) {
  const ic = ICONS.get(slug);
  if (!ic) {
    // No logo in simple-icons: draw a simple line icon instead.
    const r = size / 2;
    return (
      `<g fill="none" stroke="${color}" stroke-width="${f(Math.max(1.5, size / 14))}" stroke-linecap="round">` +
      `<circle cx="${f(x + r)}" cy="${f(y + r)}" r="${f(r * 0.72)}"/>` +
      `<path d="M${f(x + r * 0.35)} ${f(y + r)} H${f(x + r * 1.65)}"/></g>`
    );
  }
  return `<path transform="translate(${f(x)} ${f(y)}) scale(${(size / 24).toFixed(4)})" fill="${color}" d="${ic.path}"/>`;
}

// ---------- sample data (used until the workflow fetches real numbers) ----------
function makeSample() {
  const rng = mulberry32(7);
  const end = new Date();
  end.setUTCHours(0, 0, 0, 0);
  const calendar = [];
  for (let i = 364; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - i);
    calendar.push({ date: d.toISOString().slice(0, 10), count: rng() < 0.22 ? 0 : Math.floor(rng() * 11) });
  }
  return {
    source: 'sample',
    totals: { commits: 1240, prs: 34, issues: 12, stars: 27, repos: 18 },
    languages: [
      { name: 'JavaScript', size: 380 },
      { name: 'Python', size: 270 },
      { name: 'HTML', size: 120 },
      { name: 'CSS', size: 80 },
      { name: 'C++', size: 60 },
      { name: 'Jupyter Notebook', size: 50 },
      { name: 'Other', size: 40 },
    ],
    calendar,
  };
}

// ---------- computed values ----------
function streakStats(cal) {
  let best = { len: 0, end: -1 };
  let run = 0;
  cal.forEach((d, i) => {
    if (d.count > 0) {
      run++;
      if (run > best.len) best = { len: run, end: i };
    } else run = 0;
  });
  const longest = best.len
    ? { len: best.len, start: best.end - best.len + 1, end: best.end }
    : { len: 0, start: -1, end: -1 };

  let i = cal.length - 1;
  if (i >= 0 && cal[i].count === 0) i--; // today may not have activity yet
  const curEnd = i;
  while (i >= 0 && cal[i].count > 0) i--;
  const cur = curEnd >= 0 ? { len: curEnd - i, start: i + 1, end: curEnd } : { len: 0, start: -1, end: -1 };
  return { longest, cur };
}

function dateLabel(s) {
  return new Date(`${s}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function squareCounts(items, total = 100) {
  // Largest-remainder method so the 100 squares add up exactly.
  const sum = items.reduce((a, b) => a + b.size, 0) || 1;
  const raw = items.map((it) => ({ ...it, exact: (it.size / sum) * total }));
  const counts = raw.map((r) => Math.floor(r.exact));
  let left = total - counts.reduce((a, b) => a + b, 0);
  raw
    .map((r, i) => ({ i, frac: r.exact - Math.floor(r.exact) }))
    .sort((a, b) => b.frac - a.frac)
    .forEach(({ i }) => {
      if (left > 0) {
        counts[i]++;
        left--;
      }
    });
  return counts;
}

// ---------- photo: face crop, 40x40, seven blue shades ----------
async function photoLevels() {
  const avatar = path.join(HERE, 'avatar.jpg');
  const meta = await sharp(avatar).metadata();
  // The crop is centred on the face. Adjust these numbers if the framing changes.
  const size = Math.round(Math.min(meta.width, meta.height) * 0.62);
  const left = Math.max(0, Math.min(meta.width - size, Math.round(meta.width * 0.59 - size / 2)));
  const top = Math.max(0, Math.min(meta.height - size, Math.round(meta.height * 0.37 - size / 2)));
  const data = await sharp(avatar)
    .extract({ left, top, width: size, height: size })
    .grayscale()
    .normalise()
    .resize(40, 40, { kernel: 'lanczos3' })
    .sharpen({ sigma: 1.2, m1: 1.2, m2: 2.5 }) // local contrast: glasses and smile stay clear
    .raw()
    .toBuffer();

  const inside = [];
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      const dx = (x - 19.5) / 18.5;
      const dy = (y - 19.5) / 19.5;
      if (dx * dx + dy * dy <= 1) inside.push(data[y * 40 + x]);
    }
  inside.sort((a, b) => a - b);
  const lo = inside[Math.floor(inside.length * 0.02)];
  const hi = inside[Math.floor(inside.length * 0.98)];

  const levels = new Array(1600).fill(-1);
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      const dx = (x - 19.5) / 18.5;
      const dy = (y - 19.5) / 19.5;
      if (dx * dx + dy * dy > 1) continue;
      const v = Math.min(1, Math.max(0, (data[y * 40 + x] - lo) / Math.max(1, hi - lo)));
      levels[y * 40 + x] = Math.min(6, Math.floor(Math.pow(v, 0.9) * 7));
    }
  return levels;
}

// ---------- 5x7 pixel font for the header name ----------
const GLYPH = {
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
};

// ---------- cards ----------
// Each card returns { w, h, alt, inner }.

function headerCard(th, levels) {
  let s = rect(1, 1, 1278, 418, th.panel, `rx="18" stroke="${th.line}" stroke-width="2"`);

  // Photo as squares. Outside the face ellipse the squares stay empty.
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      const px = 40 + x * 9.5;
      const py = 20 + y * 9.5;
      const L = levels[y * 40 + x];
      if (L < 0) {
        s += `<rect x="${f(px)}" y="${f(py)}" width="8.4" height="8.4" rx="1.8" fill="${th.empty}"/>`;
      } else {
        const d = (0.3 + 1.6 * ((x + y) / 78)).toFixed(2);
        s += `<rect class="p" style="--d:${d}s" x="${f(px)}" y="${f(py)}" width="8.4" height="8.4" rx="1.8" fill="${th.photo[L]}"/>`;
      }
    }

  // Name: a contribution-style grid that lights up letter by letter.
  const NX = 480;
  const NY = 64;
  const P = 15;
  const S = 12.5;
  const COLS = 53;
  const ROWS = 7;
  const lit = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
  [...CFG.headerName].forEach((ch, k) => {
    const bm = GLYPH[ch];
    if (!bm) return;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (bm[r][c] === '1') lit[r][k * 6 + c] = true;
  });
  const rng = mulberry32(2026);
  // Background graph stays pale, so the finished name reads clearly on top of it.
  const shades = [0, 0, 0, 0, 0, 1, 1, 2];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const lv = shades[Math.floor(rng() * shades.length)];
      const fill = lv === 0 ? th.empty : th.levels[lv - 1];
      s += `<rect x="${f(NX + c * P)}" y="${f(NY + r * P)}" width="${S}" height="${S}" rx="2.5" fill="${fill}"/>`;
    }
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (lit[r][c]) {
        const d = (0.5 + 1.1 * (c / (COLS - 1))).toFixed(2);
        s += `<rect class="p" style="--d:${d}s" x="${f(NX + c * P)}" y="${f(NY + r * P)}" width="${S}" height="${S}" rx="2.5" fill="${th.lit}"/>`;
      }
  s +=
    `<defs><clipPath id="nc"><rect x="${NX}" y="${NY}" width="${COLS * P}" height="${ROWS * P}"/></clipPath>` +
    `<linearGradient id="sg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${th.shine}" stop-opacity="0"/>` +
    `<stop offset=".5" stop-color="${th.shine}" stop-opacity=".6"/><stop offset="1" stop-color="${th.shine}" stop-opacity="0"/></linearGradient></defs>`;
  s += `<g clip-path="url(#nc)"><rect class="shine" x="${NX - 160}" y="${NY - 6}" width="160" height="${ROWS * P + 12}" fill="url(#sg)" opacity="0"/></g>`;

  s += text(NX, 236, CFG.roles, `font-size="20" font-weight="700" fill="${th.text}"`);
  s += text(NX, 272, CFG.location, `font-size="18" fill="${th.muted}"`);
  s += text(NX, 318, `@${CFG.username}`, `font-size="16" fill="${th.accent}"`);
  return { w: 1280, h: 420, alt: `${CFG.name}, ${CFG.roles}, ${CFG.location}`, inner: s };
}

function aboutCard(th) {
  const W = 1280;
  const H = 440;
  let s = rect(24, 20, 1232, H - 40, th.panel, `rx="14" stroke="${th.line}" stroke-width="2"`);
  s += rect(24, 20, 1232, 40, th.bar, `rx="14"`);
  s += `<circle cx="50" cy="40" r="6" fill="${th.accent}"/><circle cx="70" cy="40" r="6" fill="${th.accent2}"/><circle cx="90" cy="40" r="6" fill="${th.line}"/>`;
  s += text(118, 45, '$ git log --graph --oneline --decorate', `font-size="15" fill="${th.muted}"`);

  const items = CFG.about;
  const gx = 64;
  const y0 = 104;
  const step = 46;
  const yLast = y0 + (items.length - 1) * step;
  s += `<path class="draw" pathLength="100" d="M${gx} ${y0} L${gx} ${yLast}" stroke="${th.accent}" stroke-width="3" fill="none"/>`;
  items.forEach((it, i) => {
    const y = y0 + i * step;
    const hash = createHash('sha1').update(it.text + it.when).digest('hex').slice(0, 7);
    const head = i === 0 ? `<tspan dx="14" fill="${th.accent}" font-weight="700">${tx('(HEAD -> main)')}</tspan>` : '';
    const d = (i * 0.7).toFixed(2);
    s += `<g class="q" style="--d:${d}s">`;
    s += `<circle cx="${gx}" cy="${y}" r="7" fill="${i === 0 ? th.accent : th.bar}" stroke="${th.accent}" stroke-width="2"/>`;
    s +=
      `<text x="96" y="${y + 6}" font-size="16" fill="${th.text}">` +
      `<tspan fill="${th.accent2}">${tx(hash)}</tspan>` +
      head +
      `<tspan dx="14">${tx(it.text)}</tspan></text>`;
    s += text(1200, y + 6, it.when, `font-size="15" fill="${th.muted}" text-anchor="end"`);
    s += `</g>`;
  });
  return {
    w: W,
    h: H,
    alt: `Git log of my milestones: ${items.map((x) => x.text).join('; ')}`,
    inner: s,
  };
}

function stackCard(th) {
  const W = 1280;
  const H = 400;
  let s = rect(1, 1, W - 2, H - 2, th.panel, `rx="18" stroke="${th.line}" stroke-width="2"`);
  s += text(52, 56, 'Stack', `font-size="24" font-weight="700" fill="${th.text}"`);
  s += text(52, 80, 'Tools I reach for', `font-size="15" fill="${th.muted}"`);
  const size = 140;
  const gap = 8;
  const x0 = (W - (8 * size + 7 * gap)) / 2;
  CFG.stack.forEach((t, i) => {
    const col = i % 8;
    const row = Math.floor(i / 8);
    const x = x0 + col * (size + gap);
    const y = 100 + row * (size + gap);
    const d = (i * 0.12).toFixed(2);
    s += `<g class="f" style="--d:${d}s">`;
    s += rect(x, y, size, size, th.tile, `rx="14" stroke="${th.line}" stroke-width="2"`);
    s += logo(t.icon, x + size / 2 - 24, y + 24, 48, th.accent);
    s += text(x + size / 2, y + 120, t.name, `font-size="16" font-weight="700" fill="${th.text}" text-anchor="middle"`);
    s += `</g>`;
  });
  return { w: W, h: H, alt: `Tech stack: ${CFG.stack.map((t) => t.name).join(', ')}`, inner: s };
}

function statsCard(th) {
  const W = 630;
  const H = 300;
  const t = DATA.totals;
  const items = [
    { k: 'commits', v: t.commits },
    { k: 'PRs', v: t.prs },
    { k: 'issues', v: t.issues },
    { k: 'stars', v: t.stars },
    { k: 'repos', v: t.repos },
  ];
  let s = rect(1, 1, W - 2, H - 2, th.panel, `rx="16" stroke="${th.line}" stroke-width="2"`);
  s += text(30, 40, 'Stats', `font-size="22" font-weight="700" fill="${th.text}"`);
  const slot = (W - 60) / items.length;
  const base = 250;
  items.forEach((it, i) => {
    const cx = 30 + slot * (i + 0.5);
    // Log scale, so small numbers still show as at least one block.
    const n = Math.min(10, Math.max(1, Math.round(Math.log10(it.v + 1) * 3)));
    for (let j = 0; j < n; j++) {
      const y = base - (j + 1) * 20;
      const d = (i * 0.3 + j * 0.12).toFixed(2);
      s += `<rect class="g" style="--d:${d}s" x="${f(cx - 22)}" y="${f(y)}" width="44" height="16" rx="3" fill="${th.levels[Math.min(3, j % 4)]}"/>`;
    }
    const top = base - n * 20;
    s += `<text class="q" style="--d:${(i * 0.3 + n * 0.12 + 0.2).toFixed(2)}s" x="${f(cx)}" y="${f(top - 8)}" font-size="18" font-weight="700" fill="${th.text}" text-anchor="middle">${tx(fmt(it.v))}</text>`;
    s += text(cx, 276, it.k, `font-size="15" fill="${th.muted}" text-anchor="middle"`);
  });
  if (SAMPLE) s += text(W - 24, 40, 'sample data', `font-size="12" fill="${th.muted}" text-anchor="end"`);
  return { w: W, h: H, alt: `Stats: ${fmt(t.commits)} commits, ${t.prs} pull requests, ${t.issues} issues, ${t.stars} stars, ${t.repos} repositories`, inner: s };
}

function languagesCard(th) {
  const W = 630;
  const H = 300;
  const langs = DATA.languages;
  const top = langs.slice(0, 6);
  const rest = langs.slice(6).reduce((a, b) => a + b.size, 0);
  const items = rest > 0 ? [...top, { name: 'Other', size: rest }] : top;
  const counts = squareCounts(items);
  const pcts = items.map((it, i) => ({ ...it, pct: counts[i] }));

  let s = rect(1, 1, W - 2, H - 2, th.panel, `rx="16" stroke="${th.line}" stroke-width="2"`);
  s += text(30, 40, 'Languages', `font-size="22" font-weight="700" fill="${th.text}"`);
  const palette = LANG_COLORS[th === THEMES.dark ? 'dark' : 'light'];
  const owner = [];
  pcts.forEach((it, i) => {
    for (let c = 0; c < it.pct; c++) owner.push(i);
  });
  for (let k = 0; k < 100; k++) {
    const r = Math.floor(k / 10);
    const c = k % 10;
    const idx = owner[k] ?? 0;
    const d = (k * 0.018).toFixed(3);
    s += `<rect class="p" style="--d:${d}s" x="${36 + c * 20}" y="${64 + r * 20}" width="16" height="16" rx="3" fill="${palette[idx % palette.length]}"/>`;
  }
  pcts.forEach((it, i) => {
    const y = 84 + i * 32;
    const d = (1.2 + i * 0.15).toFixed(2);
    const pct = ((it.size / langs.reduce((a, b) => a + b.size, 0)) * 100).toFixed(1);
    s += `<g class="q" style="--d:${d}s">`;
    s += rect(300, y - 12, 14, 14, palette[i % palette.length], `rx="3"`);
    s += text(324, y, it.name, `font-size="16" fill="${th.text}"`);
    s += text(606, y, `${pct}%`, `font-size="16" font-weight="700" fill="${th.muted}" text-anchor="end"`);
    s += `</g>`;
  });
  if (SAMPLE) s += text(W - 24, 40, 'sample data', `font-size="12" fill="${th.muted}" text-anchor="end"`);
  return { w: W, h: H, alt: `Most used languages: ${pcts.map((p) => `${p.name} ${p.pct}%`).join(', ')}`, inner: s };
}

function streakCard(th) {
  const W = 1280;
  const H = 344;
  const cal = DATA.calendar;
  const { longest, cur } = streakStats(cal);
  const total = cal.reduce((a, b) => a + b.count, 0);

  const nonzero = cal.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  const q = (p) => nonzero[Math.floor(nonzero.length * p)] ?? 0;
  const q1 = q(0.25), q2 = q(0.5), q3 = q(0.75);
  const level = (c) => (c === 0 ? 0 : c <= q1 ? 1 : c <= q2 ? 2 : c <= q3 ? 3 : 4);

  let s = rect(1, 1, W - 2, H - 2, th.panel, `rx="16" stroke="${th.line}" stroke-width="2"`);
  const X0 = 40;
  const Y0 = 70;
  const P = 16;
  const S = 13;
  const offset = new Date(`${cal[0].date}T00:00:00Z`).getUTCDay();
  let lastMonth = -1;
  cal.forEach((d, i) => {
    const dt = new Date(`${d.date}T00:00:00Z`);
    const wd = dt.getUTCDay();
    const col = Math.floor((i + offset) / 7);
    const x = X0 + col * P;
    const y = Y0 + wd * P;
    const lv = level(d.count);
    const fill = lv === 0 ? th.empty : th.levels[lv - 1];
    s += `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="2.5" fill="${fill}"/>`;
    const month = dt.getUTCMonth();
    if (month !== lastMonth && dt.getUTCDate() <= 7) {
      lastMonth = month;
      s += text(x, Y0 - 14, dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), `font-size="12" fill="${th.muted}"`);
    }
  });

  // Longest streak lights up one day at a time.
  if (longest.len > 0) {
    const span = 7.2;
    for (let k = 0; k < longest.len; k++) {
      const i = longest.start + k;
      const dt = new Date(`${cal[i].date}T00:00:00Z`);
      const col = Math.floor((i + offset) / 7);
      const wd = dt.getUTCDay();
      const d = (0.4 + (k * span) / longest.len).toFixed(2);
      s += `<rect class="p" style="--d:${d}s" x="${X0 + col * P}" y="${Y0 + wd * P}" width="${S}" height="${S}" rx="2.5" fill="${th.hi}"/>`;
    }
  }

  const col = 930;
  const blocks = [
    { label: 'Total contributions', num: fmt(total), sub: cal.length ? `${dateLabel(cal[0].date)} to ${dateLabel(cal[cal.length - 1].date)}` : '' },
    {
      label: 'Current streak',
      num: `${cur.len} days`,
      sub: cur.len ? `${dateLabel(cal[cur.start].date)} to ${dateLabel(cal[cur.end].date)}` : 'No active streak right now',
    },
    {
      label: 'Longest streak',
      num: `${longest.len} days`,
      sub: longest.len ? `${dateLabel(cal[longest.start].date)} to ${dateLabel(cal[longest.end].date)}` : '',
    },
  ];
  blocks.forEach((b, k) => {
    const base = 70 + k * 92;
    s += `<g class="q" style="--d:${(1.4 + k * 0.3).toFixed(2)}s">`;
    s += text(col, base, b.label, `font-size="15" fill="${th.muted}"`);
    s += text(col, base + 42, b.num, `font-size="36" font-weight="700" fill="${th.accent}"`);
    s += text(col, base + 66, b.sub, `font-size="14" fill="${th.text}"`);
    s += `</g>`;
  });

  // Legend
  s += text(X0, H - 22, 'Less', `font-size="12" fill="${th.muted}"`);
  [th.empty, ...th.levels].forEach((c, k) => {
    s += `<rect x="${X0 + 40 + k * 18}" y="${H - 34}" width="13" height="13" rx="2.5" fill="${c}"/>`;
  });
  s += text(X0 + 40 + 5 * 18 + 6, H - 22, 'More', `font-size="12" fill="${th.muted}"`);
  if (SAMPLE) s += text(W - 24, 40, 'sample data', `font-size="12" fill="${th.muted}" text-anchor="end"`);

  return {
    w: W,
    h: H,
    alt: `Contribution graph: ${fmt(total)} contributions, current streak ${cur.len} days, longest streak ${longest.len} days`,
    inner: s,
  };
}

function projectsHeadingCard(th) {
  let s = rect(1, 1, 1278, 94, th.panel, `rx="16" stroke="${th.line}" stroke-width="2"`);
  s += rect(24, 24, 6, 46, th.accent, `rx="3" class="p" style="--d:0.1s"`);
  s += text(46, 52, 'Projects', `font-size="28" font-weight="700" fill="${th.text}"`);
  s += text(46, 78, 'Selected work, newest first', `font-size="15" fill="${th.muted}"`);
  return { w: 1280, h: 96, alt: 'Projects heading', inner: s };
}

function projectCard(th, p, i) {
  const W = 630;
  const H = 200;
  const palette = LANG_COLORS[th === THEMES.dark ? 'dark' : 'light'];
  const langIdx = p.language ? ['JavaScript', 'Python'].indexOf(p.language) : -1;
  const dot = palette[langIdx >= 0 ? langIdx : 6];
  const d = (i * 0.25).toFixed(2);

  // Wrap the description to about 54 characters per line, at most two lines.
  const words = p.description.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 54) {
      lines.push(cur.trim());
      cur = w;
    } else cur = `${cur} ${w}`;
  }
  if (cur.trim()) lines.push(cur.trim());
  const shown = lines.slice(0, 2);

  let s = `<g class="q" style="--d:${d}s">`;
  s += rect(1, 1, W - 2, H - 2, th.panel, `rx="14" stroke="${th.line}" stroke-width="2"`);
  s += rect(0, 16, 5, H - 32, th.accent, `rx="2"`);
  s += text(26, 42, p.name, `font-size="18" font-weight="700" fill="${th.accent}"`);
  shown.forEach((ln, k) => {
    s += text(26, 72 + k * 22, ln, `font-size="14" fill="${th.text}"`);
  });
  if (p.language) {
    s += `<circle cx="32" cy="150" r="6" fill="${dot}"/>`;
    s += text(46, 155, p.language, `font-size="14" fill="${th.muted}"`);
  }
  let x = 26;
  for (const tag of p.tags) {
    const w = tag.length * 8.2 + 22;
    s += rect(x, 168, w, 24, th.bar, `rx="12" stroke="${th.line}"`);
    s += text(x + 11, 185, tag, `font-size="13" fill="${th.accent}"`);
    x += w + 8;
  }
  s += `</g>`;
  return {
    w: W,
    h: H,
    alt: `Project ${p.name}: ${p.description}${p.language ? ` Written in ${p.language}.` : ''}`,
    inner: s,
  };
}

function linkCard(th, link, i) {
  const W = 300;
  const H = 84;
  const d = (i * 0.2).toFixed(2);
  let s = `<g class="q" style="--d:${d}s">`;
  s += rect(1, 1, W - 2, H - 2, th.panel, `rx="16" stroke="${th.line}" stroke-width="2"`);
  s += logo(link.icon, 46, 24, 36, th.accent);
  s += text(100, 50, link.label, `font-size="20" font-weight="700" fill="${th.text}"`);
  s += `</g>`;
  return { w: W, h: H, alt: link.label, inner: s };
}

function footerCard(th) {
  const W = 1280;
  const H = 160;
  let s = rect(1, 1, W - 2, H - 2, th.panel, `rx="16" stroke="${th.line}" stroke-width="2"`);
  s += text(40, 50, '$', `font-size="22" font-weight="700" fill="${th.accent}"`);
  s += text(64, 50, 'git push origin main', `font-size="22" font-weight="700" fill="${th.text}"`);
  const n = 40;
  for (let k = 0; k < n; k++) {
    const x = 40 + k * 30;
    const d = (0.2 + k * 0.05).toFixed(2);
    const fill = th.levels[Math.min(3, Math.floor((k / n) * 4))];
    s += `<rect class="p" style="--d:${d}s" x="${x}" y="84" width="22" height="22" rx="4" fill="${fill}"/>`;
  }
  s += `<g class="q" style="--d:2.4s">${text(40, 136, 'Everything pushed. Thanks for stopping by.', `font-size="16" fill="${th.muted}"`)}</g>`;
  return { w: W, h: H, alt: 'Footer: git push origin main', inner: s };
}

// ---------- assemble and write ----------
async function writeCard(name, theme, fn) {
  TXT = '';
  const th = THEMES[theme];
  const { w, h, alt, inner } = await fn(th, theme);
  const font = await fontCss(TXT);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(alt)}">` +
    `<style>${font}${CSS_ANIM}</style>${inner}</svg>\n`;
  await writeFile(path.join(CARDS, `${name}-${theme}.svg`), svg);
}

async function main() {
  await rm(CARDS, { recursive: true, force: true });
  await mkdir(CARDS, { recursive: true });
  const levels = await photoLevels();

  const cardList = [
    ['header', (th) => headerCard(th, levels)],
    ['about', (th) => aboutCard(th)],
    ['stack', (th) => stackCard(th)],
    ['stats', (th) => statsCard(th)],
    ['languages', (th) => languagesCard(th)],
    ['streak', (th) => streakCard(th)],
    ['projects-heading', (th) => projectsHeadingCard(th)],
    ...CFG.projects.map((p, i) => [`project-${i + 1}`, (th) => projectCard(th, p, i)]),
    ...CFG.links.map((l, i) => [`link-${i + 1}`, (th) => linkCard(th, l, i)]),
    ['footer', (th) => footerCard(th)],
  ];

  const linkItems = [...CFG.links];
  if (CFG.email) linkItems.push({ label: 'Email', url: `mailto:${CFG.email}`, icon: 'gmail' });

  for (const [name, fn] of cardList) {
    for (const theme of ['light', 'dark']) await writeCard(name, theme, fn);
  }
  // The email button is rendered only when the email is set in config.json.
  if (CFG.email) {
    const i = CFG.links.length;
    await writeCard(`link-${i + 1}`, 'light', (th) => linkCard(th, linkItems[i], i));
    await writeCard(`link-${i + 1}`, 'dark', (th) => linkCard(th, linkItems[i], i));
  }

  await writeFile(path.join(ROOT, 'README.md'), readme(linkItems));
  console.log(`Rendered ${cardList.length * 2 + (CFG.email ? 2 : 0)} cards. Data source: ${SAMPLE ? 'sample' : 'GitHub'}.`);
}

// ---------- README ----------
function img(name, alt, attrs = '', href = '') {
  const pic =
    `<picture>` +
    `<source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg">` +
    `<img alt="${esc(alt)}" src="profile/cards/${name}-light.svg" ${attrs}>` +
    `</picture>`;
  return href ? `<a href="${esc(href)}">${pic}</a>` : pic;
}

function readme(linkItems) {
  const P = CFG.projects;
  const projAlt = (p) => `Project ${p.name}: ${p.description}`;
  const links = linkItems;
  return `<!-- Generated by profile/render.mjs. Edit profile/config.json, then run the workflow. -->

<div align="center">

${img('header', `${CFG.name}, ${CFG.roles}, ${CFG.location}`, 'width="100%"')}

${img('about', 'Git log of my milestones', 'width="100%"')}

${img('stack', `Tech stack: ${CFG.stack.map((t) => t.name).join(', ')}`, 'width="100%"')}

<p align="center">
${img('stats', 'Stats: commits, pull requests, issues, stars and repositories', 'width="49%"')}
${img('languages', 'Most used languages, by share of code', 'width="49%"')}
</p>

${img('streak', 'Contribution graph with current and longest streak', 'width="100%"')}

${img('projects-heading', 'Projects', 'width="100%"')}

<p align="center">
${img('project-1', projAlt(P[0]), 'width="49%"', P[0].url)}
${img('project-2', projAlt(P[1]), 'width="49%"', P[1].url)}
</p>

<p align="center">
${img('project-3', projAlt(P[2]), 'width="49%"', P[2].url)}
${img('project-4', projAlt(P[3]), 'width="49%"', P[3].url)}
</p>

<p align="center">
${links.map((l, i) => img(`link-${i + 1}`, l.label, 'width="23%"', l.url)).join('\n')}
</p>

${img('footer', 'Footer: git push origin main', 'width="100%"')}

</div>
`;
}

await main();
