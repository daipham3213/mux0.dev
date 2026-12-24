# mux0.dev

My CV as a shell. `ls`, `cd` and `cat` your way through it on a beige 90s CRT, in a pixel-art homelab corner.

Live at **[mux0.dev](https://mux0.dev)**. The same content as an ordinary, printable page is at [mux0.dev/plain](https://mux0.dev/plain), and as text: `curl https://mux0.dev/cv.txt`.

![The shell on the CRT, 1920×1080](docs/screenshots/desktop.webp)

<table>
  <tr>
    <td width="68%"><img src="docs/screenshots/projects.webp" alt="The projects command listing projects as a table" /></td>
    <td width="32%" rowspan="3"><img src="docs/screenshots/phone.webp" alt="On a phone the whole screen becomes the monitor" /></td>
  </tr>
  <tr>
    <td><code>projects</code> at 1440×900</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/night.webp" alt="The same room at night: dim walls and desk, moonlight, the amber screen and LEDs glowing" /></td>
  </tr>
  <tr>
    <td>At night (the OS is dark, or <code>theme dark</code>)</td>
    <td>On a phone, the phone is the monitor</td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/boot.webp" alt="Boot screen: BIOS lines, a memory test, devices, services starting and a login prompt" /></td>
  </tr>
  <tr>
    <td colspan="2">Booting, while the scene loads</td>
  </tr>
</table>

## Commands

| Portfolio                                  |                                                                                        |
| ------------------------------------------ | -------------------------------------------------------------------------------------- |
| `about`                                    | who I am                                                                               |
| `experience` (`work`)                      | where I've worked; `experience <name>` for one                                         |
| `projects`                                 | what I've built; `projects <name>` for one                                             |
| `skills` · `writing` · `certs` · `contact` | the rest of the CV                                                                     |
| `resume` (`man dai`)                       | everything at once                                                                     |
| `neofetch`                                 | the welcome block again                                                                |
| `snek` (`snake`)                           | [snek](https://github.com/daipham3213/snek), a snake game in Rust and wasm, on the CRT |

Shell: `help`, `ls [-l]`, `cd`, `cat`, `grep <words>`, `pwd`, `open <name>`, `history`, `clear`, `whoami`, `plain`, `sound [on|off]`, `theme [dark|light|auto]`. Tab completes commands and paths, ↑/↓ walk the history, Ctrl+L clears, Ctrl+C cancels the line. Names in tables and the chips under the welcome block are clickable, so nobody has to type.

A link can carry a portfolio command: [mux0.dev/#projects/vpnaas](https://mux0.dev/#projects/vpnaas) opens the shell with `projects vpnaas` already run.

## How it works

- **Content is the filesystem.** Every file under `src/content/` is a Markdown file with frontmatter (`title`, `summary`, `period`, `url`, …). The shell and `/plain` both read these files, so the CV lives in one place.
- **The terminal is plain HTML text**, not a canvas, so screen readers and search engines can read it. Commands are pure functions in `src/features/shell/commands.ts` that return output blocks.
- **`/plain` works without JavaScript.** The last step of the build (`scripts/prerender.mjs`) renders it into its HTML, and writes `cv.txt` from the same files.
- **The pixel art is generated.** `scripts/pixel-scene.mjs` draws the scene (monitor, keyboard, plant, an 8-port switch wired by a console cable), the phone bezel and the favicon pixel by pixel. It writes small indexed PNGs to `src/assets/`, each twice (by day and with a night palette), `public/favicon.svg`, and `scene.json` with where the screen, power button and LEDs sit. Run `pnpm run art` after changing it; the output is deterministic.
- **Whole pixels only.** The scene scales by whole numbers (3×, 4×, and 3.5× on 2× screens), so every art pixel is the same size. The text is [Departure Mono](https://github.com/rektdeckard/departure-mono) on its 11 px grid.
- **Day and night.** The site follows the OS's light or dark setting; `theme dark|light` pins one and `theme auto` follows the OS again. At night the room is the same art with a dim palette and moonlight in the window, so the screen and the LEDs are the brightest things in it. `/plain` has a dark version too and always prints light.
- **It boots.** While the scene loads, `index.html` plays a BIOS POST and login sequence: memory count, devices, services, a typed login. It is HTML and CSS only, so it runs before any script; a fast load cuts it short and any key skips it.
- **Small details:** a block caret, the switch's port LEDs flicker when a command runs, the power button really turns the screen off, and quiet synthesized key clicks (`sound off` to mute; it's remembered). Reduced motion turns off the blinking, flicker and power animation.

## Styles

Layout and spacing are [Tailwind](https://tailwindcss.com) utilities in the components. What Tailwind can't say is hand-written CSS in `src/styles/`, organised as OOCSS with BEM names:

```
src/styles/
  index.css        imports the rest in cascade order
  tokens.css       colours as custom properties: light, dark, the shell page, print
  base.css         element and page-wide rules
  objects.css      o-*      structure shared by blocks, never colour (o-pixel, o-box)
  skins.css        skin-*   token re-points for one part of the page (skin-phosphor)
  blocks/          one BEM block per component: crt, term
src/boot.css       the boot block, linked from index.html so it works before the bundle
```

- **BEM:** `block__element--modifier`, one block per component (`crt__tube`, `crt__led--off`, `term__caret`, `boot__line--gap`). Visual state is a modifier class; ARIA state stays in ARIA attributes
- **Skin vs structure:** colour only comes from the tokens. Dark mode, the shell page and the CRT's amber screen (`skin-phosphor`) re-point the same tokens, so no component mentions a theme

## Develop

The project uses [Vite+](https://viteplus.dev) (`vp`) with pnpm.

```sh
vp install        # dependencies
vp dev            # dev server
vp check          # format, lint, type check
vp test           # tests
pnpm run build    # type check and build to dist/
pnpm run art      # regenerate the pixel art
```

## Deploy

GitHub Actions checks, tests and builds every push and pull request, and deploys to Cloudflare Pages:

- a push to a branch other than `master` gets a preview URL
- a tag is a production release:

  ```sh
  git tag v1.1.0 && git push origin v1.1.0
  ```

Pushes to `master` don't deploy on their own.

## Credits

- [Departure Mono](https://github.com/rektdeckard/departure-mono) by Helena Zhang, SIL Open Font License 1.1
- [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) for `/plain`, SIL Open Font License 1.1
