"""TraceLogger — per-tick, per-node operational trace capture.

Writes newline-delimited JSON (JSONL) via a buffered background-friendly
appender. JSONL was chosen over SQLite for Sprint 1 because it is
append-only (crash-safe), trivially converted to a DataFrame
(`pd.read_json(path, lines=True)`), and easy to ship to a real DB later.

Schema per record (exact, per research spec):
    tick_id, node_id, node_role, cash_balance, inventory_level,
    pipeline_incoming, backlog_orders, forecasted_demand,
    actual_demand, forecast_error, player_reputation      (Sprint 2)

forecast_error = forecasted_demand - actual_demand (Markets; positive =
over-forecast/overstock risk, negative = under-forecast/stockout risk).
This is the core signal for the Bullwhip Bayesian Network.
"""
from __future__ import annotations

import json
import threading
from pathlib import Path
from typing import List

from .models import WorldState


class TraceLogger:
    def __init__(self, path: str | Path = "traces/session.jsonl", flush_every: int = 50):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._buffer: List[str] = []
        self._flush_every = flush_every
        self._lock = threading.Lock()

    def capture_tick(self, state: WorldState) -> None:
        """Snapshot every node at the current tick. Called once per tick,
        after all systems have run, so the record reflects end-of-tick state."""
        records = []
        for node in state.nodes.values():
            records.append(json.dumps({
                "tick_id": state.tick_id,
                "node_id": node.node_id,
                "node_role": node.role.value,
                "cash_balance": round(node.cash_balance, 4),
                "inventory_level": node.inventory_level,
                "pipeline_incoming": state.incoming_pipeline(node.node_id),
                "backlog_orders": node.backlog_orders,
                "forecasted_demand": node.forecasted_demand,
                "actual_demand": node.actual_demand,
                "forecast_error": node.forecasted_demand - node.actual_demand,
                "player_reputation": round(state.player_reputation, 2),
            }))
        with self._lock:
            self._buffer.extend(records)
            if len(self._buffer) >= self._flush_every:
                self._flush_locked()

    def flush(self) -> None:
        with self._lock:
            self._flush_locked()

    def _flush_locked(self) -> None:
        if not self._buffer:
            return
        with self.path.open("a", encoding="utf-8") as f:
            f.write("\n".join(self._buffer) + "\n")
        self._buffer.clear()
