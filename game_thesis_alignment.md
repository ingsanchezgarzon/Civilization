# Supply Chain Evolution: Game Mechanics vs. Thesis Traces

## The Prime Directive
The player must NEVER know they are participating in an AI thesis experiment. The game must be marketed and played purely as a fun, challenging "Economic Evolution and Automation" strategy game. 

## The Core Gameplay Loop (The "Fun")
1. **Build:** Players place nodes on a grid (Suppliers, Factories, Warehouses, Retailers).
2. **Connect:** Players draw supply routes.
3. **Manage:** Players set pricing, order quantities, and forecast demand.
4. **Survive:** The game throws random events (weather, pirates, market crashes).
5. **Evolve:** Players earn tech points to upgrade to the next era (Antique -> Medieval -> Industrial -> Contemporary).

## The Data Exhaust (The "Thesis")
While the player plays, the backend `TelemetryLogger` silently captures state data every "tick" (e.g., every in-game month). This data perfectly maps to the 2019 IB2M invariants for causal prediction.

| Game Mechanic (Player's View) | Telemetry Captured (Thesis View) | Thesis Relevance (IB2M / Causal Network) |
| :--- | :--- | :--- |
| Upgrading a warehouse to hold more goods | `node_inv_capacity`, `cash_reserves` | Measures **Resource Adaptability** and buffering strategy. |
| Player ignores a market demand spike | `node_backlog_spikes`, `lost_sales` | Tracks the **Bullwhip Effect** and forecast accuracy. |
| Player over-orders from a cheap supplier | `pipeline_volume`, `cash_burn_rate` | Evaluates **Risk vs. Cost Trade-offs** (Kraljic matrix dynamics). |
| Player delegates ordering to an "Auto-Manager" | `agent_control_toggle`, `ai_efficiency` | Tests human-AI delegation and **Agentic Governance**. |

## The Target Output
The goal of this game is to generate CSV/JSON logs containing millions of rows of human-decision traces under stress. These logs will be fed into our Bayesian Network and Agentic AI (Claude 2026) to see if the AI can predict a player's impending "bankruptcy" or "supply chain collapse" 50 ticks before it happens.