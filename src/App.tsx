import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Segmented, Switch } from "./components/Controls";
import { ChevronLeft, ChevronRight, Download, Star } from "./components/Icons";
import LocationPicker from "./components/LocationPicker";
import Preview from "./components/Preview";
import SkyPicker from "./components/SkyPicker";
import { usePrayerTimes } from "./hooks/usePrayerTimes";
import { downloadCanvas, type RenderOptions } from "./lib/canvas";
import {
  contains,
  formatRange,
  formatShortDate,
  formatTime,
  getRange,
  minutesBetween,
  parseDateKey,
  shiftDate,
} from "./lib/dates";
import { FORMATS } from "./lib/formats";
import { loadSettings, RECENT_LIMIT, saveSettings, type Settings } from "./lib/settings";
import { createSky, randomSky, type Mood } from "./lib/sky";
import type { AsrSchool, FormatId, Period, PrayerTime, TablePosition } from "./lib/types";

const PERIODS: { value: Period; label: string }[] = [
  { value: "week", label: "Week" },
  { value: "fortnight", label: "2 weeks" },
  { value: "month", label: "Month" },
];

const SCHOOLS: { value: AsrSchool; label: string }[] = [
  { value: "shafii", label: "Shafi\u2019i" },
  { value: "hanafi", label: "Hanafi" },
  { value: "both", label: "Both" },
];

const POSITIONS: { value: TablePosition; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Centre" },
  { value: "right", label: "Right" },
];

const PERIOD_NOUN: Record<Period, string> = { week: "week", fortnight: "2 weeks", month: "month" };

function asrHint(day: PrayerTime, use24hr: boolean): string {
  const show = (t: string) => formatTime(t, use24hr) + (use24hr ? "" : " PM");
  const later = minutesBetween(day.asr, day.asrHanafi);
  return `${formatShortDate(parseDateKey(day.date))}: Shafi\u2019i ${show(day.asr)}, Hanafi ${show(day.asrHanafi)} (${later} min later). Only Asr changes.`;
}

export default function App() {
  const [settings, setSettings] = useState(loadSettings);
  const [date, setDate] = useState(() => new Date());
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { city, country, period, school, use24hr, highlightToday, pattern } = settings;
  const update = useCallback(
    (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })),
    []
  );
  useEffect(() => saveSettings(settings), [settings]);

  const range = useMemo(() => getRange(date, period), [date, period]);
  const { timetable, loading, error, retry } = usePrayerTimes(city, country, range);

  const format = FORMATS.find((f) => f.id === settings.format)!;
  const position = settings.positions[format.id] ?? format.position;
  const sky = useMemo(() => createSky(settings.sky), [settings.sky]);
  const options: RenderOptions = useMemo(
    () => ({ school, use24hr, highlightToday, pattern, position }),
    [school, use24hr, highlightToday, pattern, position]
  );

  // The app takes its colour from the wallpaper on the stage
  useEffect(() => {
    document.documentElement.style.setProperty("--hue", sky.hue.toFixed(1));
  }, [sky.hue]);

  const generate = (mood: Mood) => {
    const next = randomSky(mood);
    setSettings((s) => ({ ...s, sky: next, recent: [next, ...s.recent].slice(0, RECENT_LIMIT) }));
  };

  const download = async () => {
    if (!canvasRef.current) return;
    setDownloadError(null);
    setSaving(true);
    const dates = `${formatShortDate(range.start)} to ${formatShortDate(range.end)}`;
    const name = `prayer times ${city} ${dates} ${format.width}x${format.height}`;
    try {
      await downloadCanvas(canvasRef.current, `${name.toLowerCase().replace(/\s+/g, "-")}.png`);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "Couldn't save the image.");
    } finally {
      setSaving(false);
    }
  };

  const today = new Date();
  const hintDay =
    timetable?.days.find((d) => parseDateKey(d.date).toDateString() === today.toDateString()) ??
    timetable?.days[0];
  const rangeLabel = formatRange(range);

  return (
    <div className="app">
      <header className="masthead">
        <h1>
          <Star />
          Prayer Times Wallpaper
        </h1>
        <LocationPicker
          city={city}
          country={country}
          onChange={(c, co) => update({ city: c, country: co })}
        />
      </header>

      <main className="stage" data-desktop={format.desktop || undefined}>
        <nav className="dates" aria-label="Dates">
          <button
            type="button"
            className="icon-button"
            aria-label={`Previous ${PERIOD_NOUN[period]}`}
            onClick={() => setDate((d) => shiftDate(d, period, -1))}
          >
            <ChevronLeft />
          </button>
          <p aria-live="polite">{rangeLabel}</p>
          <button
            type="button"
            className="icon-button"
            aria-label={`Next ${PERIOD_NOUN[period]}`}
            onClick={() => setDate((d) => shiftDate(d, period, 1))}
          >
            <ChevronRight />
          </button>
          {!contains(range, today) && (
            <button type="button" className="text-button" onClick={() => setDate(new Date())}>
              Back to today
            </button>
          )}
        </nav>

        <div className="frame">
          <Preview
            canvasRef={canvasRef}
            timetable={timetable}
            sky={sky}
            format={format}
            options={options}
            label={`Wallpaper preview: prayer times for ${city}, ${rangeLabel}`}
          />
          {loading && (
            <p className="notice" role="status">
              Getting prayer times for {city}…
            </p>
          )}
          {error && (
            <div className="notice" role="alert">
              <p>{error}</p>
              <button type="button" className="button" onClick={retry}>
                Try again
              </button>
            </div>
          )}
        </div>
      </main>

      <aside className="panel" aria-label="Wallpaper settings">
        <div className="fields">
          <Segmented
            legend="Dates shown"
            value={period}
            options={PERIODS}
            onChange={(value) => update({ period: value })}
          />
          <Segmented
            legend="Asr time"
            value={school}
            options={SCHOOLS}
            onChange={(value) => update({ school: value })}
            hint={hintDay ? asrHint(hintDay, use24hr) : "Only Asr changes between the two."}
          />
          <Segmented<FormatId>
            legend="Screen"
            value={format.id}
            columns={2}
            options={FORMATS.map((f) => ({
              value: f.id,
              label: f.label,
              detail: `${f.width} × ${f.height}`,
            }))}
            onChange={(value) => update({ format: value })}
          />
          {format.desktop && (
            <Segmented
              legend="Timetable position"
              value={position}
              options={POSITIONS}
              onChange={(value) =>
                update({ positions: { ...settings.positions, [format.id]: value } })
              }
            />
          )}
          <SkyPicker
            current={settings.sky}
            recent={settings.recent}
            onGenerate={generate}
            onPick={(value) => update({ sky: value })}
          />
          <div className="switches">
            <Switch
              label="Star lattice"
              checked={pattern}
              onChange={(value) => update({ pattern: value })}
            />
            <Switch
              label="24-hour time"
              checked={use24hr}
              onChange={(value) => update({ use24hr: value })}
            />
            <Switch
              label="Highlight today"
              checked={highlightToday}
              onChange={(value) => update({ highlightToday: value })}
            />
          </div>
        </div>
        <div className="download">
          {downloadError && <p role="alert">{downloadError}</p>}
          <button
            type="button"
            className="button primary"
            onClick={download}
            disabled={saving || !timetable?.days.length}
          >
            <Download />
            {saving ? "Saving…" : "Download PNG"}
          </button>
        </div>
      </aside>
    </div>
  );
}
