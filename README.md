# Sion WorkBand — interactive pitch demo

An interactive, browser-only demo of **Sion WorkBand**, an NFC worker-registration and site-access platform for mines and contractors. All data is generated in the browser from a fixed seed, so the demo looks the same on every load. There is no backend.

> Demo environment · sample data. Every company, site and person in it is fictional.

## Run it

Requires Node 18+ (tested on Node 24).

```bash
npm install
npm run dev          # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check (strict TS) and production build to `dist/` |
| `npm run preview` | Serve the production build on http://localhost:4173 |
| `npm run typecheck` | Type-check only |

## Presenting

- **Sign in first.** The demo opens on a login page with four demo accounts. Pick one and the email and password fill in, then press **Sign in**. All accounts use the password `demo2026`. The session lasts for the browser tab. **Sign out** is in the profile menu at the top right. The browser remembers the last account, so the next visit opens a **Welcome back** card with **Continue as …** and **Switch account**, plus a link to remove the remembered account. **Switch account** is also in the profile menu at the top right and goes straight to the account picker. There is no role switcher inside the app, so switching always means signing in as the other account.
- **Each role sees only its sections.** The nav, command palette, shortcuts, console links and guided tour follow the same rules. The rules live in `SECTION_ACCESS` in `src/lib/permissions.ts`.

  | Section | Admin | Mine client | Contractor | Supervisor |
  |---|:-:|:-:|:-:|:-:|
  | Gate | ✓ | ✓ | | ✓ |
  | Offline sync | ✓ | | | ✓ |
  | Dashboard (scoped) | ✓ | ✓ | ✓ (own staff) | ✓ (own site) |
  | Worker register (scoped) | ✓ | ✓ | ✓ | ✓ |
  | Wristband lifecycle | ✓ | | ✓ (requests only) | ✓ |
  | Alerts | ✓ | | ✓ | ✓ |
  | Payroll export | ✓ | ✓ (read-only) | ✓ | |
  | Supervisor mobile app | ✓ | | | ✓ |
  | Architecture and delivery plan | ✓ | ✓ | | |

  For the full story, present as **Sion admin**: the guided tour covers every section, including a preview of the contractor view.
- **Play guided tour** (or press `G`): a ~90-second scripted walkthrough with lower-third captions and Pause / Next / End controls. It taps at the gate, cuts and restores the link, filters the dashboard, opens a worker, replaces a lost band, switches to the Contractor role and shows the alerts in French.
- **Light mode is the default.** The sun/moon switch in the top bar (or `D`) changes to dark mode for the whole demo, and the choice is remembered in this browser. Phone screens and the live 3D mine map stay dark in both themes.
- **Sound is muted by default.** Use the speaker button in the top bar to turn on the gate chimes and the sync whoosh.
- **Weak laptop or projector machine?** Open the URL with `?lite` (for example `http://localhost:4173/?lite`). This drops the 3D postprocessing (bloom, chromatic aberration, vignette) and keeps everything else.

| Key | Action |
|---|---|
| `T` | Tap at the gate (current scenario) |
| `O` | Cut the link / restore it |
| `R` | Cycle role (Sion admin → Mine client → Contractor → Supervisor) |
| `L` | Toggle English / French |
| `D` | Toggle light / dark mode |
| `G` | Start or stop the guided tour |
| `⌘K` / `Ctrl+K` | Command palette (sections, workers, bands, actions) |
| `?` | Shortcut sheet |
| `Esc` | Close any dialog |

## Workspace layout

After sign-in the demo is an app workspace, not a long scrolling page:

- **Sidebar** (collapsible, remembered per device; a slide-in drawer on phones) with the pages grouped as *Workforce* (Operations dashboard, Worker register, Wristbands, Alerts & payroll), *Simulations* (Gate simulation in 3D, Offline mode, Supervisor app) and *Platform* (Architecture). Live badges show open alerts and queued offline taps. Each role only gets the tabs it may open.
- **Header** with a breadcrumb, `⌘K` search, live headcount, site switcher, theme toggle and the account menu (Permissions, Settings, Switch account, Sign out).
- **Overview** home: greeting, the 3D wristband banner, live numbers, a card for every module the role can open, and recent gate activity.
- **Settings**: account, appearance (light/dark), language, sound, active site, and demo controls (simulate offline, shortcuts, replay intro).
- One page shows at a time, and the URL hash tracks it (`#/gate`, `#/settings`), so reload, back/forward and shared links work. A link to a page the role can't open lands on the Overview. The guided tour moves through the pages on its own.

## What is in the demo

| Section | Highlights |
|---|---|
| Loader + Overview | Particle-assembled wristband loader, then a glossy 3D band with a glowing NFC chip, ripple rings, dust and mouse parallax in the Overview banner. |
| Live gate simulator | 3D reader with LED ring and turnstile. Scenarios: valid, medical expired, blocked band, licence expiring in 6 days. Every tap logs a ULID event with device ID and timestamp. |
| Offline mode | Cut the link and taps keep working from the cached register. Events stack as encrypted cubes in a local queue, including one retry duplicate and one double entry. On restore they stream to AWS Cape Town in time order, are deduplicated on event ID + device ID + timestamp, and the conflict lands in the supervisor inbox. |
| Operations dashboard | The admin console, using the workspace's navigation: worker search (opens the profile) and notifications. Pastel KPI cards with deltas and sparklines; an on-site vs underground trend for Today / 7d / 30d / YTD; a workforce-mix donut; a 3D mine cross-section that stays dark, with live worker dots and an expandable map; compliance health; a "Needs attention" table (expiring / lapsed); live gate activity; hours per worker; and expiring documents. Clicking a contractor (donut, legend or map chip) or a mine level filters the whole console, and the 3D dots for the other contractors dim. |
| Worker register | Virtualised table of ~300 workers with search and filters. The profile drawer has compliance rings, documents, recent taps and the wristband panel. A POPIA note confirms that only expiry dates and fitness status are stored. |
| Wristband lifecycle | An explicit state machine (`src/lib/bandMachine.ts`) drawn in SVG. A token travels each transition, a reason code is captured, and the audit trail is typewritten. Replace locks the old band red and issues a new band to the same worker record. |
| Roles | The four roles re-theme the accent colour and apply the permission matrix (`src/lib/permissions.ts`). For example, the Contractor role sees only its own staff and gets "Request" buttons instead of "Issue"/"Block". |
| Alerts & payroll | A phone mock-up with chat and SMS alerts in EN/FR. The payroll export generates a real `.csv` and `.xlsx` (SheetJS) by period, contractor and site. |
| Supervisor app | An NFC scan screen, a result card, a quick block action and the offline queue counter. |
| Architecture | Animated field → edge → AWS Cape Town diagram with hover explanations, the ownership statement and the M1–M5 timeline. |

## Project structure

```
src/
  App.tsx                 loader, login vs app, Lenis, ambient ticker
  AppShell.tsx            signed-in workspace: sidebar + header + one page at a time
  components/shell/       sidebar, header, nav groups
  components/             logo, ripple, count-up, phone frame, toasts, flags…
  scenes/                 React Three Fiber scenes (lazy-loaded, paused off-screen)
  features/
    home/ settings/ gate/ offline/ dashboard/ register/ lifecycle/
    roles/ alerts/ payroll/ mobile/ architecture/ tour/ palette/ shortcuts/
  data/                   seeded RNG, ULIDs, name pools, deterministic generators
  store/useApp.ts         Zustand store: taps, queue, sync, bands, audit, alerts, roles
  lib/                    page navigation (nav.ts), band state machine, sync planner (dedupe + conflicts), permissions,
                          Web Audio synth, formatting (Africa/Johannesburg, en-GB / fr-FR)
  i18n/                   en.ts / fr.ts (every user-facing string)
```

## Deploy

The output is a static site in `dist/`.

**Vercel**: import the repo. Framework preset: *Vite*. Build command: `npm run build`. Output directory: `dist`. `vercel.json` adds long-lived caching for hashed assets.

**Cloudflare Pages (how this repo deploys)**: every push runs `.github/workflows/deploy.yml`. The workflow runs `npm ci` and `npm run build`, then deploys `dist/` to the Pages project `sion-workband`:
- A push to `main` updates production at https://sion-workband.pages.dev.
- A push to any other branch gets its own preview URL, `https://<branch>.sion-workband.pages.dev`.
- A failed type-check or build stops the deploy, so a broken build never goes live.
- To deploy again without a new push, use *Actions → Deploy to Cloudflare Pages → Run workflow* on GitHub.

The workflow needs two repository secrets:

| Secret | What it is |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID |
| `CLOUDFLARE_API_TOKEN` | An API token with **Account → Cloudflare Pages → Edit** permission |

`public/_headers` adds long-lived caching for hashed assets. A manual deploy from a laptop still works: `npx wrangler@3 pages deploy dist --project-name sion-workband --branch main`.

**Any static host**: upload the contents of `dist/`.

## Performance and accessibility notes

**Loading strategy**

| Measured on slow 4G | Before | After |
|---|---|---|
| Login page, first visit | 2.8 s | 1.7 s |
| Login page, repeat visit | 0.9 s | **0.1 s** (0 KB downloaded) |
| Sign-in to app, cached | 2.7–3.9 s | **0.9 s** |
| Sign-in to app, first visit (4 s to pick an account) | 3.0 s | **0.9 s** |
| With no connection, after one visit | does not load | **works fully** |

How it works:
- **The login page ships on its own.** Everything behind sign-in (sections, charts, 3D) is a separate chunk, `AppShell`. The main bundle dropped from 917 KB to 325 KB.
- **Idle-time prefetch.** While you pick an account, `src/lib/preload.ts` fetches the app chunk, then the hero and gate 3D scenes and the charts. Sign-in waits for that chunk instead of a fixed delay, so it is usually instant.
- **Offline cache (service worker).** `vite-plugin-pwa` (Workbox) precaches the app shell, code, Latin fonts and worker photos, so repeat visits load from the device and the demo runs with no connection. The service worker registers 3 s after load so it never competes with the first paint. Hashed files are cache-first. A new deploy is picked up automatically, and the page reloads once when the update activates.
- **HTTP caching.** In `public/_headers`, `/assets/*` is cached for a year as `immutable`. `index.html` and `sw.js` are `no-cache`, so every deploy is seen straight away.
- **Paint first, 3D second.** The Overview's headline and buttons render immediately with a lightweight placeholder. The WebGL scene starts once the browser is idle (`useAfterPaint`). 3D scenes exist only on the page that shows them and are released when you leave it.
- **The intro animation plays once per device.** Returning visitors go straight to the login page.

- 3D scenes are code-split and loaded on demand. DPR is clamped to 1–1.75, worker dots and particles are instanced, and each canvas stops rendering when it is off-screen.
- Shaders are compiled with `renderer.compileAsync` before the first frame, and each canvas fades in only once it is fully compiled.
- Sections below the hero mount as they approach the viewport (or on first interaction), which keeps startup light.
- Lighthouse (desktop, measured on an Intel iGPU laptop): FCP 0.5 s, LCP 1.2 s, CLS ≈ 0, Accessibility 100, Best Practices 100. Performance scores ~61, or ~65 with `?lite`. The remaining blocking time is WebGL shader compilation for the hero's postprocessing, which depends heavily on the GPU and driver. Expect higher scores on machines with a discrete GPU or Apple Silicon.
- `prefers-reduced-motion` is respected: static 3D, and fades instead of motion.
- Keyboard navigable, with visible focus rings, an ARIA live region for tap results and a skip link.
- Both themes pass an axe WCAG 2 AA audit of the full page. Accent and status colours are re-stepped in light mode so that text keeps at least 4.5:1 contrast.
- Charts use a categorical palette validated for colour-vision deficiency against the dark surface. Status colours always come with an icon or label.

## Known limitations

- SheetJS is installed from npm (`xlsx@0.18.5`). That version has known advisories in its file **parsing** code. The demo only **writes** files, so they do not apply here. If the project is taken further, switch to the SheetJS CDN build (`https://cdn.sheetjs.com/`), which needs a registry policy that allows tarball URLs.
- All data, including hours and payroll figures, is simulated.

## Icons and photos

- **Icons**: [Streamline](https://www.streamlinehq.com) Core free set, licensed CC BY 4.0. The icons come from the `@iconify-json/streamline` dev dependency. `node scripts/gen-icons.mjs` bundles only the icons the app uses into `src/components/icons/streamline.ts`. To add an icon, add it to the `MAP` in that script and run it again. Render icons with `<Icon name="…" />` from `src/components/icons/Icon.tsx`. The footer carries the required credit ("Free icons from Streamline"). Keep it.
- **Worker photos**: 47 synthetic faces from the SFHQ dataset (MIT, © 2022 David Beniaguev). They are AI-generated, so none of them shows a real person. They live in `public/avatars/` as 160 px WebP files, about 208 KB in total, alongside `LICENSE-SFHQ.txt`. `src/data/avatars.ts` deals them out deterministically, matching each face to the gender of the worker's first name. If an image fails to load, the avatar falls back to initials.
