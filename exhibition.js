// Local prototype only. This does not assign server order or synchronize devices.
export class Exhibition {
  constructor({ max = 30, seats = 25, minimum = 60000, duration = 180000, intro = 5000 } = {}) {
    if (!Number.isInteger(max) || max < 1 || max > 30 || !Number.isInteger(seats) || seats < 0 || seats > 25 || seats > max || max-seats > 5 || minimum < 0 || duration < minimum || intro < 0) throw new Error('전시 설정이 올바르지 않습니다.');
    Object.assign(this, { max, seats, minimum, duration, intro });
    this.archive = new Map(); this.queue = []; this.active = []; this.lastSeen = new Map();
    this.introducing = null;
  }
  enqueue(work) {
    if (!work.id || this.archive.has(work.id)) return false;
    this.archive.set(work.id, work); this.queue.push(work.id); return true;
  }
  tick(now, recycle = false) {
    this.active = this.active.filter(item => now - item.enteredAt < this.duration);
    if (this.introducing && !this.active.some(item => item.id === this.introducing.id)) this.introducing = null;
    if (this.introducing && now >= this.introducing.until) this.introducing = null;
    if (this.introducing) return;
    if (!this.queue.length && recycle) {
      const visible = new Set(this.active.map(item => item.id));
      const eligible = [...this.archive.keys()].filter(id => !visible.has(id));
      eligible.sort((a,b) => (this.lastSeen.get(a) ?? -Infinity) - (this.lastSeen.get(b) ?? -Infinity) || a.localeCompare(b));
      if (eligible.length) this.queue.push(eligible[0]);
    }
    if (!this.queue.length) return;
    if (this.active.length >= this.max) {
      const oldest = this.active.filter(item => now-item.enteredAt >= this.minimum).sort((a,b) => a.enteredAt-b.enteredAt)[0];
      if (!oldest) return;
      this.active = this.active.filter(item => item.id !== oldest.id);
    }
    const id = this.queue.shift();
    const occupied = new Set(this.active.map(item => item.slot));
    const slot = Array.from({length:this.max}, (_,i)=>i).find(i=>!occupied.has(i));
    this.active.push({ id, slot, enteredAt:now });
    this.lastSeen.set(id, now);
    this.introducing = { id, until:now+this.intro };
  }
}
