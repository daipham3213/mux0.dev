const links = [
  { label: "plain", href: "/plain" },
  { label: "github", href: "https://github.com/daipham3213" },
];

export function Header() {
  return (
    <header className="flex h-12 items-center justify-between border-b border-line px-4 md:px-8">
      <a href="/" className="font-medium text-fg">
        mux0.dev
      </a>
      <nav className="flex gap-6">
        {links.map(({ label, href }) => (
          <a
            key={label}
            href={href}
            className="text-fg-3 transition-colors duration-150 ease-out hover:text-fg"
          >
            {label}
          </a>
        ))}
      </nav>
    </header>
  );
}
