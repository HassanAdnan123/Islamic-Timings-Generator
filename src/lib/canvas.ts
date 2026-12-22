import type { AsrSchool, PrayerTime, TablePosition, Timetable } from "./types";
import type { Format } from "./formats";
import { PATTERNS, type Pattern, type PatternId } from "./patterns";
import type { Sky } from "./sky";
import { dateKey, formatRange, formatShortDate, formatTime, parseDateKey } from "./dates";

const FAMILY = '"Schibsted Grotesk Variable", system-ui, sans-serif';
const font = (weight: number, size: number) => `${weight} ${size}px ${FAMILY}`;

// Canvas text never waits for web fonts by itself
export const fontsReady = Promise.all(
  [400, 500, 600, 700].map((w) => document.fonts.load(font(w, 20), "0123456789 Fajr"))
).catch(() => undefined);

export interface RenderOptions {
  school: AsrSchool;
  use24hr: boolean;
  highlightToday: boolean;
  pattern: PatternId;
  position: TablePosition;
}

type Ctx = CanvasRenderingContext2D;

export function renderWallpaper(
  canvas: HTMLCanvasElement,
  timetable: Timetable,
  sky: Sky,
  format: Format,
  options: RenderOptions
) {
  // Setting the size also clears the canvas and its state
  canvas.width = format.width;
  canvas.height = format.height;
  const ctx = canvas.getContext("2d")!;

  // Desktops are laid out 1080 units tall and scaled up, so 2K is sharper rather than smaller
  const scale = format.desktop ? format.height / 1080 : 1;
  ctx.scale(scale, scale);
  const w = format.width / scale;
  const h = format.height / scale;

  drawSky(ctx, sky, w, h);
  const pattern = PATTERNS.find((p) => p.id === options.pattern);
  if (pattern?.path) drawPattern(ctx, pattern, sky, format, options.position, w, h, scale);
  drawTimetable(ctx, timetable, sky, format, options, w, h);
}

function drawSky(ctx: Ctx, sky: Sky, w: number, h: number) {
  const a = (sky.angle * Math.PI) / 180;
  const reach = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2;
  const dx = Math.sin(a) * reach;
  const dy = Math.cos(a) * reach;
  const base = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
  sky.stops.forEach((s) => base.addColorStop(s.at, s.color));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const { x, y, radius, inner, outer } = sky.glow;
  const glow = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, radius * Math.max(w, h));
  glow.addColorStop(0, inner);
  glow.addColorStop(0.45, inner.replace(/[\d.]+\)$/, (v) => `${parseFloat(v) * 0.32})`));
  glow.addColorStop(1, outer);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // A trace of grain hides the banding that smooth gradients show on large screens
  ctx.fillStyle = ctx.createPattern(grainTile(), "repeat")!;
  ctx.fillRect(0, 0, w, h);
}

let grain: HTMLCanvasElement | null = null;

function grainTile(): HTMLCanvasElement {
  if (grain) return grain;
  grain = document.createElement("canvas");
  grain.width = grain.height = 256;
  const ctx = grain.getContext("2d")!;
  const image = ctx.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data.fill(Math.random() < 0.5 ? 0 : 255, i, i + 3);
    image.data[i + 3] = Math.random() * 6;
  }
  ctx.putImageData(image, 0, 0);
  return grain;
}

// The pattern fades out toward the timetable so it never competes with the numbers.
function drawPattern(
  ctx: Ctx,
  pattern: Pattern,
  sky: Sky,
  format: Format,
  position: TablePosition,
  w: number,
  h: number,
  scale: number
) {
  const layer = document.createElement("canvas");
  layer.width = format.width;
  layer.height = format.height;
  const p = layer.getContext("2d")!;
  p.scale(scale, scale);

  // One combined path, so lines shared by neighbouring tiles aren't drawn twice as bright
  const size = (format.desktop ? 160 : 180) / 100;
  const tileW = pattern.width * size;
  const tileH = pattern.height * size;
  const tile = new Path2D(pattern.path);
  const tiling = new Path2D();
  for (let y = -tileH / 2; y < h; y += tileH) {
    for (let x = w / 2 - Math.ceil(w / 2 / tileW + 0.5) * tileW + tileW / 2; x < w; x += tileW) {
      tiling.addPath(tile, new DOMMatrix([size, 0, 0, size, x, y]));
    }
  }
  p.strokeStyle = sky.pattern;
  p.lineWidth = format.desktop ? 1.5 : 2;
  p.lineJoin = "round";
  p.stroke(tiling);

  const fade = !format.desktop
    ? p.createLinearGradient(0, 0, 0, h * 0.46)
    : position === "left"
      ? p.createLinearGradient(w, 0, w * 0.4, h * 0.5)
      : position === "right"
        ? p.createLinearGradient(0, 0, w * 0.6, h * 0.5)
        : p.createLinearGradient(0, 0, 0, h * 0.7);
  fade.addColorStop(0, "#000");
  fade.addColorStop(1, "transparent");
  p.globalCompositeOperation = "destination-in";
  p.fillStyle = fade;
  p.fillRect(0, 0, w, h);

  ctx.drawImage(layer, 0, 0, w, h);
}

interface Column {
  label: string;
  note?: string;
  morning: boolean;
  time: (day: PrayerTime) => string;
}

function columnsFor(school: AsrSchool): Column[] {
  const shafii: Column = { label: "Asr", note: "Shafi\u2019i", morning: false, time: (d) => d.asr };
  const hanafi: Column = { label: "Asr", note: "Hanafi", morning: false, time: (d) => d.asrHanafi };
  return [
    { label: "Fajr", morning: true, time: (d) => d.fajr },
    { label: "Sunrise", morning: true, time: (d) => d.sunrise },
    { label: "Dhuhr", morning: false, time: (d) => d.dhuhr },
    ...(school === "both" ? [shafii, hanafi] : [school === "hanafi" ? hanafi : shafii]),
    { label: "Maghrib", morning: false, time: (d) => d.maghrib },
    { label: "Isha", morning: false, time: (d) => d.isha },
  ];
}

function drawTimetable(
  ctx: Ctx,
  timetable: Timetable,
  sky: Sky,
  format: Format,
  options: RenderOptions,
  w: number,
  h: number
) {
  const { days } = timetable;
  const { use24hr } = options;
  const columns = columnsFor(options.school);
  const month = days.length > 14;

  // Type and spacing: phones are read at 1080 px wide, desktops at 1080 units tall
  const t = format.desktop
    ? { pad: 28, title: 60, head: 58, maxRow: 54, maxSize: 23, headSize: 17, noteSize: 13, radius: 20 }
    : { pad: 32, title: 80, head: 84, maxRow: 70, maxSize: 31, headSize: 25, noteSize: 19, radius: 32 };

  // Keep clear of the clock and shortcuts on phones, and of menu bars, docks and taskbars on desktops
  const area = format.desktop ? { top: 52, bottom: h - 92 } : { top: 610, bottom: 1990 };
  const chrome = t.title + t.head + t.pad * 1.25;
  const rowH = Math.min(t.maxRow, (area.bottom - area.top - chrome) / days.length);
  const size = Math.min(t.maxSize, rowH * 0.64);

  const width = format.desktop ? (options.school === "both" ? 940 : 840) : w - 72;
  const height = chrome + rowH * days.length;
  const margin = 88;
  const x = !format.desktop || options.position === "center"
    ? (w - width) / 2
    : options.position === "left"
      ? margin
      : w - margin - width;
  const y = format.desktop
    ? area.top + (area.bottom - area.top - height) / 2
    : area.bottom - height;

  ctx.fillStyle = sky.panel;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, t.radius);
  ctx.fill();

  const left = x + t.pad;
  const right = x + width - t.pad;
  const dayW = size * 6.1;
  const colW = (right - left - dayW) / columns.length;
  const colX = (i: number) => left + dayW + colW * (i + 0.5);
  ctx.textBaseline = "middle";

  // Title row: the dates lead, a small label sits in the centre, the place is on the right
  const titleY = y + t.pad * 0.5 + t.title / 2;
  const middle = (left + right) / 2;
  ctx.font = font(600, t.headSize * 1.3);
  ctx.fillStyle = sky.text;
  ctx.textAlign = "left";
  ctx.fillText(formatRange(timetable), left, titleY);

  const label = "Prayer Times";
  ctx.font = font(500, t.headSize * 0.88);
  ctx.fillStyle = sky.muted;
  ctx.textAlign = "center";
  ctx.fillText(label, middle, titleY);
  const labelEnd = middle + ctx.measureText(label).width / 2;

  ctx.font = font(500, t.headSize * 1.1);
  ctx.textAlign = "right";
  ctx.fillText(ellipsis(ctx, timetable.city, right - labelEnd - t.pad), right, titleY);

  // Column heads. In 12-hour time the note says AM or PM for the whole column when that holds.
  const headY = y + t.pad * 0.5 + t.title + t.head * 0.42;
  const isAm = (time: string) => Number(time.slice(0, 2)) < 12;
  const uniform = columns.map((c) => days.every((d) => isAm(c.time(d)) === c.morning));
  ctx.textAlign = "center";
  columns.forEach((c, i) => {
    const half = !use24hr && uniform[i] ? (c.morning ? "AM" : "PM") : null;
    const note = c.note && half ? `${c.note} ${half}` : (c.note ?? half);
    const offset = t.noteSize * 0.66;
    ctx.font = font(600, t.headSize);
    ctx.fillStyle = sky.accent;
    ctx.fillText(c.label, colX(i), headY - (note ? offset : 0));
    if (note) {
      ctx.font = font(500, t.noteSize);
      ctx.fillStyle = sky.muted;
      ctx.fillText(note, colX(i), headY + offset + 2);
    }
  });

  const rowsY = y + t.pad * 0.5 + t.title + t.head;
  const today = dateKey(new Date());

  days.forEach((day, i) => {
    const top = rowsY + i * rowH;
    const mid = top + rowH / 2;
    const date = parseDateKey(day.date);
    const isToday = options.highlightToday && day.date === today;

    // A month only needs a rule where each week starts
    if (i === 0 || !month || date.getDay() === 1) {
      ctx.fillStyle = sky.line;
      ctx.fillRect(left, top - 0.75, right - left, 1.5);
    }
    if (isToday) {
      ctx.fillStyle = sky.accent;
      ctx.beginPath();
      ctx.roundRect(left - t.pad * 0.5, top + 1, right - left + t.pad, rowH - 2, Math.min(12, rowH / 3));
      ctx.fill();
    }

    ctx.textAlign = "left";
    ctx.font = font(isToday ? 600 : 500, size * 0.9);
    ctx.fillStyle = isToday ? sky.onAccent : sky.muted;
    ctx.fillText(day.day, left, mid);
    ctx.fillStyle = isToday ? sky.onAccent : sky.text;
    const [dayNumber, monthName] = formatShortDate(date).split(" ");
    ctx.fillText(monthName, left + size * 3.8, mid);
    ctx.textAlign = "right";
    ctx.fillText(dayNumber, left + size * 3.55, mid);

    ctx.font = font(isToday ? 700 : 500, size);
    columns.forEach((c, ci) => {
      const time = c.time(day);
      const suffix = !use24hr && !uniform[ci] ? (isAm(time) ? " am" : " pm") : "";
      drawTime(ctx, formatTime(time, use24hr) + suffix, colX(ci), mid);
    });
  });
}

// Digits get equal cells so times line up down the column
function drawTime(ctx: Ctx, text: string, center: number, y: number) {
  const cell = ctx.measureText("0").width;
  const widths = [...text].map((ch) => (/\d/.test(ch) ? cell : ctx.measureText(ch).width));
  let x = center - widths.reduce((sum, v) => sum + v, 0) / 2;
  ctx.textAlign = "center";
  [...text].forEach((ch, i) => {
    ctx.fillText(ch, x + widths[i] / 2, y);
    x += widths[i];
  });
}

function ellipsis(ctx: Ctx, text: string, room: number): string {
  if (ctx.measureText(text).width <= room) return text;
  let cut = text;
  while (cut && ctx.measureText(`${cut}…`).width > room) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

export async function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("The browser couldn't create the image.");
  const link = document.createElement("a");
  link.download = filename;
  link.href = URL.createObjectURL(blob);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
