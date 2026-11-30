<img src="public/nymora/brand-mark.svg" width="64" height="64" alt="NYMORA monogram">

# NYMORA — The Identity Studio

**Every identity begins with a name.**

Build a name around a particular sound, a world you like, or a word you want to keep. NYMORA runs its naming engine, collections, and image exports in your browser.

[Open NYMORA](https://nymora-iota.vercel.app/)

## Inside the studio

| Workspace | What you can do |
| --- | --- |
| Name Forge | Generate 8–50 distinct candidates, lock favorites in place, undo a batch, or return to a saved generation. |
| Universe Explorer | Choose from 16 illustrated universes or blend two vocabularies with a fusion ratio. |
| Word Alchemy & Identity DNA | Anchor a name to a custom root, blend syllables, set affixes, and weight the sound with four phonetic controls. |
| Identity Workbench | Inspect a name’s construction, remix its root, preview typography, or format a handle using local platform rules. |
| Identity Card Studio | Choose artwork, typeface, accent, and subtitle. Download a square 1080 × 1080 or landscape 1200 × 630 PNG. |
| Collections | Save, organize, search, import JSON, and export selected names as TXT, CSV, or JSON. |

## Run locally

Use Node.js 24 LTS and npm.

```sh
npm ci
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check application code and tests with ESLint |
| `npm test` | Run the Node engine, persistence, and export tests |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npx playwright install chromium` | Install the browser for end-to-end tests |
| `npm run test:e2e` | Test the production build, seven viewport widths, clipboard, downloads, and accessibility |
| `npm run format` | Format source and tests with Prettier |

GitHub Actions installs from the lockfile, runs the checks, and deploys the verified static build to Pages on main. Relative asset paths support hosting under a project directory.

## How generation works

React 19 renders the interface. Vite builds the site and loads the explorer, collections, discovery, and card editor on demand. The pure JavaScript engine in `src/engine/` samples curated words with a seeded generator, weights them by phonetic traits, and applies the selected blending and formatting rules. It checks character constraints and normalized duplicates within a bounded attempt budget. Tight constraints can return a partial batch with guidance.

Components live in `src/components/`, local storage and file services in `src/services/`, and studio artwork in `public/nymora/`. Unit tests and browser scenarios live in `tests/`.

## Privacy and accessibility

Names, custom roots, preferences, and up to 25 history entries stay in this browser profile. History recording can be disabled in Settings. Export a JSON copy before clearing site data or moving to another browser. Existing legacy favorites migrate on the same origin. Platform presets check handle syntax only. Readability and DNA describe spelling patterns.

The studio includes keyboard controls, visible focus, a skip link, live generation announcements, native modal focus management, reduced motion, and daylight and midnight themes. Automated checks cover representative flows. They do not certify every assistive-technology combination.

## License

NYMORA is released under the [MIT License](LICENSE). Bundled library notices are available in [third-party notices](public/THIRD-PARTY-NOTICES.txt).

Designed & Developed by **RHLIVERSE**.

