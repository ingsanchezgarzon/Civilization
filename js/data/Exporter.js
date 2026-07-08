// Downloads the full telemetry history as JSON or CSV.
function download(filename, mime, content) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const Exporter = {
  toJSON(records) {
    download(
      `economic-evolution-log-${Date.now()}.json`, 'application/json',
      JSON.stringify({ exportedAt: new Date().toISOString(), recordCount: records.length, records }, null, 2),
    );
  },

  toCSV(records) {
    const metricKeys = [...new Set(records.flatMap(r => Object.keys(r.metrics)))];
    const header = ['id', 'ts', 'tick', 'type', 'event', 'actor', ...metricKeys.map(k => `m_${k}`)];
    const esc = v => {
      if (v === undefined || v === null) return '';
      const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = records.map(r =>
      [r.id, r.ts, r.tick, r.type, r.event, r.actor, ...metricKeys.map(k => esc(r.metrics[k]))].join(','),
    );
    download(`economic-evolution-log-${Date.now()}.csv`, 'text/csv', [header.join(','), ...rows].join('\n'));
  },
};
