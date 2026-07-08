// Structured telemetry store. Every decision and supply-chain event —
// human or AI — flows through here. Records:
//   { id, ts, tick, type: 'PM'|'SUPPLY_CHAIN', event, actor, metrics: {...} }
export class Logger {
  constructor(bus = null) {
    this.bus = bus;
    this.records = [];
    this.nextId = 1;
  }

  log(record) {
    record.id = this.nextId++;
    record.ts = Date.now();
    record.actor = record.actor || 'SYSTEM';
    record.metrics = record.metrics || {};
    this.records.push(record);
    this.bus?.emit('log:new', record);
    return record;
  }
}
