import { PATTERNS, type PatternId } from "../lib/patterns";

interface Props {
  value: PatternId;
  onChange: (value: PatternId) => void;
}

const SCALE = 0.36;

export default function PatternPicker({ value, onChange }: Props) {
  return (
    <fieldset className="field">
      <legend>Pattern</legend>
      <div className="patterns">
        {PATTERNS.map((p) => (
          <label key={p.id} className="pattern">
            <input
              type="radio"
              name="pattern"
              checked={p.id === value}
              onChange={() => onChange(p.id)}
            />
            <span>
              <svg aria-hidden>
                <pattern
                  id={`tile-${p.id}`}
                  width={p.width}
                  height={p.height}
                  patternUnits="userSpaceOnUse"
                  patternTransform={`scale(${SCALE})`}
                >
                  <path d={p.path} fill="none" stroke="currentColor" strokeWidth={1 / SCALE} />
                </pattern>
                <rect width="100%" height="100%" fill={`url(#tile-${p.id})`} />
              </svg>
              {p.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
