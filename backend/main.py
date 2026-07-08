"""FastAPI app — Sprint 1.

Run:  uvicorn backend.main:app --reload
The tick loop runs server-side (1 tick/sec) as an asyncio task; the React
frontend receives state pushes over the /ws websocket and issues mutations
via REST. TraceLogger runs inside the tick, invisible to the client API.
"""
from __future__ import annotations

import asyncio
import contextlib
from dataclasses import asdict

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .models import NodeRole, WorldState
from .simulation import SimulationEngine
from .trace_logger import TraceLogger

TICK_SECONDS = 1.0  # 1 real second == 1 in-game week

state = WorldState()
trace_logger = TraceLogger("traces/session.jsonl")
engine = SimulationEngine(state, logger=trace_logger)

app = FastAPI(title="Economic Evolution API")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)

_clients: set[WebSocket] = set()


def _snapshot() -> dict:
    return {
        "tick_id": state.tick_id,
        "player_gold": round(state.player_gold, 2),
        "player_reputation": round(state.player_reputation, 1),
        "nodes": [asdict(n) for n in state.nodes.values()],
        "edges": [asdict(e) for e in state.edges],
        "shipments": [asdict(s) for s in state.shipments],
    }


async def _tick_loop() -> None:
    while True:
        await asyncio.sleep(TICK_SECONDS)
        engine.tick()
        payload = _snapshot()
        for ws in list(_clients):
            try:
                await ws.send_json(payload)
            except Exception:
                _clients.discard(ws)


@app.on_event("startup")
async def _start() -> None:
    app.state.tick_task = asyncio.create_task(_tick_loop())


@app.on_event("shutdown")
async def _stop() -> None:
    app.state.tick_task.cancel()
    with contextlib.suppress(asyncio.CancelledError):
        await app.state.tick_task
    trace_logger.flush()


# ── REST mutation surface ────────────────────────────────────────────────

class NodeCreate(BaseModel):
    role: NodeRole
    x: int
    y: int
    forecasted_demand: int = 0


class EdgeCreate(BaseModel):
    source_id: str
    target_id: str
    lead_time: int = 1


class ForecastUpdate(BaseModel):
    demand: int


class DemandProfileUpdate(BaseModel):
    base_demand: int | None = None
    season_amplitude: float | None = None
    season_period: int | None = None
    trend_per_tick: float | None = None
    noise_std: float | None = None


@app.post("/nodes")
def create_node(body: NodeCreate):
    node = engine.add_node(body.role, body.x, body.y, body.forecasted_demand)
    return asdict(node)


@app.post("/edges")
def create_edge(body: EdgeCreate):
    return asdict(engine.add_edge(body.source_id, body.target_id, body.lead_time))


@app.patch("/nodes/{node_id}/forecast")
def update_forecast(node_id: str, body: ForecastUpdate):
    engine.set_forecast(node_id, body.demand)
    return {"ok": True}


@app.patch("/nodes/{node_id}/demand-profile")
def update_demand_profile(node_id: str, body: DemandProfileUpdate):
    node = state.nodes[node_id]
    for k, v in body.model_dump(exclude_none=True).items():
        setattr(node, k, v)
    return {"ok": True}


@app.get("/state")
def get_state():
    return _snapshot()


@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    await ws.accept()
    _clients.add(ws)
    try:
        await ws.send_json(_snapshot())
        while True:
            await ws.receive_text()  # keepalive; mutations go through REST
    except WebSocketDisconnect:
        _clients.discard(ws)
