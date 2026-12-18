// "mux0" in half-block letters, drawn large.
const MARK = ["█▀▄▀█ █ █ ▀▄▀ █▀█", "█ ▀ █ █▄█ █ █ █▄█"];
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
    <div className="flex flex-col gap-4 @3xl:flex-row @3xl:gap-8">
      {/* tight leading so the half blocks of the two rows meet */}
      <pre aria-hidden className="pt-1 text-[24px] leading-[1.15] text-fg @lg:text-[32px]">
        {MARK.join("\n")}
      </pre>
      <div>
        <p className="font-medium text-fg">dai@mux0</p>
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
