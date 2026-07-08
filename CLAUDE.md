# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Economic Evolution — The Supply Chain Game of Life": a browser-based grid simulation combining
cellular-automaton visuals with a multi-agent supply-chain economy. Player manages workers,
production, storage, and transport across 4 progressive "Eras" (Ancient → Medieval → Modern →
Contemporary), each unlocking more complex N-to-N supply chains. Full design intent is in
`architecture.md` (Spanish GDD) — read it for game/economy rules before changing simulation logic.

## Running the game

No build step, no package manager, no dependencies — plain ES modules loaded directly by the
browser. Serve the directory with any static file server and open `index.html`, e.g.:

```
npx serve .
# or
python -m http.server 8000
```

There are no tests, linter, or build/bundle commands configured in this repo.

## Architecture

Everything is wired together in `js/main.js`, which owns the fixed-timestep game loop (driven by
`setInterval` so it keeps running in background tabs; `requestAnimationFrame` only handles redraws).

**Core context object**: most systems/engines receive a `game = { state, logger, bus }` context
object rather than importing globals. `bus` may be `null` for headless AI evaluation runs.

- `core/GameState.js` — all mutable world state (grid, nodes, workers, treasury, stats, RNG).
  Uses a seeded mulberry32 RNG for determinism. Fully `serialize()`/`deserialize()`-able — this is
  what makes headless AI evaluation possible (see below).
- `core/Grid.js`, `entities/Node.js`, `entities/Worker.js` — grid cells, node types
  (Resource/Production/Storage/Settlement), and mobile worker agents.
- `core/SimulationEngine.js` — the per-tick pipeline, in fixed order:
  `disruptions -> node updates -> transport -> economy -> era check`. This same engine is reused
  both for the live game and for headless evolutionary evaluation.
- `core/EventBus.js` — minimal pub/sub used for telemetry (`data/Logger.js` → `data/LogPanel.js`)
  and UI wiring. Not used by the simulation systems themselves.
- `core/Actions.js` — the single mutation surface for placing buildings/workers/rail. Called both
  by direct user input (`ui/InputController.js`) and by the AI (`ai/EvolutionEngine.js`), so player
  and AI actions are logged identically (`actor: 'HUMAN'` vs `actor: 'AI'`).

### Three modes (`modes/ModeController.js`)

- **Manual** — player places everything via `InputController`.
- **Agentic** — `ai/EvolutionEngine.js` runs a genetic algorithm entirely: for each individual it
  deserializes a snapshot of current state, applies a `Genome`'s genes via `Actions`, ticks a
  throwaway `SimulationEngine` headlessly for `EVAL_TICKS`, and scores fitness as
  `deliveredValue + 0.5*profit - 2*avgLeadTime` (see GDD §5). Survivors crossover/mutate
  (`ai/Genome.js`) into the next generation. Evolution is chunked across animation frames via a
  per-frame ms budget (`update(budgetMs)`) so the UI never blocks; the live game world is frozen
  while this runs. The winning genome's genes are then replayed against the *live* game context so
  they get logged/rendered normally.
- **Hybrid** — player seeds the initial layout, then triggers N generations of AI optimization on
  top of it, then regains control.

### Telemetry

`data/Logger.js` records every PM decision and supply-chain event (see log shape/fields in
`architecture.md` §6) to `bus`; `data/LogPanel.js` renders/filters them live; `data/Exporter.js`
exports the full log as JSON/CSV (buttons in the topbar). Treat the logger as the source of truth
for "why did the AI/economy do X" — most systems emit a log entry alongside any state mutation.

### Config

`config/constants.js` (grid size, treasury, tick rate, AI eval ticks) and `config/eras.js` (per-era
rules/unlocks) centralize tunable parameters — check there before hardcoding values elsewhere.
