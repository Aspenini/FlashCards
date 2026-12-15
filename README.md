# FlashCards

[![Deploy](https://github.com/Aspenini/FlashCards/actions/workflows/deploy.yml/badge.svg)](https://github.com/Aspenini/FlashCards/actions/workflows/deploy.yml)
[![GitHub Stars](https://img.shields.io/github/stars/Aspenini/FlashCards?style=flat)](https://github.com/Aspenini/FlashCards/stargazers)

<img width="256" height="256" alt="FlashCards" src="https://github.com/user-attachments/assets/c1baf0aa-698c-4f38-bfeb-f6bfcd60182e" />

Create, study, and print flashcard sets in the browser. SvelteKit 2 + Svelte 5, Bun, and TypeScript 7. Offline-capable PWA.

**Live:** [flashcards.aspenini.com](https://flashcards.aspenini.com)

## Quick Start

```bash
bun install
bun run dev      # dev server
bun run build    # production build → dist/
bun run check    # native TypeScript and Svelte diagnostics
bun test         # unit tests and bundled content validation
```

The GitHub Pages workflow runs the checks, unit tests and production build. To run the optional browser tests locally after building, use the following commands.

```bash
bunx playwright install chromium
bun run test:e2e # production browser tests, run after bun run build
```

Requires [Bun](https://bun.sh) and Node.js 22.12+ for the build tools. If Chrome is already installed, you can set `PLAYWRIGHT_CHANNEL=chrome` to use it for browser tests.

## Moderator Mode

1. Select a set and optional round in Study Setup. Enable Moderator Mode, then choose players or teams and configure scoring. The defaults are one point per toss-up or bonus, a one-point penalty and no timer.
2. Add names and open **Audience display** in a second window on the same device. Move that window to a projector or second screen. It shows the current prompt, card image, timer and scores. Keep the moderator window private.
3. Start, pause or reset the countdown when ready. Time expiring leaves the decision with the moderator. Award one winner per question, apply penalties, or use **Edit** to enter a signed score adjustment. **Undo** reverses an entry on the current card.
4. **Next as bonus** reserves the next card in the same round for the toss-up winner. **Unanswered** records a question without a winner. **Skip** sets aside a card without score entries. Selecting all rounds keeps rounds in numerical order and shuffles within each round.
5. Use **Save & exit** to pause. **Resume competition** in Study Setup restores the saved card order, clues, clock and score history. Reopen the audience display after resuming. The app keeps one active competition per browser profile. Completing it clears that checkpoint and shows final standings and round statistics.

## Storage and recovery

FlashCards uses IndexedDB for all saved data, including theme and category preferences. **Previous versions and deleted sets** on the home page lets you restore the most recent backup of a changed or deleted set as a separate copy.

Drafts save automatically per set, with one draft for new sets. Complete or remove incomplete cards before saving. Data stays in this browser profile. Clearing site data also removes local backups, so export important sets to JSON.

After the service worker installs during an online production visit, app pages, bundled decks and PDF code are cached for offline use.

## Answer Syntax

`(A/B)` for interchangeable words, `[X]` for optional parts. Groups can nest up to 24 levels with at most 256 variations. Malformed or oversized expressions display literally. For example, `(GAMETE[S]/SEX CELLS)` matches "GAMETE", "GAMETES", or "SEX CELLS".

## Stack

- **Bun** — install, test runner, scripts
- **TypeScript 7** — native compiler via the `ts-native` alias, with TypeScript 6 for `svelte-check`
- **SvelteKit 2 + Svelte 5** — file-based routing, runes, static adapter
- **Vite 7** — bundler
- Client-only PWA (GitHub Pages), IndexedDB for sets, backups, drafts, competitions and preferences
