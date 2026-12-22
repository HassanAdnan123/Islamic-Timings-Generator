import { contrast, css, lchToRgb, mixLch, over, type Lch, type Rgb } from "./color";

// Prayer times are set by where the sun is, so backgrounds are generated the same way:
// each mood describes the sky at that prayer, and a seed picks one sky out of its range.
export const MOODS = [
  { id: "any", label: "Any colour" },
  { id: "fajr", label: "Fajr" },
  { id: "sunrise", label: "Sunrise" },
  { id: "dhuhr", label: "Dhuhr" },
  { id: "asr", label: "Asr" },
  { id: "maghrib", label: "Maghrib" },
  { id: "isha", label: "Isha" },
] as const;

export type Mood = (typeof MOODS)[number]["id"];

export interface SkySpec {
  mood: Mood;
  seed: number;
}

export interface Sky {
  hue: number; // tints the app around the wallpaper
  angle: number; // degrees from vertical
  stops: { at: number; color: string }[];
  glow: { x: number; y: number; radius: number; inner: string; outer: string };
  pattern: string;
  panel: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
  onAccent: string;
}

type Range = (min: number, max: number) => number;

function seeded(seed: number): Range {
  let a = seed >>> 0;
  return (min, max) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return min + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (max - min);
  };
}

// Yellow only looks clean when it is light: darker, it turns to olive and mud. Hues stop at the
// edge of that zone on the side they came from, and the edge moves out as the colour gets lighter.
function turnHue(base: number, turn: number, warmEdge: number): number {
  const hue = base + turn;
  if (base >= 360) return Math.min(hue, 360 + warmEdge);
  return hue > 360 ? Math.min(hue, 360 + warmEdge) : Math.max(hue, 145);
}

// Top of the sky, middle, horizon, then the light around the sun or moon
const RECIPES: Record<Mood, (r: Range) => [Lch, Lch, Lch, Lch]> = {
  any: (r) => {
    const base = r(145, 398); // green through blue, purple and red to orange
    const turn = (r(0, 1) < 0.5 ? -1 : 1) * r(30, 85);
    if (r(0, 1) < 0.6) {
      return [
        [r(0.16, 0.24), r(0.04, 0.09), base],
        [r(0.32, 0.44), r(0.09, 0.15), turnHue(base, turn * 0.5, 34)],
        [r(0.58, 0.72), r(0.11, 0.17), turnHue(base, turn, 58)],
        [r(0.74, 0.84), r(0.1, 0.15), turnHue(base, turn * 1.15, 72)],
      ];
    }
    return [
      [r(0.5, 0.62), r(0.09, 0.15), base],
      [r(0.68, 0.78), r(0.08, 0.13), turnHue(base, turn * 0.5, 60)],
      [r(0.84, 0.91), r(0.05, 0.09), turnHue(base, turn, 88)],
      [r(0.92, 0.96), r(0.03, 0.06), turnHue(base, turn * 1.1, 95)],
    ];
  },
  fajr: (r) => [
    [r(0.16, 0.23), r(0.05, 0.09), r(245, 285)],
    [r(0.34, 0.44), r(0.07, 0.12), r(235, 310)],
    [r(0.62, 0.74), r(0.08, 0.13), r(15, 65)],
    [r(0.8, 0.88), r(0.07, 0.11), r(50, 85)],
  ],
  sunrise: (r) => [
    [r(0.44, 0.56), r(0.07, 0.12), r(225, 275)],
    [r(0.68, 0.76), r(0.08, 0.13), r(-20, 35)],
    [r(0.82, 0.89), r(0.09, 0.13), r(55, 85)],
    [r(0.92, 0.96), r(0.06, 0.1), r(80, 100)],
  ],
  dhuhr: (r) => [
    [r(0.46, 0.57), r(0.1, 0.15), r(225, 260)],
    [r(0.65, 0.76), r(0.08, 0.12), r(205, 245)],
    [r(0.86, 0.92), r(0.03, 0.06), r(180, 230)],
    [r(0.94, 0.97), r(0.02, 0.05), r(80, 200)],
  ],
  asr: (r) => [
    [r(0.44, 0.55), r(0.06, 0.1), r(195, 240)],
    [r(0.66, 0.75), r(0.05, 0.09), r(90, 165)],
    [r(0.81, 0.88), r(0.09, 0.13), r(65, 92)],
    [r(0.91, 0.95), r(0.08, 0.12), r(82, 100)],
  ],
  maghrib: (r) => [
    [r(0.18, 0.28), r(0.07, 0.11), r(265, 335)],
    [r(0.4, 0.5), r(0.12, 0.17), r(-10, 25)],
    [r(0.64, 0.74), r(0.14, 0.18), r(35, 62)],
    [r(0.8, 0.87), r(0.12, 0.16), r(65, 88)],
  ],
  isha: (r) => [
    [r(0.11, 0.16), r(0.02, 0.05), r(200, 300)],
    [r(0.19, 0.26), r(0.04, 0.08), r(185, 295)],
    [r(0.31, 0.42), r(0.05, 0.1), r(170, 290)],
    [r(0.48, 0.6), r(0.05, 0.09), r(165, 280)],
  ],
};

const STEPS = 10; // colours per segment, so blends follow OKLab rather than muddy sRGB

export function createSky({ mood, seed }: SkySpec): Sky {
  const r = seeded(seed);
  const [top, middle, horizon, light] = RECIPES[mood](r);
  const bend = r(0.42, 0.6);

  const blend: { at: number; rgb: Rgb }[] = [];
  for (let i = 0; i <= STEPS; i++) {
    blend.push({ at: (i / STEPS) * bend, rgb: mixLch(top, middle, i / STEPS) });
  }
  for (let i = 1; i <= STEPS; i++) {
    blend.push({ at: bend + (i / STEPS) * (1 - bend), rgb: mixLch(middle, horizon, i / STEPS) });
  }

  const dark = middle[0] < 0.6;
  const glowRgb = lchToRgb(light);
  const glowAlpha = r(0.45, 0.8);

  const surface = lchToRgb(dark ? [0.17, 0.035, top[2]] : [0.985, 0.012, horizon[2]]);
  const text = lchToRgb(dark ? [0.97, 0.012, horizon[2]] : [0.24, 0.045, top[2]]);
  const muted = lchToRgb(dark ? [0.84, 0.035, horizon[2]] : [0.4, 0.05, top[2]]);

  const accent = lchToRgb(
    dark
      ? [0.84, Math.min(0.13, light[1] + 0.02), light[2]]
      : [0.42, Math.min(0.12, top[1] + 0.02), top[2]]
  );

  // The panel stays as clear as it can while small text keeps 4.5:1 over any part of the sky
  const backdrops = [...blend.map((s) => s.rgb), glowRgb];
  let alpha = 0.55;
  while (
    alpha < 0.96 &&
    backdrops.some((b) => {
      const behind = over(surface, alpha, b);
      return Math.min(contrast(muted, behind), contrast(accent, behind)) < 4.6;
    })
  ) {
    alpha += 0.02;
  }

  return {
    hue: (((dark ? horizon[2] : top[2]) % 360) + 360) % 360,
    angle: r(-28, 28),
    stops: blend.map((s) => ({ at: s.at, color: css(s.rgb) })),
    glow: {
      x: r(0.1, 0.9),
      y: r(0.72, 1.05),
      radius: r(0.45, 0.8),
      inner: css(glowRgb, glowAlpha),
      outer: css(glowRgb, 0),
    },
    pattern: css(lchToRgb([dark ? 0.9 : 0.99, 0.03, light[2]]), dark ? 0.32 : 0.5),
    panel: css(surface, alpha),
    text: css(text),
    muted: css(muted),
    line: css(text, 0.14),
    accent: css(accent),
    onAccent: css(dark ? lchToRgb([0.2, 0.04, top[2]]) : lchToRgb([0.99, 0.01, top[2]])),
  };
}

export const randomSky = (mood: Mood): SkySpec => ({
  mood,
  seed: Math.floor(Math.random() * 2 ** 32),
});

export const skyToCss = (sky: Sky) =>
  `linear-gradient(${180 - sky.angle}deg, ${sky.stops
    .map((s) => `${s.color} ${(s.at * 100).toFixed(1)}%`)
    .join(", ")})`;
