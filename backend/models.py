"""Domain models for Economic Evolution — Sprints 1–2.

Pure data structures, no I/O. The SimulationEngine mutates these;
the TraceLogger reads them. Keep this file dependency-free so future
sprints (Eras, Disasters) can extend without touching the engine.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from typing import Dict, List
from uuid import uuid4


class NodeRole(str, Enum):
    SUPPLIER = "Supplier"
    FACTORY = "Factory"
    MARKET = "Market"


@dataclass
class Shipment:
    """Goods in transit along an edge. Arrives when ticks_remaining hits 0."""
    quantity: int
    destination_id: str
    ticks_remaining: int = 1


@dataclass
class Node:
    role: NodeRole
    x: int
    y: int
    node_id: str = field(default_factory=lambda: f"node-{uuid4().hex[:8]}")

    # Operational state (the digital exhaust surface)
    cash_balance: float = 0.0
    inventory_level: int = 0
    backlog_orders: int = 0
    forecasted_demand: int = 0  # player-set production/order target
    actual_demand: int = 0      # Sprint 2: realized demand this tick (Markets)

    # Sprint 2 demand-profile tunables (Markets only)
    base_demand: int = 5            # mean demand per tick
    season_amplitude: float = 0.5   # ±fraction of base swung by the season
    season_period: int = 20         # ticks per full seasonal cycle
    trend_per_tick: float = 0.0     # linear drift in mean demand
    noise_std: float = 1.0          # gaussian noise on top

    # Tunables — future Eras override these per-role
    production_rate: int = 5        # Supplier: units created per tick
    processing_rate: int = 5        # Factory: units converted per tick
    holding_cost: float = 0.5       # per unit of inventory per tick
    sale_price: float = 3.0         # Market: gold per unit sold


@dataclass
class Edge:
    source_id: str
    target_id: str
    lead_time: int = 1              # ticks in transit
    capacity: int = 10              # max units shipped per tick
    edge_id: str = field(default_factory=lambda: f"edge-{uuid4().hex[:8]}")


@dataclass
class WorldState:
    """The whole mutable simulation state. Serializable by design."""
    nodes: Dict[str, Node] = field(default_factory=dict)
    edges: List[Edge] = field(default_factory=list)
    shipments: List[Shipment] = field(default_factory=list)
    tick_id: int = 0
    player_gold: float = 1000.0
    player_reputation: float = 100.0  # Sprint 2: eroded by stockouts
    rng_seed: int = 42                # deterministic demand realization
    stockout_penalty: float = 1.0     # gold + reputation lost per unmet unit

    def edges_from(self, node_id: str) -> List[Edge]:
        return [e for e in self.edges if e.source_id == node_id]

    def incoming_pipeline(self, node_id: str) -> int:
        return sum(s.quantity for s in self.shipments if s.destination_id == node_id)
