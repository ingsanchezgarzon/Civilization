"""SimulationEngine — fixed-order tick pipeline.

Each tick runs an ordered list of systems (plain callables taking WorldState).
Future sprints add systems without touching the engine:
    engine.systems.insert(0, disaster_system)   # Sprint 3: Disasters
    engine.systems.append(era_progression)      # Sprint 2: Eras
Mirrors the pipeline pattern of js/core/SimulationEngine.js
(disruptions -> node updates -> transport -> economy -> era check).
"""
from __future__ import annotations

import math
import random
from typing import Callable, List

from .models import Edge, Node, NodeRole, Shipment, WorldState
from .trace_logger import TraceLogger

System = Callable[[WorldState], None]


# ── Systems ──────────────────────────────────────────────────────────────

def demand_system(state: WorldState) -> None:
    """Sprint 2: realize each Market's demand for this tick.

    actual = base * (1 + amplitude * sin(2π·tick/period)) + trend·tick + noise
    Noise is drawn from a per-(seed, tick, grid-position) RNG so a replayed
    session with the same seed reproduces the exact demand trace — required
    for comparing human vs AI runs on identical demand curves. (Grid position
    is used instead of node_id because node_ids are random UUIDs.)
    """
    for node in state.nodes.values():
        if node.role is not NodeRole.MARKET:
            continue
        season = 1.0 + node.season_amplitude * math.sin(
            2 * math.pi * state.tick_id / max(1, node.season_period)
        )
        mean = node.base_demand * season + node.trend_per_tick * state.tick_id
        rng = random.Random(f"{state.rng_seed}:{state.tick_id}:{node.x}:{node.y}")
        node.actual_demand = max(0, round(rng.gauss(mean, node.noise_std)))

def production_system(state: WorldState) -> None:
    """Suppliers create raw goods; Factories convert inventory to finished goods
    (Sprint 1: conversion is 1:1, so it's a throughput cap, not a transform)."""
    for node in state.nodes.values():
        if node.role is NodeRole.SUPPLIER:
            node.inventory_level += node.production_rate


def transport_system(state: WorldState) -> None:
    """Advance in-transit shipments; deliver arrivals; dispatch new shipments
    downstream, respecting edge capacity and pull from forecasted demand."""
    # 1. Advance & deliver
    arrived, in_transit = [], []
    for s in state.shipments:
        s.ticks_remaining -= 1
        (arrived if s.ticks_remaining <= 0 else in_transit).append(s)
    state.shipments = in_transit
    for s in arrived:
        dest = state.nodes.get(s.destination_id)
        if dest:
            dest.inventory_level += s.quantity

    # 2. Dispatch: each node pushes inventory downstream up to edge capacity
    for node in state.nodes.values():
        if node.role is NodeRole.MARKET:
            continue  # markets are terminal
        for edge in state.edges_from(node.node_id):
            qty = min(node.inventory_level, edge.capacity)
            # Sprint 2: a Market pulls only what the player forecasted —
            # the forecast IS the order quantity. Guessing high builds
            # overstock; guessing low starves the market.
            target = state.nodes.get(edge.target_id)
            if target and target.role is NodeRole.MARKET:
                qty = min(qty, target.forecasted_demand + target.backlog_orders)
            if qty <= 0:
                continue
            node.inventory_level -= qty
            state.shipments.append(Shipment(
                quantity=qty,
                destination_id=edge.target_id,
                ticks_remaining=edge.lead_time,
            ))


def economy_system(state: WorldState) -> None:
    """Markets sell against ACTUAL demand (Sprint 2), not the forecast.
    Shortfall becomes backlog and costs gold + reputation (stockout);
    leftover Market inventory pays holding cost (overstock). Factories
    still pay holding cost on inventory."""
    for node in state.nodes.values():
        if node.role is NodeRole.MARKET:
            demand = node.actual_demand + node.backlog_orders
            sold = min(node.inventory_level, demand)
            node.inventory_level -= sold
            revenue = sold * node.sale_price
            node.cash_balance += revenue
            state.player_gold += revenue
            node.backlog_orders = demand - sold
            # Stockout: unmet units erode gold and reputation
            if node.backlog_orders > 0:
                penalty = node.backlog_orders * state.stockout_penalty
                node.cash_balance -= penalty
                state.player_gold -= penalty
                state.player_reputation = max(
                    0.0, state.player_reputation - node.backlog_orders * 0.1
                )
            # Overstock: leftover inventory at the market costs money
            hold = node.inventory_level * node.holding_cost
            node.cash_balance -= hold
            state.player_gold -= hold
        elif node.role is NodeRole.FACTORY:
            cost = node.inventory_level * node.holding_cost
            node.cash_balance -= cost
            state.player_gold -= cost


# ── Engine ───────────────────────────────────────────────────────────────

class SimulationEngine:
    def __init__(self, state: WorldState, logger: TraceLogger | None = None):
        self.state = state
        self.logger = logger
        self.systems: List[System] = [
            demand_system,
            production_system,
            transport_system,
            economy_system,
        ]

    def tick(self) -> WorldState:
        self.state.tick_id += 1
        for system in self.systems:
            system(self.state)
        if self.logger:
            self.logger.capture_tick(self.state)
        return self.state

    # ── Mutation surface (mirrors js/core/Actions.js: single entry point) ──

    def add_node(self, role: NodeRole, x: int, y: int, forecasted_demand: int = 0) -> Node:
        node = Node(role=role, x=x, y=y, forecasted_demand=forecasted_demand)
        self.state.nodes[node.node_id] = node
        return node

    def add_edge(self, source_id: str, target_id: str, lead_time: int = 1) -> Edge:
        if source_id not in self.state.nodes or target_id not in self.state.nodes:
            raise KeyError("both endpoints must exist")
        edge = Edge(source_id=source_id, target_id=target_id, lead_time=lead_time)
        self.state.edges.append(edge)
        return edge

    def set_forecast(self, node_id: str, demand: int) -> None:
        self.state.nodes[node_id].forecasted_demand = max(0, demand)
