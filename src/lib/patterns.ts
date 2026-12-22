// Each pattern is one repeating tile, written as an SVG path. The wallpaper and the
// picker thumbnails both draw from it. Lines may run past the tile edge; they meet the next tile.
export type PatternId = "none" | "stars" | "hexagons" | "girih" | "petals" | "arches";

export interface Pattern {
  id: PatternId;
  label: string;
  width: number;
  height: number;
  path: string;
}

type Point = [x: number, y: number];

const at = (cx: number, cy: number, radius: number, degrees: number): Point => {
  const a = (degrees * Math.PI) / 180;
  return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius];
};

const polygon = (points: Point[]) =>
  `M${points.map((p) => p.map((v) => v.toFixed(3)).join(" ")).join("L")}Z`;

function star(cx: number, cy: number, tips: number, outer: number, inner: number): string {
  const step = 180 / tips;
  return polygon(
    Array.from({ length: tips * 2 }, (_, i) => at(cx, cy, i % 2 ? inner : outer, i * step))
  );
}

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const corners = (w: number, h: number): Point[] => [[0, 0], [w, 0], [0, h], [w, h]];

const EIGHT_INNER = 50 * (Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8));
const HEX_HEIGHT = 100 * Math.sqrt(3);

export const PATTERNS: Pattern[] = [
  { id: "none", label: "None", width: 100, height: 100, path: "" },
  {
    // Eight-pointed stars touching at the tips, leaving crosses between them
    id: "stars",
    label: "Stars",
    width: 100,
    height: 100,
    path: star(50, 50, 8, 50, EIGHT_INNER),
  },
  {
    // Six-pointed stars, leaving hexagons between them
    id: "hexagons",
    label: "Hexagons",
    width: 100,
    height: HEX_HEIGHT,
    path: [[50, HEX_HEIGHT / 2] as Point, ...corners(100, HEX_HEIGHT)]
      .map(([x, y]) => star(x, y, 6, 50, 50 / Math.sqrt(3)))
      .join(""),
  },
  {
    // Octagons and squares, with an eight-pointed star strung between the octagon's sides
    id: "girih",
    label: "Girih",
    width: 100,
    height: 100,
    path:
      polygon(Array.from({ length: 8 }, (_, i) => at(50, 50, 50 / Math.cos(Math.PI / 8), 22.5 + i * 45))) +
      polygon(Array.from({ length: 8 }, (_, i) => at(50, 50, 50, i * 135))),
  },
  {
    // Overlapping circles, which leave four-petalled flowers
    id: "petals",
    label: "Petals",
    width: 100,
    height: 100,
    path: corners(100, 100).map(([x, y]) => circle(x, y, 50 * Math.SQRT2)).join(""),
  },
  {
    // Rows of pointed arches, each standing between two below
    id: "arches",
    label: "Arches",
    width: 100,
    height: 130,
    path:
      "M0 65C0 32 36 26 50 0C64 26 100 32 100 65" +
      "M0 65C14 91 50 97 50 130C50 97 86 91 100 65",
  },
];
