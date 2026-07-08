export class EventBus {
  constructor() { this.listeners = new Map(); }

  on(event, fn) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    const arr = this.listeners.get(event);
    if (arr) this.listeners.set(event, arr.filter(f => f !== fn));
  }

  emit(event, payload) {
    const arr = this.listeners.get(event);
    if (arr) for (const fn of arr) fn(payload);
  }
}
