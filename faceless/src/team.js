// The "AI team": one shared event bus that every agent reports to.
// The CLI prints these events; the dashboard streams them to the browser.
const { EventEmitter } = require("events");

const AGENTS = [
  { id: "aadhya", name: "Aadhya", role: "Manager" },
  { id: "kiran", name: "Kiran", role: "Scout" },
  { id: "kavya", name: "Kavya", role: "Writer" },
  { id: "swathi", name: "Swathi", role: "Voice" },
  { id: "ravi", name: "Ravi", role: "Visuals" },
  { id: "srinu", name: "Srinu", role: "Editor" },
  { id: "lakshmi", name: "Lakshmi", role: "Packager" },
  { id: "teja", name: "Teja", role: "Analyst" },
];

class Team extends EventEmitter {
  constructor() {
    super();
    this.state = Object.fromEntries(AGENTS.map((a) => [a.id, { ...a, status: "idle", task: "", progress: 0 }]));
    this.log = [];
  }

  // status: idle | working | done | error
  set(id, patch) {
    Object.assign(this.state[id], patch);
    this.emit("event", { type: "agent", agent: this.state[id] });
  }

  // A message in the team channel, e.g. Aadhya -> Kavya.
  say(from, to, text) {
    const msg = { type: "chat", time: new Date().toTimeString().slice(0, 8), from: this.state[from].name, to: to ? this.state[to].name : "team", text };
    this.log.push(msg);
    this.emit("event", msg);
  }

  // Runs one agent's job with status bookkeeping around it.
  async job(id, task, fn) {
    this.say("aadhya", id === "aadhya" ? null : id, `${this.state[id].name}, ${task}`);
    this.set(id, { status: "working", task, progress: 0 });
    try {
      const out = await fn((p) => this.set(id, { progress: Math.round(p * 100) }));
      this.set(id, { status: "done", progress: 100 });
      this.say(id, "aadhya", `Done: ${task}`);
      return out;
    } catch (err) {
      this.set(id, { status: "error", task: err.message });
      this.say(id, "aadhya", `Failed: ${task} (${err.message})`);
      throw err;
    }
  }
}

module.exports = { Team, AGENTS };
