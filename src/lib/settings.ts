import { FORMATS } from "./formats";
import { MOODS, randomSky, type SkySpec } from "./sky";
import type { AsrSchool, FormatId, Period, TablePosition } from "./types";

export interface Settings {
  city: string;
  country: string;
  period: Period;
  school: AsrSchool;
  format: FormatId;
  positions: Partial<Record<FormatId, TablePosition>>;
  use24hr: boolean;
  highlightToday: boolean;
  pattern: boolean;
  sky: SkySpec;
  recent: SkySpec[];
}

const KEY = "prayer-wallpaper-settings";
export const RECENT_LIMIT = 8;

function defaults(): Settings {
  const recent = [...MOODS.map((m) => randomSky(m.id)), randomSky("any")];
  const maghrib = recent.find((s) => s.mood === "maghrib")!;
  return {
    city: "Karachi",
    country: "Pakistan",
    period: "week",
    school: "shafii",
    format: "phone",
    positions: {},
    use24hr: true,
    highlightToday: false,
    pattern: true,
    sky: maghrib,
    recent,
  };
}

export function loadSettings(): Settings {
  const base = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Settings> | null;
    if (!saved) return base;
    const merged = { ...base, ...saved };
    const validSky = (s?: SkySpec) => !!s && MOODS.some((m) => m.id === s.mood);
    if (!validSky(merged.sky) || !merged.recent.every(validSky)) {
      merged.sky = base.sky;
      merged.recent = base.recent;
    }
    if (!FORMATS.some((f) => f.id === merged.format)) merged.format = base.format;
    return merged;
  } catch {
    return base;
  }
}

export function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private windows can refuse storage; the app still works for this visit.
  }
}
