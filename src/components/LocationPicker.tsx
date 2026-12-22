import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDown } from "./Icons";

interface Props {
  city: string;
  country: string;
  onChange: (city: string, country: string) => void;
}

const CITIES = [
  ["Karachi", "Pakistan"],
  ["Lahore", "Pakistan"],
  ["Islamabad", "Pakistan"],
  ["Makkah", "Saudi Arabia"],
  ["Madinah", "Saudi Arabia"],
  ["Dubai", "UAE"],
  ["Istanbul", "Turkey"],
  ["London", "UK"],
  ["New York", "USA"],
  ["Toronto", "Canada"],
];

export default function LocationPicker({ city, country, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (c: string, co: string) => {
    onChange(c, co);
    setOpen(false);
    trigger.current?.focus();
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const c = String(form.get("city")).trim();
    const co = String(form.get("country")).trim();
    if (c && co) choose(c, co);
  };

  return (
    <div className="location" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="location-trigger"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>
          <span className="visually-hidden">Location: </span>
          {city}
          <small>{country}</small>
        </span>
        <ChevronDown />
      </button>

      {open && (
        <div className="popover">
          <ul>
            {CITIES.map(([c, co]) => (
              <li key={c}>
                <button
                  type="button"
                  aria-current={c === city && co === country ? "true" : undefined}
                  onClick={() => choose(c, co)}
                >
                  {c}
                  <small>{co}</small>
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={submit}>
            <p>Somewhere else</p>
            <input name="city" aria-label="City" placeholder="City" required autoComplete="off" />
            <input name="country" aria-label="Country" placeholder="Country" required autoComplete="off" />
            <button type="submit" className="button">Use this city</button>
          </form>
        </div>
      )}
    </div>
  );
}
