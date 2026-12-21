// "mux0" in half-block letters; each character is one pixel wide and two tall.
const MARK = ["█▀▄▀█ █ █ ▀▄▀ █▀█", "█ ▀ █ █▄█ █ █ █▄█"];

/** The mark's pixels (x, y), from the half blocks: █ fills both, ▀ the top, ▄ the bottom. */
export const markPixels = (mark = MARK) =>
  mark.flatMap((row, r) =>
    row
      .split("")
      .flatMap((ch, x) => [
        ...("█▀".includes(ch) ? [[x, 2 * r]] : []),
        ...("█▄".includes(ch) ? [[x, 2 * r + 1]] : []),
      ]),
  );

/** The mark as crisp pixels at a whole size: 8px, 12px when the screen is wide. */
function Mark() {
  const w = MARK[0].length;
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${w} 4`}
      shapeRendering="crispEdges"
      className="w-[136px] shrink-0 fill-current text-fg @lg:w-[204px]"
    >
      {markPixels().map(([x, y]) => (
        <rect key={`${x},${y}`} x={x} y={y} width={1} height={1} />
      ))}
    </svg>
  );
}
const STARTED = new Date(2022, 7, 1); // joined FPT Smart Cloud, Aug 2022

export function uptime(now = new Date()) {
  const months =
    (now.getFullYear() - STARTED.getFullYear()) * 12 + now.getMonth() - STARTED.getMonth();
  return `${Math.floor(months / 12)}y ${months % 12}m`;
}

export function Neofetch() {
  const facts: [string, string][] = [
    ["role", "cloud platform engineer"],
    ["org", "FPT Smart Cloud"],
    ["uptime", uptime()],
    ["stack", "OpenStack · VyOS · Kubernetes · OpenTelemetry"],
    ["certs", "CKA · CKAD"],
  ];
  return (
    <div className="flex flex-col gap-4 @2xl:flex-row @2xl:gap-8">
      <Mark />
      <div>
        <p className="text-fg">dai@mux0</p>
        <p aria-hidden className="text-fg-3">
          ────────
        </p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4">
          {facts.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-fg-3">{k}</dt>
              <dd className={k === "uptime" ? "text-accent" : "text-fg-2"}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
