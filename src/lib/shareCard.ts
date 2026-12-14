// The share card (owner 2026-12-14: "can we display a card that they can copy?"): a PNG made in the browser
// for one moment, shown in the moment popup, copied, saved or attached to the X post.
// Drawn on a canvas, not with next/og: next/og can't read WebP, and all of Soltopia's art is WebP. The canvas
// also works offline in the store app and adds nothing to the Cloudflare Worker.
// 1200x675 (16:9): X shows a single attached 16:9 image uncropped on phones and on desktop.
// Brand colours only (purple, mint, sun and their tints) plus the logo's own gold coin art; no navy, no black
// outlines, no blur.

export const CARD_W = 1200;
export const CARD_H = 675;
/** The big gold coin with the wave from the Soltopia logo 67 (the splash uses the same cut-out). */
const SUN_COIN = "/brand/splash2/coin0.webp";
/** The logo's small flying coins (owner 2026-12-14: "make multiple coins"): file, centre x, centre y, width.
 *  Placed clear of the text column, the stats, the top-right medal and the characters' faces. */
const FLYING: [string, number, number, number][] = [
  ["/brand/splash2/coin1.webp", 700, 128, 112],
  ["/brand/splash2/coin2.webp", 840, 46, 74],
  ["/brand/splash2/coin3.webp", 372, 64, 52],
  ["/brand/splash2/coin4.webp", 676, 296, 62],
  ["/brand/splash2/coin5.webp", 1158, 300, 76],
  ["/brand/splash2/coin6.webp", 1166, 470, 62],
];

const C = {
  purple: "#9945ff",
  deep: "#6b23c9",
  soft: "#efe3ff",
  mint: "#14f195",
  sun: "#ffd23f",
  sunSoft: "#fff4cc",
  cream: "#fffaf0",
  white: "#ffffff",
};

export type CardStat = { value: string; label: string };
export type CardInput = {
  eyebrow: string;
  title: string;
  line: string;
  /** The player's character (flat 2D, 2:3, transparent). */
  player: string | null;
  /** Sollie celebrating. */
  sollie: string | null;
  /** Small round art for the moment (badge, world, opponent, new islander); null = none. */
  medal: string | null;
  logo: string;
  name: string;
  /** Up to three real numbers from the save. */
  stats: CardStat[];
  /** The game's address, without https://. */
  host: string;
};

function load(src: string | null): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => res(null);
    img.src = src;
  });
}

/** The game's own fonts (next/font names) and heading weight, read from the play UI's CSS variables. */
function fonts() {
  const css = getComputedStyle(document.querySelector(".play") ?? document.documentElement);
  const pick = (v: string, fallback: string) => css.getPropertyValue(v).trim() || fallback;
  const body = pick("--f-body", "system-ui, sans-serif");
  return { head: pick("--f-head", body), weight: pick("--fw-head", "900"), body };
}

/** Splits text into lines no wider than `max` (at the context's current font). */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** `text`, cut with "…" so it fits `max` at the context's current font. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** Draws `img` to fit a box by height, its bottom on `bottom`, centred on `cx`. */
function stand(ctx: CanvasRenderingContext2D, img: HTMLImageElement, cx: number, bottom: number, h: number) {
  const w = (img.naturalWidth / img.naturalHeight) * h;
  ctx.drawImage(img, cx - w / 2, bottom - h, w, h);
}

export async function drawCard(input: CardInput): Promise<Blob> {
  const f = fonts();
  const [player, sollie, medal, logo, coin] = await Promise.all([load(input.player), load(input.sollie), load(input.medal), load(input.logo), load(SUN_COIN)]);
  const flying = await Promise.all(FLYING.map(([src]) => load(src)));
  await Promise.all([document.fonts.load(`${f.weight} 64px ${f.head}`), document.fonts.load(`900 24px ${f.body}`), document.fonts.load(`700 24px ${f.body}`)]).catch(() => {});

  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d")!;
  const LEFT = 64;
  const COL = 560;
  const BAND = 585;

  // Ground: purple, the logo's gold wave coin rising behind the characters, a deep purple band along the bottom.
  ctx.fillStyle = C.purple;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  if (coin) {
    // The coin is cut flat along its bottom (in the logo the waves cover it), so it sits on the band like a
    // sun on the sea; the band hides the cut. Drawn smaller than its 762 px source, so it stays crisp.
    const w = 640, h = (coin.naturalHeight / coin.naturalWidth) * w;
    ctx.drawImage(coin, 950 - w / 2, BAND + 6 - h, w, h);
  } else {
    ctx.fillStyle = C.sun;
    ctx.beginPath();
    ctx.arc(960, 330, 250, 0, Math.PI * 2);
    ctx.fill();
  }
  // Flying coins around it, as in the logo. Each is drawn smaller than its source, so it stays crisp.
  flying.forEach((img, i) => {
    if (!img) return;
    const [, cx, cy, w] = FLYING[i];
    const h = (img.naturalHeight / img.naturalWidth) * w;
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
  });
  ctx.fillStyle = C.deep;
  ctx.fillRect(0, BAND, CARD_W, CARD_H - BAND);

  // Footer in the band, kept left of Sollie so nothing hides behind the characters (owner 2026-12-14: the live
  // address ran under Sollie's foot). The address always shows in full: it shrinks on the name's line first,
  // and if it still doesn't fit it gets a line of its own.
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const fy = BAND + (CARD_H - BAND) / 2;
  const sollieLeft = sollie ? 748 - ((sollie.naturalWidth / sollie.naturalHeight) * 300) / 2 : 760;
  const footRoom = sollieLeft - 18 - LEFT;
  ctx.font = `900 28px ${f.body}`;
  const who = fit(ctx, `${input.name} on Soltopia`, footRoom);
  const whoW = ctx.measureText(who).width;
  let one = 0;
  for (let px = 24; px >= 18; px -= 2) {
    ctx.font = `800 ${px}px ${f.body}`;
    if (whoW + 36 + ctx.measureText(input.host).width <= footRoom) {
      one = px;
      break;
    }
  }
  ctx.font = `900 28px ${f.body}`;
  ctx.fillStyle = C.white;
  if (one) {
    ctx.fillText(who, LEFT, fy);
    ctx.fillStyle = C.soft;
    ctx.fillText("·", LEFT + whoW + 14, fy);
    ctx.font = `800 ${one}px ${f.body}`;
    ctx.fillStyle = C.sun;
    ctx.fillText(input.host, LEFT + whoW + 36, fy);
  } else {
    ctx.font = `900 26px ${f.body}`;
    ctx.fillText(fit(ctx, `${input.name} on Soltopia`, footRoom), LEFT, BAND + 28);
    let px = 24;
    for (; px > 14; px -= 1) {
      ctx.font = `800 ${px}px ${f.body}`;
      if (ctx.measureText(input.host).width <= footRoom) break;
    }
    ctx.fillStyle = C.sun;
    ctx.fillText(input.host, LEFT, BAND + 64);
  }

  // Characters: the player, Sollie cheering in front of them.
  if (player) stand(ctx, player, 985, 668, 620);
  if (sollie) stand(ctx, sollie, 748, 660, 300);

  // The moment's own art, as a medal in the top corner.
  if (medal) {
    const cx = 1112, cy = 104, r = 74;
    ctx.fillStyle = C.cream;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = C.soft;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    // Cover the circle; tall art (characters) keeps its top so the face shows.
    const k = Math.max((r * 2) / medal.naturalWidth, (r * 2) / medal.naturalHeight);
    const w = medal.naturalWidth * k, h = medal.naturalHeight * k;
    const tall = medal.naturalHeight > medal.naturalWidth * 1.2;
    ctx.drawImage(medal, cx - w / 2, tall ? cy - r - h * 0.04 : cy - h / 2, w, h);
    ctx.restore();
  }

  // Left column: logo, eyebrow, title, line, stats.
  if (logo) {
    const w = 236;
    ctx.drawImage(logo, LEFT - 14, 28, w, (logo.naturalHeight / logo.naturalWidth) * w);
  }
  let y = 206;
  ctx.textBaseline = "alphabetic";
  ctx.font = `900 22px ${f.body}`;
  ctx.letterSpacing = "2px";
  const eyebrow = input.eyebrow.toUpperCase();
  const ew = ctx.measureText(eyebrow).width + 36;
  ctx.fillStyle = C.mint;
  pill(ctx, LEFT, y, ew, 42, 21);
  ctx.fillStyle = C.deep;
  ctx.fillText(eyebrow, LEFT + 18, y + 29);
  ctx.letterSpacing = "0px";
  y += 42 + 20;

  // The title shrinks until it fits two lines.
  let size = 66;
  let lines: string[] = [];
  for (; size >= 42; size -= 6) {
    ctx.font = `${f.weight} ${size}px ${f.head}`;
    lines = wrap(ctx, input.title, COL);
    if (lines.length <= 2) break;
  }
  lines = lines.slice(0, 3);
  ctx.fillStyle = C.white;
  for (const l of lines) {
    y += size * 1.02;
    ctx.fillText(l, LEFT, y);
  }
  y += 14;
  ctx.font = `700 26px ${f.body}`;
  ctx.fillStyle = C.soft;
  // Two title lines leave room for one line of text (cut with "…"); one title line leaves room for two.
  const room = lines.length >= 2 ? 1 : 2;
  const text = wrap(ctx, input.line, COL);
  text.slice(0, room).forEach((l, i) => {
    y += 32;
    ctx.fillText(i === room - 1 && text.length > room ? `${l.replace(/[.,;:]?$/, "")}…` : l, LEFT, y);
  });

  // Stats: cream tiles, deep purple numbers. Kept above the band.
  const tiles = input.stats.slice(0, 3);
  const th = 92, tw = 172, gap = 14;
  const ty = Math.min(Math.max(y + 24, 440), BAND - th - 20);
  tiles.forEach((s, i) => {
    const x = LEFT + i * (tw + gap);
    ctx.fillStyle = C.cream;
    pill(ctx, x, ty, tw, th, 22);
    ctx.textAlign = "center";
    ctx.fillStyle = C.deep;
    ctx.font = `${f.weight} 40px ${f.head}`;
    ctx.fillText(s.value, x + tw / 2, ty + 50);
    ctx.font = `800 18px ${f.body}`;
    ctx.fillStyle = C.purple;
    ctx.fillText(s.label, x + tw / 2, ty + 76);
    ctx.textAlign = "left";
  });

  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("The card could not be drawn."))), "image/png"));
}
