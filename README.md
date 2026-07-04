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
