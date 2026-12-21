import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import badgeNight from "../assets/phone-badge-night.png";
import badgeDay from "../assets/phone-badge.png";
import controlsNight from "../assets/phone-controls-night.png";
import controlsDay from "../assets/phone-controls.png";
import frameNight from "../assets/phone-frame-night.png";
import frameDay from "../assets/phone-frame.png";
import layout from "../assets/scene.json";
import sceneNight from "../assets/scene-wide-night.png";
import sceneDay from "../assets/scene-wide.png";
import { powerOff, powerOn } from "../features/sound.ts";
import { useDark } from "../features/theme.ts";

type Box = { left: number; top: number; width: number; height: number };

/** A box on the scene (percent, from scripts/pixel-scene.mjs) as CSS variables for the classes below. */
const at = (b: Box) =>
  ({
    "--l": `${b.left}%`,
    "--t": `${b.top}%`,
    "--w": `${b.width}%`,
    "--h": `${b.height}%`,
  }) as CSSProperties;
const BOX = "left-(--l) top-(--t) w-(--w) h-(--h)";
const P = layout.phone;
const px = (artPx: number) => `${artPx * P.scale}px`;
const { top, right, bottom, left } = P.slice;
/** Every piece of art twice, same pixels: by day and at night (dark theme). */
const ART = {
  day: { scene: sceneDay, frame: frameDay, badge: badgeDay, controls: controlsDay },
  night: { scene: sceneNight, frame: frameNight, badge: badgeNight, controls: controlsNight },
};
const stage = (frame: string) =>
  ({
    "--ratio": layout.width / layout.height,
    // phones: the stage itself is the monitor, a 9-slice pixel bezel (see .crt-stage)
    "--frame": `url(${frame})`,
    "--slice": `${top} ${right} ${bottom} ${left}`,
    "--border": [top, right, bottom, left].map(px).join(" "),
  }) as CSSProperties;
/** Phone chin pieces sit 4 art px above the bezel's bottom edge, 6 in from its sides. */
const chinY = px(4 - bottom);

/** A box on a phone sprite, in art px, as absolute CSS px. */
const box = (b: { x: number; y: number; w: number; h: number }): CSSProperties => ({
  left: px(b.x),
  top: px(b.y),
  width: px(b.w),
  height: px(b.h),
});

/** Fired by the terminal for every command; the switch's port LEDs show it as traffic. */
export const TRAFFIC = "mux0:traffic";

/**
 * The beige pixel-art CRT, with the terminal on its glass. The power button
 * turns the picture off; turning it back on remounts the children, so the
 * session reboots. Phones get a plain frame instead of the scene.
 */
export function Crt({ children }: { children: ReactNode }) {
  const art = ART[useDark() ? "night" : "day"];
  const ready = useSceneReady(art.scene);
  const blinking = useTraffic();
  const [on, setOn] = useState(true);
  const [boot, setBoot] = useState(0);
  const off = on ? undefined : "";
  const toggle = () => {
    if (!on) setBoot((b) => b + 1);
    (on ? powerOff : powerOn)();
    setOn(!on);
  };

  if (!ready) return null;

  return (
    <div className="scene relative h-dvh overflow-hidden max-sm:px-2 max-sm:pt-12 max-sm:pb-2">
      {/* the stage: the art at a whole-number scale (see .crt-stage), bottom-centred; above it the page's wall colour continues the wall */}
      <div
        style={stage(art.frame)}
        className="crt-stage sm:absolute sm:bottom-0 sm:left-1/2 sm:-translate-x-1/2"
      >
        <img
          src={art.scene}
          alt=""
          className="absolute inset-0 size-full select-none [image-rendering:pixelated] max-sm:hidden"
        />
        <div
          style={at(layout.tube)}
          className="crt-tube max-sm:h-full sm:absolute sm:left-(--l) sm:top-(--t) sm:h-(--h) sm:w-(--w)"
        >
          <div key={boot} className="crt-picture" data-off={off} inert={!on}>
            {children}
          </div>
        </div>
        <span
          aria-hidden
          style={at(layout.led)}
          className={`crt-led absolute max-sm:hidden ${BOX}`}
          data-off={off}
        />
        {layout.ports.map(
          (port, i) =>
            blinking.includes(i) && (
              <span
                key={i}
                aria-hidden
                style={at(port)}
                className={`crt-port absolute max-sm:hidden ${BOX}`}
                data-lit={port.lit ? undefined : ""}
              />
            ),
        )}
        <button
          type="button"
          aria-label="Monitor power"
          aria-pressed={on}
          onClick={toggle}
          style={at(layout.power)}
          className={`crt-power absolute max-sm:hidden ${BOX}`}
        />
        {/* phones: badge and control strip on the bezel's chin */}
        <img
          src={art.badge}
          alt=""
          className="absolute [image-rendering:pixelated] sm:hidden"
          style={{ left: px(6 - left), bottom: chinY, width: px(P.badge.w), height: px(P.badge.h) }}
        />
        <div
          className="absolute sm:hidden"
          style={{
            right: px(6 - right),
            bottom: chinY,
            width: px(P.controls.w),
            height: px(P.controls.h),
          }}
        >
          <img src={art.controls} alt="" className="size-full [image-rendering:pixelated]" />
          <span
            aria-hidden
            className="crt-led absolute"
            style={box(P.controls.led)}
            data-off={off}
          />
          <button
            type="button"
            aria-label="Monitor power"
            aria-pressed={on}
            onClick={toggle}
            className="crt-power absolute"
            style={box(P.controls.power)}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * True once the scene image is decoded, at once on phones (no scene there), on
 * any key or click ("Press any key to skip"; the image shows when it arrives),
 * and after 4 s anyway so a slow or broken image never traps the visitor.
 * Then it removes the boot screen, which index.html shows before any script runs.
 */
function useSceneReady(scene: string) {
  const [ready, setReady] = useState(() => matchMedia("(max-width: 639px)").matches);
  useEffect(() => {
    if (ready) {
      document.getElementById("boot")?.remove();
      return;
    }
    const done = () => setReady(true);
    const timer = setTimeout(done, 4000);
    addEventListener("keydown", done);
    addEventListener("pointerdown", done);
    const img = new Image();
    img.src = scene;
    img.decode().then(done, done);
    return () => {
      clearTimeout(timer);
      removeEventListener("keydown", done);
      removeEventListener("pointerdown", done);
    };
  }, [ready, scene]);
  return ready;
}

/**
 * Ports whose LED is flipped right now: on each command one or two random
 * ports flicker three times, like traffic. Nothing moves with reduced motion.
 */
function useTraffic() {
  const [blinking, setBlinking] = useState<number[]>([]);
  useEffect(() => {
    const timers: number[] = [];
    const onTraffic = () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const n = layout.ports.length;
      const a = Math.floor(Math.random() * n);
      const ports =
        Math.random() < 0.5 ? [a] : [a, (a + 1 + Math.floor(Math.random() * (n - 1))) % n];
      timers.forEach(clearTimeout);
      timers.length = 0;
      [0, 70, 140, 210, 280, 350].forEach((t, k) =>
        timers.push(window.setTimeout(() => setBlinking(k % 2 ? [] : ports), t)),
      );
    };
    addEventListener(TRAFFIC, onTraffic);
    return () => {
      removeEventListener(TRAFFIC, onTraffic);
      timers.forEach(clearTimeout);
    };
  }, []);
  return blinking;
}
