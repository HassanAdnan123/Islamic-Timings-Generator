// Colours are built in OKLCH, where equal steps look equal, then written out as sRGB for canvas.
export type Lch = [l: number, c: number, h: number];
export type Rgb = [r: number, g: number, b: number]; // 0-1, gamma encoded
type Lab = [number, number, number];

const toLab = ([l, c, h]: Lch): Lab => {
  const a = (h * Math.PI) / 180;
  return [l, c * Math.cos(a), c * Math.sin(a)];
};

function labToLinear([L, a, b]: Lab): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const inGamut = (rgb: Rgb) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

function labToRgb([L, a, b]: Lab): Rgb {
  // Out-of-gamut colours lose chroma, never hue or lightness
  let k = 1;
  if (!inGamut(labToLinear([L, a, b]))) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 12; i++) {
      k = (lo + hi) / 2;
      if (inGamut(labToLinear([L, a * k, b * k]))) lo = k;
      else hi = k;
    }
    k = lo;
  }
  return labToLinear([L, a * k, b * k]).map((v) => {
    const x = Math.min(1, Math.max(0, v));
    return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
  }) as Rgb;
}

export const lchToRgb = (lch: Lch): Rgb => labToRgb(toLab(lch));

export function mixLch(from: Lch, to: Lch, t: number): Rgb {
  const a = toLab(from);
  const b = toLab(to);
  return labToRgb(a.map((v, i) => v + (b[i] - v) * t) as Lab);
}

export const css = (rgb: Rgb, alpha = 1) =>
  `rgba(${rgb.map((v) => Math.round(v * 255)).join(", ")}, ${alpha})`;

export const over = (top: Rgb, alpha: number, below: Rgb): Rgb =>
  top.map((v, i) => v * alpha + below[i] * (1 - alpha)) as Rgb;

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
