import { type ReactNode, useState } from "react";

/**
 * A 90s beige CRT around the terminal. The power button turns the picture off;
 * turning it back on remounts the children, so the session reboots.
 */
export function Crt({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(true);
  const [boot, setBoot] = useState(0);
  const off = on ? undefined : "";
  const toggle = () => {
    if (!on) setBoot((b) => b + 1);
    setOn(!on);
  };

  return (
    <div className="flex flex-col items-center">
      {/* 272px = header, page padding, case top, bevel, glass, chin and stand; 100px = the same sideways */}
      <div className="crt-case w-full max-w-[1080px] sm:w-[min(100%,calc((100dvh-272px)*4/3+100px))]">
        <div className="crt-bevel">
          <div className="crt-glass">
            <div className="crt-tube h-[calc(100dvh-136px)] sm:h-auto sm:aspect-[4/3]">
              <div key={boot} className="crt-picture" data-off={off} inert={!on}>
                {children}
              </div>
            </div>
          </div>
        </div>
        <div className="crt-chin max-sm:hidden">
          <span className="crt-badge">mux0</span>
          <div className="crt-panel">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} aria-hidden className="crt-key" />
            ))}
            <span aria-hidden className="crt-led ml-2" data-off={off} />
            <button
              type="button"
              aria-label="Monitor power"
              aria-pressed={on}
              onClick={toggle}
              className="crt-power"
            />
          </div>
        </div>
      </div>
      <div aria-hidden className="crt-neck max-sm:hidden" />
      <div aria-hidden className="crt-foot max-sm:hidden" />
    </div>
  );
}
