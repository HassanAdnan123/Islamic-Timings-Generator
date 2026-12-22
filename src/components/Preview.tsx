import { useEffect, type RefObject } from "react";
import { fontsReady, renderWallpaper, type RenderOptions } from "../lib/canvas";
import type { Format } from "../lib/formats";
import type { Sky } from "../lib/sky";
import type { Timetable } from "../lib/types";

interface Props {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  timetable: Timetable | null;
  sky: Sky;
  format: Format;
  options: RenderOptions;
  label: string;
}

export default function Preview({ canvasRef, timetable, sky, format, options, label }: Props) {
  useEffect(() => {
    if (!timetable) return; // the last wallpaper stays up while the next one loads
    let cancelled = false;
    fontsReady.then(() => {
      if (!cancelled && canvasRef.current) {
        renderWallpaper(canvasRef.current, timetable, sky, format, options);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [canvasRef, timetable, sky, format, options]);

  return (
    <canvas
      ref={canvasRef}
      className="wallpaper"
      width={format.width}
      height={format.height}
      role="img"
      aria-label={label}
      data-loading={!timetable || undefined}
      data-desktop={format.desktop || undefined}
      style={{ "--ratio": format.width / format.height } as React.CSSProperties}
    />
  );
}
