import { useSyncExternalStore } from "react";
import { SOUND_EVENT, setSound, soundOn } from "../features/sound.ts";

const links = [
  { label: "plain", href: "/plain" },
  { label: "github", href: "https://github.com/daipham3213" },
];

const linkClass = "text-fg-3 transition-colors duration-150 ease-out hover:text-fg";

const subscribe = (onChange: () => void) => {
  addEventListener(SOUND_EVENT, onChange);
  return () => removeEventListener(SOUND_EVENT, onChange);
};

/** Sound on/off for the shell page; the `sound` command changes the same setting. */
function SoundToggle() {
  const on = useSyncExternalStore(subscribe, soundOn);
  return (
    <button type="button" aria-pressed={on} onClick={() => setSound(!on)} className={linkClass}>
      sound {on ? "on" : "off"}
    </button>
  );
}

export function Header({ sound = false }: { sound?: boolean }) {
  return (
    <header className="flex h-12 items-center justify-between border-b border-line px-4 md:px-8">
      <a href="/" className="font-medium text-fg">
        mux0.dev
      </a>
      <nav className="flex gap-6">
        {sound && <SoundToggle />}
        {links.map(({ label, href }) => (
          <a key={label} href={href} className={linkClass}>
            {label}
          </a>
        ))}
      </nav>
    </header>
  );
}
