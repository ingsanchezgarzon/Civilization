import { buildingsForEra, ERAS, BUILDINGS, RESOURCES } from '../config/eras.js';
import { WORKER_COST, WORKER_CAPACITY, WORKER_UPKEEP, RAIL_COST, DEMOLISH_REFUND } from '../config/constants.js';

const $ = id => document.getElementById(id);

const resName = key => RESOURCES[key] ? RESOURCES[key].name : key;

// Structured cost/benefit/tradeoff description, used for both the hover tooltip
// (plain text) and the click-through info modal (rendered as pros/cons lists).
function buildInfo(b, cost) {
  const info = { name: b.name, cost, desc: '', pros: [], cons: [] };
  if (b.cls === 'production') {
    const inputs = Object.entries(b.inputs || {});
    const outputs = Object.entries(b.outputs || {});
    const inTxt = inputs.length ? inputs.map(([k, q]) => `${q} ${resName(k)}`).join(' + ') : 'nothing (raw extractor)';
    const outTxt = outputs.map(([k, q]) => `${q} ${resName(k)}`).join(' + ');
    info.desc = `Converts ${inTxt} → ${outTxt}, every ${b.ticks} ticks.`;
    const inValue = inputs.reduce((s, [k, q]) => s + (RESOURCES[k]?.value || 0) * q, 0);
    const outValue = outputs.reduce((s, [k, q]) => s + (RESOURCES[k]?.value || 0) * q, 0);
    info.pros.push(`Adds value: ${inValue} → ${outValue} per cycle if fed reliably`);
    if (!inputs.length) info.pros.push(`Extractor — needs no input supply chain`);
    if (inputs.length) info.cons.push(`Sits idle and produces nothing if upstream inputs run out`);
    info.cons.push(`Ties up $${cost} and a tile for a ${b.ticks}-tick cycle; opportunity cost vs. other buildings you could afford instead`);
  } else if (b.cls === 'storage') {
    info.desc = `Stores up to ${b.capacity} units of any goods.`;
    info.pros.push(`Buffers supply/demand swings, smooths delivery, reduces bullwhip`);
    info.cons.push(`Produces no value itself — wasted spend if it's rarely filled`);
  } else if (b.cls === 'settlement') {
    info.desc = `Consumes demanded goods and converts them into population and delivered value.`;
    info.pros.push(`Grows population and delivered value — required to advance eras`);
    info.cons.push(`Consumes goods every cycle; unfed settlements stall your whole economy`);
  } else if (b.key === 'worker') {
    info.desc = `Mobile unit that carries goods between nodes.`;
    info.pros.push(`Carries up to ${WORKER_CAPACITY} units per trip`);
    info.cons.push(`Costs $${WORKER_UPKEEP}/tick upkeep even when idle`);
  } else if (b.key === 'rail') {
    info.desc = `Track tile that speeds up worker travel.`;
    info.pros.push(`Speeds up worker travel along the route`);
    info.cons.push(`Extra upfront spend per tile; only pays off on busy routes`);
  }
  return info;
}

function infoToTooltip(info) {
  const lines = [info.name, `Cost: $${info.cost}`, info.desc];
  for (const p of info.pros) lines.push(`+ ${p}`);
  for (const c of info.cons) lines.push(`- ${c}`);
  return lines.join('\n');
}

const TOOL_TOOLTIPS = {
  select: 'Inspect\nClick a tile to see its stock, workers, and status. No cost.',
  demolish: `Demolish\nRemove a placed building.\n+ Frees the tile\n- Refunds only ${Math.round(DEMOLISH_REFUND * 100)}% of its cost`,
};

export class HUD {
  constructor(game, evolution, modeCtrl) {
    this.game = game;
    this.evolution = evolution;
    this.modeCtrl = modeCtrl;
    this.input = null; // wired in main.js
    this.statusTimer = null;

    this.pendingTool = null;
    $('info-cancel').addEventListener('click', () => this.closeInfoModal());
    $('info-modal').addEventListener('click', e => { if (e.target.id === 'info-modal') this.closeInfoModal(); });
    $('info-accept').addEventListener('click', () => {
      if (!this.pendingTool) return;
      const key = this.pendingTool;
      this.closeInfoModal();
      $('toolbar').querySelectorAll('.tool-btn').forEach(b => b.classList.toggle('active', b.dataset.tool === key));
      if (this.input) this.input.tool = key;
    });

    this.buildToolbar();
    game.bus.on('era:changed', () => { this.buildToolbar(); this.applyTheme(); });
    game.bus.on('mode:changed', () => this.syncModeUI());
    game.bus.on('evolution:started', () => this.syncModeUI());
    game.bus.on('evolution:done', () => this.syncModeUI());

    $('btn-run-gens').addEventListener('click', () => {
      const n = Math.max(1, parseInt($('gen-count').value, 10) || 10);
      this.modeCtrl.defaultGenerations = n;
      if (this.game.state.mode === 'MANUAL') {
        this.status('Switch to Hybrid or Agentic mode to run AI generations.');
        return;
      }
      this.modeCtrl.runGenerations(n);
    });
    document.querySelectorAll('#mode-switch button').forEach(btn => {
      btn.addEventListener('click', () => {
        this.modeCtrl.defaultGenerations = Math.max(1, parseInt($('gen-count').value, 10) || 10);
        this.modeCtrl.setMode(btn.dataset.mode);
      });
    });
    this.applyTheme();
  }

  applyTheme() {
    const era = ERAS[this.game.state.eraIndex];
    document.documentElement.style.setProperty('--accent', era.theme.accent);
  }

  buildToolbar() {
    const { state } = this.game;
    const bar = $('toolbar');
    bar.innerHTML = '';
    const addSection = title => {
      const h = document.createElement('h3');
      h.textContent = title;
      bar.appendChild(h);
    };
    const addTool = (key, label, color, icon, cost, tooltip, onClick) => {
      const btn = document.createElement('button');
      btn.className = 'tool-btn';
      btn.dataset.tool = key;
      if (tooltip) btn.title = tooltip;
      btn.innerHTML = `<span class="swatch" style="background:${color}">${icon}</span>${label}` +
        (cost ? `<span class="cost">$${cost}</span>` : '');
      btn.addEventListener('click', () => onClick(btn));
      bar.appendChild(btn);
      return btn;
    };
    const activateImmediately = (key, btn) => {
      bar.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      if (this.input) this.input.tool = key;
    };

    addSection('Tools');
    addTool('select', 'Inspect', '#8494a8', '?', null, TOOL_TOOLTIPS.select,
      btn => activateImmediately('select', btn)).classList.add('active');
    if (this.input) this.input.tool = 'select';
    addTool('demolish', 'Demolish', '#e05555', 'X', null, TOOL_TOOLTIPS.demolish,
      btn => activateImmediately('demolish', btn));
    addSection('Units');
    const workerInfo = buildInfo({ key: 'worker' }, WORKER_COST);
    addTool('worker', 'Worker', '#eceff1', 'w', WORKER_COST, infoToTooltip(workerInfo),
      () => this.openInfoModal('worker', workerInfo));
    if (state.eraConfig.rail) {
      const railInfo = buildInfo({ key: 'rail' }, RAIL_COST);
      addTool('rail', 'Rail', '#c0b28a', '=', RAIL_COST, infoToTooltip(railInfo),
        () => this.openInfoModal('rail', railInfo));
    }
    addSection('Buildings');
    for (const b of buildingsForEra(state.eraIndex)) {
      const info = buildInfo(b, b.cost);
      addTool(b.key, b.name, b.color, b.icon, b.cost, infoToTooltip(info),
        () => this.openInfoModal(b.key, info));
    }
    this.syncModeUI();
  }

  openInfoModal(key, info) {
    this.pendingTool = key;
    $('info-title').textContent = info.name;
    $('info-cost').textContent = info.cost ? `Cost: $${info.cost}` : 'No cost';
    const prosHtml = info.pros.map(p => `<li class="pro">+ ${p}</li>`).join('');
    const consHtml = info.cons.map(c => `<li class="con">− ${c}</li>`).join('');
    $('info-body').innerHTML = `<p>${info.desc}</p>` +
      (info.pros.length ? `<h4>Benefits</h4><ul>${prosHtml}</ul>` : '') +
      (info.cons.length ? `<h4>Tradeoffs</h4><ul>${consHtml}</ul>` : '');
    $('info-modal').classList.remove('hidden');
  }

  closeInfoModal() {
    this.pendingTool = null;
    $('info-modal').classList.add('hidden');
  }

  syncModeUI() {
    const mode = this.game.state.mode;
    document.querySelectorAll('#mode-switch button').forEach(b =>
      b.classList.toggle('active', b.dataset.mode === mode));
    $('toolbar').classList.toggle('locked', mode === 'AGENTIC');
    $('btn-run-gens').disabled = mode === 'MANUAL' || this.evolution.running;
  }

  status(msg) {
    $('status-msg').textContent = msg;
    clearTimeout(this.statusTimer);
    if (msg) this.statusTimer = setTimeout(() => { $('status-msg').textContent = ''; }, 6000);
  }

  eraObjectiveText() {
    const { state } = this.game;
    const era = state.eraConfig;
    const demandTxt = era.demands.map(resName).join(' & ');
    let txt = `Deliver ${demandTxt} to settlements for value.`;
    if (era.advance) {
      const next = ERAS[state.eraIndex + 1];
      const newBuildings = Object.values(BUILDINGS)
        .filter(b => b.era === state.eraIndex + 1).map(b => b.name).join(', ');
      txt += ` Next era at ${era.advance.population} pop / ${era.advance.deliveredValue.toLocaleString()} value` +
        (newBuildings ? ` — unlocks ${newBuildings}${next?.rail && !era.rail ? ', Rail' : ''}` : '') + '.';
    } else {
      txt += ' Final era — push delivered value as high as possible.';
    }
    return txt;
  }

  update() {
    const { state } = this.game;
    $('era-name').textContent = state.eraConfig.name;
    $('tick-label').textContent = `tick ${state.tick}`;
    $('era-objective').textContent = this.eraObjectiveText();
    $('kpi-treasury').textContent = Math.round(state.treasury).toLocaleString();
    $('kpi-population').textContent = state.population;
    $('kpi-delivered').textContent = Math.round(state.stats.deliveredValue).toLocaleString();
    const lt = state.avgLeadTime();
    $('kpi-leadtime').textContent = lt ? `${lt.toFixed(1)}t` : '–';
    $('kpi-util').textContent = `${Math.round(state.stats.utilization * 100)}%`;
    $('kpi-bullwhip').textContent = state.stats.bullwhip || '–';

    const prog = this.evolution.progress;
    const box = $('evo-progress');
    if (this.evolution.running && prog) {
      box.classList.remove('hidden');
      if (prog.replaying) {
        const frac = prog.replayTotal ? prog.replayApplied / prog.replayTotal : 1;
        $('evo-bar').style.width = `${Math.round(frac * 100)}%`;
        $('evo-label').textContent =
          `Applying strategy: ${prog.replayApplied}/${prog.replayTotal}` +
          (prog.bestFitness !== null ? ` — best fitness ${prog.bestFitness}` : '');
      } else {
        const frac = ((prog.generation - 1) + prog.evaluated / prog.popSize) / prog.generations;
        $('evo-bar').style.width = `${Math.round(frac * 100)}%`;
        $('evo-label').textContent =
          `Generation ${prog.generation}/${prog.generations}` +
          (prog.bestFitness !== null ? ` — best fitness ${prog.bestFitness}` : '');
      }
    } else {
      box.classList.add('hidden');
    }
  }
}
