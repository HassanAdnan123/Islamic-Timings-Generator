import { createSky, MOODS, skyToCss, type Mood, type SkySpec } from "../lib/sky";
import { Refresh } from "./Icons";

interface Props {
  current: SkySpec;
  recent: SkySpec[];
  onGenerate: (mood: Mood) => void;
  onPick: (sky: SkySpec) => void;
}

const labelFor = (mood: Mood) => MOODS.find((m) => m.id === mood)!.label;

export default function SkyPicker({ current, recent, onGenerate, onPick }: Props) {
  return (
    <fieldset className="field">
      <legend>Background sky</legend>
      <div className="moods">
        {MOODS.map((m) => (
          <label key={m.id} className="mood">
            <input
              type="radio"
              name="mood"
              checked={m.id === current.mood}
              onChange={() => onGenerate(m.id)}
            />
            <span>{m.label}</span>
          </label>
        ))}
      </div>

      <button type="button" className="button generate" onClick={() => onGenerate(current.mood)}>
        <Refresh />
        Generate another
      </button>

      <div className="recent" role="group" aria-label="Recent skies">
        {recent.map((sky, i) => (
          <button
            key={`${sky.mood}-${sky.seed}`}
            type="button"
            aria-label={`Recent sky ${i + 1}, ${labelFor(sky.mood)}`}
            aria-pressed={sky.seed === current.seed && sky.mood === current.mood}
            style={{ background: skyToCss(createSky(sky)) }}
            onClick={() => onPick(sky)}
          />
        ))}
      </div>
    </fieldset>
  );
}
