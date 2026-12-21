# mux0.dev

My CV as a shell. `ls`, `cd` and `cat` your way through it on a beige 90s CRT, in a pixel-art homelab corner.

Live at **[mux0.dev](https://mux0.dev)**. The same content as an ordinary, printable page is at [mux0.dev/plain](https://mux0.dev/plain).

![The shell on the CRT, 1920×1080](docs/screenshots/desktop.webp)

<table>
  <tr>
    <td width="68%"><img src="docs/screenshots/projects.webp" alt="The projects command listing projects as a table" /></td>
    <td width="32%"><img src="docs/screenshots/phone.webp" alt="On a phone the whole screen becomes the monitor" /></td>
  </tr>
  <tr>
    <td><code>projects</code> at 1440×900</td>
    <td>On a phone, the phone is the monitor</td>
  </tr>
</table>

## Commands

| Portfolio                                  |                                                |
| ------------------------------------------ | ---------------------------------------------- |
| `about`                                    | who I am                                       |
| `experience` (`work`)                      | where I've worked; `experience <name>` for one |
| `projects`                                 | what I've built; `projects <name>` for one     |
| `skills` · `writing` · `certs` · `contact` | the rest of the CV                             |
| `resume` (`man dai`)                       | everything at once                             |
| `neofetch`                                 | the welcome block again                        |

Shell: `help`, `ls [-l]`, `cd`, `cat`, `pwd`, `open <name>`, `history`, `clear`, `whoami`, `plain`, `sound [on|off]`, `theme [dark|light|auto]`. Tab completes commands and paths, ↑/↓ walk the history, Ctrl+L clears. Names in tables and the chips under the welcome block are clickable, so nobody has to type.

## How it works

- **Content is the filesystem.** Every file under `src/content/` is a Markdown file with frontmatter (`title`, `summary`, `period`, `url`, …). The shell and `/plain` both read these files, so the CV lives in one place.
- **The terminal is plain HTML text**, not a canvas, so screen readers and search engines can read it. Commands are pure functions in `src/features/shell/commands.ts` that return output blocks.
- **The pixel art is generated.** `scripts/pixel-scene.mjs` draws the scene (monitor, keyboard, plant, an 8-port switch wired by a console cable) and the phone bezel pixel by pixel, writes small indexed PNGs to `src/assets/`, plus `scene.json` with where the screen, power button and LEDs sit. Run `pnpm run art` after changing it; the output is deterministic.
- **Whole pixels only.** The scene scales by whole numbers (3×, 4×, and 3.5× on 2× screens), so every art pixel is the same size. The text is [Departure Mono](https://github.com/rektdeckard/departure-mono) on its 11 px grid.
- **Day and night.** The site follows the OS's light or dark setting; `theme dark|light` pins one and `theme auto` follows the OS again. At night the room is the same art with a dim palette and moonlight in the window, so the screen and the LEDs are the brightest things in it. `/plain` has a dark version too and always prints light.
- **Small details:** a boot screen while the scene loads, the switch's port LEDs flicker when a command runs, the power button really turns the screen off, and quiet synthesized key clicks (`sound off` to mute; it's remembered).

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
  git tag v0.1.0 && git push origin v0.1.0
  ```

Pushes to `master` don't deploy on their own.

## Credits

- [Departure Mono](https://github.com/rektdeckard/departure-mono) by Helena Zhang, SIL Open Font License 1.1
- [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono) for `/plain`, SIL Open Font License 1.1
