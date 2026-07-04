# Sea of Fun 🐟 — Mediterranean Party Game

A mobile-first, single-file web party game themed around fish and marine life of the
Israeli Mediterranean coast.

## Play

Open `index.html` in any modern browser (no build step, no server needed).
Tailwind CSS is loaded from its CDN; core gameplay layout also works offline
thanks to built-in fallback styles.

## Species photos

Heads Up cards show real photos of each species, loaded at runtime from
Wikipedia / Wikimedia Commons via the CORS-enabled MediaWiki `pageimages`
API (each deck entry carries its Wikipedia article title in the `wiki`
field). The URL map is cached in `localStorage` for a week and images are
preloaded while the "get ready" screen is up. If the device is offline or
a photo is missing, the card falls back to its styled emoji icon.

## Game modes

| Mode | Style | Deck |
|------|-------|------|
| Heads Up · Pros | Landscape, phone on forehead | Israeli market fish (Denis, Lokus, Buri, Barbunia…) |
| Heads Up · Kids | Landscape, phone on forehead | Easy marine life (Dolphin, Sea Turtle, Octopus…) with Hebrew |
| Heads Up · Free Dive | Landscape, phone on forehead | 40 creatures free divers meet off the Israeli coast — sharks, rays, morays, lionfish, cuttlefish, monk seal… |
| Marine Trivia | Portrait, multiple choice | Local fish knowledge questions |

## Controls

- **Round length**: 60s / 90s / 120s selector on the main menu.
- **Heads Up**: tap the **right** half of the screen for *Correct* (green flash),
  the **left** half for *Pass* (red flash). Score summary at time-up.
- **Trivia**: tap an answer, get instant green/red feedback, auto-advance.
  The timer runs in the background; final score shows when time is up.

## Tests

End-to-end tests run the real game in headless Chromium via
[Playwright](https://playwright.dev). They stub the two external calls
(Tailwind CDN + Wikipedia API) with request interception, so the suite is
hermetic — no network, fully deterministic — and covers the menu, all game
flows, deck integrity, and the photo/emoji-fallback logic.

```bash
npm install
npx playwright install --with-deps chromium   # first run only
npm test
```

## Continuous integration & deployment

`.github/workflows/ci.yml` runs the Playwright suite on every pull request
and on pushes to `master`. Once tests pass on `master`, it publishes
`index.html` to **GitHub Pages** using the official Pages actions.

To enable it (one time): repo **Settings → Pages → Build and deployment →
Source → GitHub Actions**. After that, every green push auto-deploys to
`https://haimw.github.io/fish-up/`.
