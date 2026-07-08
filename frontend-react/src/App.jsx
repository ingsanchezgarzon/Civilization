// Sprint 1 frontend baseline: click grid to place nodes, click two nodes to
// draw an edge. State is server-authoritative — this component only renders
// what the /ws socket pushes and issues REST mutations.
import { useEffect, useRef, useState } from "react";

const API = "http://localhost:8000";
const CELL = 40, COLS = 20, ROWS = 14;
const COLORS = { Supplier: "#4a9eff", Factory: "#ffb347", Market: "#6fdc8c" };

export default function App() {
  const [world, setWorld] = useState({ tick_id: 0, player_gold: 0, player_reputation: 100, nodes: [], edges: [], shipments: [] });
  const [tool, setTool] = useState("Supplier"); // Supplier | Factory | Market | Edge | Forecast
  const [edgeSrc, setEdgeSrc] = useState(null);
  const wsRef = useRef(null);

  useEffect(() => {
    const ws = new WebSocket(API.replace("http", "ws") + "/ws");
    ws.onmessage = (e) => setWorld(JSON.parse(e.data));
    wsRef.current = ws;
    return () => ws.close();
  }, []);

  const nodeAt = (x, y) => world.nodes.find((n) => n.x === x && n.y === y);

  async function onCellClick(x, y) {
    const existing = nodeAt(x, y);
    if (tool === "Forecast") {
      if (!existing || (existing.node_role || existing.role) !== "Market") return;
      const v = window.prompt(
        `Forecast for this Market (last actual demand: ${existing.actual_demand})`,
        existing.forecasted_demand
      );
      if (v === null || isNaN(parseInt(v, 10))) return;
      await fetch(`${API}/nodes/${existing.node_id}/forecast`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ demand: parseInt(v, 10) }),
      });
    } else if (tool === "Edge") {
      if (!existing) return;
      if (!edgeSrc) return setEdgeSrc(existing.node_id);
      await fetch(`${API}/edges`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source_id: edgeSrc, target_id: existing.node_id }),
      });
      setEdgeSrc(null);
    } else if (!existing) {
      await fetch(`${API}/nodes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: tool, x, y, forecasted_demand: tool === "Market" ? 5 : 0 }),
      });
    }
  }

  const px = (n) => ({ cx: n.x * CELL + CELL / 2, cy: n.y * CELL + CELL / 2 });

  return (
    <div style={{ fontFamily: "system-ui", padding: 16 }}>
      <h2>
        Economic Evolution — Week {world.tick_id} · Gold {world.player_gold} · Reputation{" "}
        <span style={{ color: world.player_reputation < 50 ? "#d33" : "#2a7" }}>
          {world.player_reputation}
        </span>
      </h2>
      {["Supplier", "Factory", "Market", "Edge", "Forecast"].map((t) => (
        <button key={t} onClick={() => { setTool(t); setEdgeSrc(null); }}
          style={{ marginRight: 8, fontWeight: tool === t ? "bold" : "normal" }}>{t}</button>
      ))}
      <svg width={COLS * CELL} height={ROWS * CELL} style={{ border: "1px solid #ccc", display: "block", marginTop: 12 }}>
        {[...Array(COLS * ROWS)].map((_, i) => {
          const x = i % COLS, y = Math.floor(i / COLS);
          return <rect key={i} x={x * CELL} y={y * CELL} width={CELL} height={CELL}
            fill="transparent" stroke="#eee" onClick={() => onCellClick(x, y)} style={{ cursor: "pointer" }} />;
        })}
        {world.edges.map((e) => {
          const a = world.nodes.find((n) => n.node_id === e.source_id);
          const b = world.nodes.find((n) => n.node_id === e.target_id);
          if (!a || !b) return null;
          return <line key={e.edge_id} {...{ x1: px(a).cx, y1: px(a).cy, x2: px(b).cx, y2: px(b).cy }}
            stroke="#888" strokeWidth={2} markerEnd="url(#arrow)" />;
        })}
        <defs>
          <marker id="arrow" markerWidth={8} markerHeight={8} refX={20} refY={4} orient="auto">
            <path d="M0,0 L8,4 L0,8 z" fill="#888" />
          </marker>
        </defs>
        {world.nodes.map((n) => (
          <g key={n.node_id} onClick={() => onCellClick(n.x, n.y)} style={{ cursor: "pointer" }}>
            <circle {...px(n)} r={14} fill={COLORS[n.node_role || n.role]}
              stroke={edgeSrc === n.node_id ? "#000" : "none"} strokeWidth={2} />
            <text x={px(n).cx} y={px(n).cy + 4} textAnchor="middle" fontSize={10}>{n.inventory_level}</text>
            {(n.node_role || n.role) === "Market" && (
              <text x={px(n).cx} y={px(n).cy + 26} textAnchor="middle" fontSize={9}
                fill={n.backlog_orders > 0 ? "#d33" : "#555"}>
                F{n.forecasted_demand}/D{n.actual_demand}{n.backlog_orders > 0 ? ` !${n.backlog_orders}` : ""}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
