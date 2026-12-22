// Each pattern is one repeating tile, written as an SVG path. The wallpaper and the
// picker thumbnails both draw from it.
export type PatternId = "none" | "stars" | "arches";

export interface Pattern {
  id: PatternId;
  label: string;
  width: number;
  height: number;
  path: string;
}

// Eight-pointed star filling a 100-unit tile, so neighbours touch at the tips and leave crosses
function star(): string {
  const inner = 50 * (Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8));
  const points = Array.from({ length: 16 }, (_, i) => {
    const angle = (i * Math.PI) / 8;
    const radius = i % 2 ? inner : 50;
    return `${(50 + Math.cos(angle) * radius).toFixed(3)} ${(50 + Math.sin(angle) * radius).toFixed(3)}`;
  });
  return `M${points.join("L")}Z`;
}

export const PATTERNS: Pattern[] = [
  { id: "none", label: "None", width: 100, height: 100, path: "" },
  { id: "stars", label: "Stars", width: 100, height: 100, path: star() },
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
