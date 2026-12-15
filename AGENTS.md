# board_games

Final-scoring sheets for heavy euro board games. One static page, no backend,
no accounts. All scoring runs in the browser.

Write comments, commits and docs in **English**. The only Russian in this repo
is product content: `ru:` values inside `Translated` records. Never translate
those.

Stack: Vite + Preact + TypeScript, prerendered to static HTML at build time
and hydrated in the browser. It was Next.js + React until the 2026-12 revision;
it moved because one static page was shipping 264 KB of framework JS.

## Commands

```bash
npm run dev            # http://localhost:5173/board_games/  (base, not /)
npm run lint           # eslint (strictTypeChecked, hooks, jsx-a11y) + stylelint
npm run typecheck      # tsc --noEmit
npm test               # vitest: *.test.ts in node, *.test.tsx in happy-dom
npm run test:coverage  # thresholds in vite.config.ts; do not lower them
npm run test:e2e       # builds, then Playwright + axe (local only, not in CI)
npm run knip           # unused files / exports / dependencies
npm run format         # prettier --write .
npm run build          # prerendered static site into out/
npm run check          # format:check, lint, typecheck, knip, test, build
```

CI runs lint → typecheck → test → build. All four must pass to deploy. Do not
edit `.github/` without being asked.

Git hooks are installed by `npm install` (`prepare`): pre-commit runs
lint-staged. There is deliberately no pre-push hook: pushes happen from
environments where npm is not on PATH, and CI runs the same gates anyway.

### Check on a clean tree before you push

Generated files can hide a problem CI will hit. Wipe them and run the gates:

```bash
rm -rf out coverage node_modules/.vite
npm run lint && npm run typecheck && npm test && npm run build
```

`types/assets.d.ts` gives every image import its `{ src, width, height }` type;
the image-dimensions plugin in `vite.config.ts` produces that shape. Keep the
two in step.

## Where things live

| I want to change                           | File                                 |
| ------------------------------------------ | ------------------------------------ |
| Which games exist (name, box art, BGG id)  | `src/data/games.ts`                  |
| How a game scores — its rows and maths     | `src/scoring/games/<id>.ts`          |
| An expansion's rows and accent colour      | `expansions:` in the same file       |
| Rulebook wording and art in a token dialog | `src/scoring/rules/<id>.ts`          |
| A new kind of scoring maths                | `src/scoring/fields.ts`              |
| Which expansions are on, and persistence   | `src/scoring/expansions.ts`          |
| The page itself                            | `src/app/App.tsx`                    |
| Entry, hydration, prerender, `<head>`      | `src/main.tsx`                       |
| Build, image plugin, test projects         | `vite.config.ts`                     |
| How the sheet is assembled                 | `src/components/ScoringPanel.tsx`    |
| One sheet row: token, label, input cells   | `src/components/SheetRow.tsx`        |
| The expansion chips above the sheet        | `src/components/ExpansionChips.tsx`  |
| Sheet state: active rows, totals, winner   | `src/components/useScoreSheet.ts`    |
| The token and its rules dialog             | `src/components/RuleToken.tsx`       |
| Reading localStorage-backed state          | `src/components/useExternalStore.ts` |
| Any interface string                       | `src/i18n/ui.ts` (all three locales) |
| The ru/zh word for a game term             | `CLAUDE.md` → Terminology glossary   |
| A visual style                             | `src/app/styles/<section>.css`       |
| Component art                              | `src/assets/rules/<id>/<field>.webp` |

`src/app/globals.css` declares nothing: it is a table of contents of `@import`s
into `src/app/styles/`, and the order of those imports is what the cascade
depends on. Edit the section file, not the index.

## Architecture — do not renegotiate this

`src/scoring/` is the core: plain data and pure functions. `src/components/`
is the UI. The core never imports Preact and never imports from `components/`
or `app/`. Keep it that way — it is why the maths is testable.

Hard rules:

- **Do not add new folders or layers under `src/`.** The five that exist —
  `app`, `components`, `data`, `i18n`, `scoring` — are the whole architecture.
  Outside `src/`, `e2e/` holds the Playwright specs and `types/` the ambient
  declarations.
- **Do not add runtime dependencies.** `preact` is the only one and
  `dependencies` stays at that single entry. Dev dependencies are fine.
- **Preact is not React.** Three differences already bit this codebase:
  - `onChange` on a text input is the native change event and fires on blur.
    Use `onInput`.
  - A controlled input is not forced back to its state. If the handler
    rewrites the value (sanitising), write it back to the element too — see
    `SheetRow`.
  - `preact/compat`'s `useSyncExternalStore` ignores the server snapshot, which
    breaks hydration of the prerendered page. Use `useExternalStore`.
- **The prerendered markup must equal the first client render.** Anything read
  from the browser (localStorage, navigator) goes through `useExternalStore`
  with a server snapshot; never read it during render.
- **Build fields from the factories** in `src/scoring/fields.ts`. Do not write
  a `score()` by hand — if no factory fits, add a factory.
- **Do not invent rulebook text.** It is quoted from the official English
  booklet. See `CLAUDE.md` for the procedure; a field with no rule is fine and
  falls back to its letter.
- **Do not weaken the registry types** to make an error go away.

## Invariants the machine checks

`src/data/games.ts` is the source of truth for which games exist. `GameId` is
derived from it, and `src/scoring/registry.ts` is keyed by `GameId`.

**The compiler catches**, so fix the data and never loosen the type:

- a game in the catalogue with no entry in `src/scoring/registry.ts`;
- an entry holding the wrong game's definition — the key is tied to the
  definition's own id through `GameScoringDefinition<K>`;
- a rules key that matches no field of that game. `GameFieldRules<G>` is keyed
  by `FieldIdOf<G>`, so `tsc` even suggests the intended id.

**`src/scoring/integrity.test.ts` catches** what types cannot state — duplicate
field ids between a base game and its expansions, a missing locale on any label
or rule, a malformed accent colour, an impossible player range. A failure there
is a data mistake; the message names the game and the id.

**ESLint catches** an import of Preact/React or of the UI layer from
`src/scoring/` or `src/data/`.

**`src/scoring/all-games.test.ts` catches** behaviour every game must share in
every expansion setup: an empty sheet scores zero, any input yields a whole
number, a total does not depend on column order. A new game gets these for free.

Rules are registered as an optional map on purpose: a game may ship without
dressed rules, and the token then falls back to its letter.

## Two kinds of context for `score()`

A field's `score()` takes two optional arguments beyond its own cell:

- `values` — the rest of **this player's** column. Almost every field needs
  nothing more; `createScaledByCountsField` uses it.
- `players` — **every** column on the sheet. It exists for one category only:
  Wingspan's nectar, where the points depend on how you place against the other
  players, not on your own number. `createMajorityField` uses it.

`useScoreSheet` passes both. Do not reach for `players` unless the rulebook
really scores a majority — a field that can be computed from one column must be.

## Adding a game

1. Box art into `src/assets/games/<id>.<ext>`, entry into `src/data/games.ts`.
2. `src/scoring/games/<id>.ts` exporting a `GameScoringDefinition`.
3. Register it in `src/scoring/registry.ts` — `tsc` will demand this.
4. `npm test` — the integrity and all-games tests check the rest.
5. If it adds a new kind of maths, a component test in
   `src/components/ScoringPanel.test.tsx` and an e2e case in
   `e2e/scoring.spec.ts` are expected.

## Tests

- Core logic (`src/scoring/`, `src/i18n/`): `*.test.ts`, node environment.
- Components: `*.test.tsx` beside the component, happy-dom, Testing Library.
  Render through `renderWithLocale` from `src/test-utils.tsx`.
  `src/test-setup.ts` resets every module-level store after each test, as a
  page reload would. A new store needs a `reset…ForTests` export and a line
  there.
- E2E: `e2e/*.spec.ts`, against `vite preview` of the real build. The fixture
  in `e2e/fixtures.ts` fails any test that logs a console error.

Rules text and icons are a separate pass. See `CLAUDE.md`.
