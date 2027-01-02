import { streamUrl, telugu } from "./api.js";
import { cover } from "./covers.js";
import { gone } from "./telugu.js";
import { files, load, save, played, fullFor, ownReady } from "./store.js";
const audio = new Audio(); audio.preload = "auto";
export const P = { queue: [], at: -1, shuffle: false, repeat: "off", radio: true, playing: false, waiting: false, audio, sleep: null, from: "" };
const say = (n, d) => dispatchEvent(new CustomEvent(n, { detail: d }));
export const now = () => P.queue[P.at];
const keep = () => { save("queue", { queue: P.queue.slice(0, 300), at: P.at, shuffle: P.shuffle, repeat: P.repeat, radio: P.radio, vol: audio.volume }); say("deck"); };
let blob = "", fails = 0, ticket = 0, counted = "";
async function open(play = true, from = 0) {
  const t = now(), my = ++ticket; if (!t) return; audio.pause(); counted = ""; P.waiting = play; keep();
  if (blob) { URL.revokeObjectURL(blob); blob = ""; }
  let src; if (t.clip) await ownReady; if (my !== ticket) return; const mine = fullFor(t), copy = mine && (await files.get(mine.id).catch(() => null)); if (my !== ticket) return;
  if (copy) src = blob = URL.createObjectURL(copy.blob); else if (t.file) { const f = await files.get(t.id).catch(() => null); if (my !== ticket) return; if (!f) return broken("That file is no longer on this device."); src = blob = URL.createObjectURL(f.blob); } else if (t.src) src = t.src; else src = streamUrl(t.id);
  audio.src = src; if (from) audio.currentTime = from;
  lockScreen(t);
  if (play) audio.play().catch((e) => { if (e.name === "NotAllowedError") { P.waiting = false; say("deck"); } });
}
// Title and picture on the phone's lock screen
function lockScreen(t) {
  if (!("mediaSession" in navigator)) return; const set = (src) => now()?.id === t.id && (navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.film ? `${t.film}, ${t.artist}` : t.artist, album: "Paata", artwork: [{ src, sizes: "512x512" }] }));
  set(new URL(t.art || cover(t), document.baseURI).href);
}
function broken(msg) { P.waiting = false; if (++fails > 2 || P.queue.length < 2) { fails = 0; say("say", msg || "These songs won't play right now. Check your connection."); return say("deck"); } say("say", msg || `"${now().title}" wouldn't play, so it was skipped.`); next(); }
const mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function playList(list, i = 0, { shuffle } = {}) {
  if (!list.length) return; if (shuffle) P.shuffle = true; P.queue = [...list]; P.at = i;
  if (P.shuffle) { const first = shuffle ? null : P.queue.splice(i, 1)[0]; mix(P.queue); if (first) P.queue.unshift(first); P.at = 0; } fails = 0; open();
}
export const jump = (i) => { P.at = i; fails = 0; open(); };
export async function toggle() { if (!now()) return; if (!audio.src) return open(true, load("pos", 0)); if (audio.paused) audio.play().catch(() => {}); else audio.pause(); }
export async function next(ended) {
  if (ended && P.repeat === "one") { audio.currentTime = 0; counted = ""; return audio.play().catch(() => {}); }
  if (P.at + 1 < P.queue.length) { P.at++; return open(); }
  if (P.repeat === "all" && P.queue.length) { P.at = 0; return open(); }
  if (P.radio && P.queue.length) { const t = now(), have = new Set(P.queue.map((x) => x.id)), my = ticket; let more = []; try { const d = await telugu(), L = d.langs[t.genre] || d.langs.Telugu; more = t.kind ? d.full.filter((x) => x.kind === t.kind) : [...L.top, ...L.more]; } catch {}
    if (my !== ticket) return; more = mix(more.filter((x, i, a) => !have.has(x.id) && a.findIndex((y) => y.id === x.id) === i)).slice(0, 20); if (more.length) { P.queue.push(...more); P.at++; say("say", "Playing songs like the last one."); return open(); } }
  say("deck");
}
export function prev() { if (audio.currentTime > 4 || P.at < 1) { audio.currentTime = 0; return; } P.at--; open(); }
export const seek = (s) => { if (isFinite(s)) audio.currentTime = s; };
export const addNext = (t) => { if (!now()) return playList([t]); P.queue.splice(P.at + 1, 0, t); keep(); };
export const addLast = (t) => { if (!now()) return playList([t]); P.queue.push(t); keep(); };
export function remove(i) { if (i === P.at) return; P.queue.splice(i, 1); if (i < P.at) P.at--; keep(); }
export function move(i, d) { const j = i + d; if (j <= P.at || j >= P.queue.length || i <= P.at) return; [P.queue[i], P.queue[j]] = [P.queue[j], P.queue[i]]; keep(); }
export function shuffle() { P.shuffle = !P.shuffle; if (P.shuffle) P.queue = [...P.queue.slice(0, P.at + 1), ...mix(P.queue.slice(P.at + 1))]; keep(); }
export function repeat() { P.repeat = { off: "all", all: "one", one: "off" }[P.repeat]; keep(); }
export function radio() { P.radio = !P.radio; keep(); }
export function volume(v) { audio.volume = Math.max(0, Math.min(1, v)); keep(); }
let nap; export function sleep(min) { clearTimeout(nap); P.sleep = min ? Date.now() + min * 6e4 : null; if (min) nap = setTimeout(() => { audio.pause(); P.sleep = null; say("deck"); }, min * 6e4); say("deck"); }
audio.onplaying = () => { note("playing"); place(); P.playing = true; P.waiting = false; fails = 0; say("deck"); };
audio.onpause = () => { if (!audio.ended) note("paused"); P.playing = false; say("deck"); };
audio.onwaiting = () => { P.waiting = true; say("deck"); };
audio.onended = () => next(true);
audio.onerror = () => { if (audio.src && now()) broken(); };
let last = 0; audio.ontimeupdate = () => { const t = now(); if (!t) return; say("time"); if (audio.currentTime > 5 && counted !== t.id) { counted = t.id; played(t); } if (Math.abs(audio.currentTime - last) > 5) { last = audio.currentTime; save("pos", last); } };
// The player in the phone's notification bar and on the lock screen. It keeps working while another app is open.
const MS = navigator.mediaSession; function note(state) { if (MS) MS.playbackState = state; }
function place() { try { MS?.setPositionState?.({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: 1 }); } catch {} }
audio.onseeked = audio.ondurationchange = place;
const play = () => { if (audio.src) audio.play().catch(() => {}); else toggle(); };
if (MS) for (const [k, f] of Object.entries({ play, pause: () => audio.pause(), stop: () => audio.pause(), nexttrack: () => next(), previoustrack: prev, seekto: (d) => seek(d.seekTime) })) try { MS.setActionHandler(k, f); } catch {}
const s = load("queue", null); if (s?.queue?.length && !s.queue.some(gone)) { Object.assign(P, { queue: s.queue, at: Math.min(s.at, s.queue.length - 1), shuffle: s.shuffle, repeat: s.repeat || "off", radio: s.radio !== false }); audio.volume = s.vol ?? 1; }
