import { type ReactNode, useEffect, useState } from "react";
import scene from "../assets/monitor-scene.webp";

/*
 * Positions on the photo (2800×980 scene), in percent so they scale with it.
 * Measured from the source image; see notes/2026-12-18-terminal-portfolio.md.
 */
const GLASS = "sm:left-[38.821%] sm:top-[18.98%] sm:w-[22.321%] sm:h-[46.327%]";
const POWER = "left-[58.679%] top-[72.245%] w-[1.536%] h-[4.388%]";
const LED = "left-[57.75%] top-[74.18%] w-[0.25%] h-[0.72%]";

/**
 * The beige CRT from the photo, with the terminal on its glass. The power
 * button turns the picture off; turning it back on remounts the children, so
 * the session reboots. Phones get a plain frame instead of the photo.
 */
export function Crt({ children }: { children: ReactNode }) {
  const ready = useSceneReady();
  const [on, setOn] = useState(true);
  const [boot, setBoot] = useState(0);
  const off = on ? undefined : "";
  const toggle = () => {
    if (!on) setBoot((b) => b + 1);
    setOn(!on);
  };

  if (!ready) return <Boot />;

  return (
    <div className="scene relative h-dvh overflow-hidden max-sm:px-2 max-sm:pt-12 max-sm:pb-2">
      {/* the stage keeps the photo's aspect; it fits the height (or the width when narrow) and always covers the width */}
      <div className="sm:absolute sm:bottom-0 sm:left-1/2 sm:aspect-[2800/980] sm:w-[max(100vw,min(100dvh,98vw)*2800/980)] sm:-translate-x-1/2">
        {/* tall windows: the photo's top row, stretched up, so the wall continues without a seam */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-full h-dvh bg-top bg-[length:100%_98000%] max-sm:hidden"
          style={{ backgroundImage: `url(${scene})` }}
        />
        <img src={scene} alt="" className="absolute inset-0 size-full select-none max-sm:hidden" />
        <div className={`crt-tube max-sm:h-[calc(100dvh-56px)] sm:absolute ${GLASS}`}>
          <div key={boot} className="crt-picture" data-off={off} inert={!on}>
            {children}
          </div>
        </div>
        <span aria-hidden className={`crt-led absolute max-sm:hidden ${LED}`} data-off={off} />
        <button
          type="button"
          aria-label="Monitor power"
          aria-pressed={on}
          onClick={toggle}
          className={`crt-power absolute max-sm:hidden ${POWER}`}
        />
      </div>
    </div>
  );
}

/**
 * True once the photo is decoded, at once on phones (no photo there), and
 * after 4 s anyway so a slow or broken image never traps the visitor.
 */
function useSceneReady() {
  const [ready, setReady] = useState(() => matchMedia("(max-width: 639px)").matches);
  useEffect(() => {
    if (ready) return;
    const done = () => setReady(true);
    const timer = setTimeout(done, 4000);
    const img = new Image();
    img.src = scene;
    img.decode().then(done, done);
    return () => clearTimeout(timer);
  }, [ready]);
  return ready;
}

/** POST screen while the photo loads. Hidden for its first 150 ms, so cached visits never flash it. */
function Boot() {
  return (
    <div role="status" className="boot">
      <p>mux0.dev BIOS v1.0</p>
      <p>Memory test… 640K OK</p>
      <p>Loading scene…</p>
      <span aria-hidden className="boot-cursor" />
    </div>
  );
}
