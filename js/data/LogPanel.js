// Real-time telemetry panel: renders log records as they are emitted,
// filterable by database type (PM / SUPPLY_CHAIN).
const MAX_DOM_ENTRIES = 400;

export class LogPanel {
  constructor(bus) {
    this.list = document.getElementById('log-list');
    this.filter = 'ALL';
    bus.on('log:new', rec => this.append(rec));
    document.querySelectorAll('#log-filters button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#log-filters button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.filter = btn.dataset.filter;
        this.applyFilter();
      });
    });
  }

  append(rec) {
    const div = document.createElement('div');
    div.className = `log-entry ${rec.type}`;
    div.dataset.type = rec.type;
    const metrics = Object.entries(rec.metrics)
      .map(([k, v]) => `${k}=${typeof v === 'number' ? Math.round(v * 100) / 100 : v}`)
      .join('  ');
    div.innerHTML =
      `<div class="head"><span class="tick">[TICK ${rec.tick}]</span> ${rec.event} ` +
      `<span class="actor-${rec.actor}">(${rec.actor})</span></div>` +
      (metrics ? `<div class="metrics">${metrics}</div>` : '');
    if (this.filter !== 'ALL' && rec.type !== this.filter) div.style.display = 'none';

    const nearBottom = this.list.scrollHeight - this.list.scrollTop - this.list.clientHeight < 60;
    this.list.appendChild(div);
    while (this.list.children.length > MAX_DOM_ENTRIES) this.list.firstChild.remove();
    if (nearBottom) this.list.scrollTop = this.list.scrollHeight;
  }

  applyFilter() {
    for (const el of this.list.children) {
      el.style.display = (this.filter === 'ALL' || el.dataset.type === this.filter) ? '' : 'none';
    }
    this.list.scrollTop = this.list.scrollHeight;
  }
}
