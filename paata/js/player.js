import { streamUrl, telugu, ytFor, ytBad } from "./api.js";
import { cover } from "./covers.js";
import { gone } from "./telugu.js";
import { files, load, save, played, fullFor, ownReady } from "./store.js";
const audio = new Audio(); audio.preload = "auto";
// Full film songs play in YouTube's own player, which stays visible. "tube" gives it the same controls as an audio element.
// It opens only after "Play full song" is pressed, and stays in use until "Close YouTube". Songs without a full version are audio.
let yt, ytReady, want = false, vid = "", loaded = "", vol = 1, tick;
const tube = { get src() { return loaded; }, get currentTime() { return yt?.getCurrentTime?.() || 0; }, set currentTime(s) { yt?.seekTo?.(s, true); }, get duration() { return yt?.getDuration?.() || 0; }, get paused() { return yt?.getPlayerState?.() !== 1; }, get ended() { return yt?.getPlayerState?.() === 0; }, play: async () => yt?.playVideo?.(), pause: () => yt?.pauseVideo?.(), get volume() { return vol; }, set volume(v) { vol = v; yt?.setVolume?.(v * 100); } };
export const warm = () => (ytReady ||= new Promise((ok, no) => {
  const fail = () => { ytReady = null; no(new Error("YouTube's player didn't load.")); }, late = setTimeout(fail, 20000);
  window.onYouTubeIframeAPIReady = () => { yt = new YT.Player("tube", { width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: { onReady: () => { clearTimeout(late); ok(); }, onStateChange: (e) => state(e.data), onError: () => vid && clipInstead() } }); };
  const s = Object.assign(document.createElement("script"), { src: "https://www.youtube.com/iframe_api" }); s.onerror = fail; document.head.append(s);
}));
function state(n) { if (!vid) return; clearInterval(tick); if (n === 1) { P.playing = true; P.waiting = false; fails = 0; yt.setVolume(vol * 100); note("playing"); tick = setInterval(onTime, 400); say("deck"); } else if (n === 2) { P.playing = false; note("paused"); say("deck"); } else if (n === 0) next(true); }
export const onYouTube = () => !!vid;
// Phones pause YouTube's player while another app is open. So Paata plays the clips as its own audio there, which keeps the
// phone's music popup, and coming back carries on with the full song from the same second.
const PHONE = /Android|iPhone|iPad/i.test(navigator.userAgent);
let away = null, left = "", start = 0; // away: where the full song was left, whether it was paused in the popup, and whether another song was picked there
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { left = vid && P.playing ? vid : ""; if (PHONE && vid && (P.playing || P.waiting)) { away = { at: P.at, vid: loaded === vid ? vid : "", time: P.playing ? tube.currentTime : start }; open(); } return; }
  const a = away; if (!a) { if (left && left === vid && !P.playing) yt?.playVideo?.(); return; } away = null; if (a.moved) return open(!a.stop); P.at = a.at; if (!a.vid) return open(!a.stop, a.time);
  ticket++; audio.pause(); audio.removeAttribute("src"); vid = loaded = a.vid; P.playing = false; P.waiting = !a.stop; lockScreen(now()); keep(); if (!a.stop) yt.playVideo();
});
export function playFull() { const t = now(); if (!t) return; want = true; open(); }
export function closeFull() { want = false; open(); }
function clipInstead() { ytBad(vid); say("say", "YouTube won't play this one, so here is the clip."); open(); }
export const P = { queue: [], at: -1, shuffle: false, repeat: "off", radio: true, playing: false, waiting: false, get audio() { return vid ? tube : audio; }, sleep: null, from: "" };
const say = (n, d) => dispatchEvent(new CustomEvent(n, { detail: d }));
export const now = () => P.queue[P.at];
const keep = () => { save("queue", { queue: P.queue.slice(0, 300), at: P.at, shuffle: P.shuffle, repeat: P.repeat, radio: P.radio, vol }); say("deck"); };
let blob = "", fails = 0, ticket = 0, counted = "";
async function open(play = true, from = 0) {
  const t = now(), my = ++ticket; if (!t) return; audio.pause(); counted = ""; P.waiting = play; keep();
  if (blob) { URL.revokeObjectURL(blob); blob = ""; }
  clearInterval(tick); if (loaded || away) yt?.[away ? "pauseVideo" : "stopVideo"]?.(); start = from; vid = loaded = ""; P.playing = false;
  let src; if (t.clip) { await ownReady; if (!ytFor(t)) await telugu().catch(() => {}); } if (my !== ticket) return; const mine = fullFor(t), copy = mine && (await files.get(mine.id).catch(() => null)); if (my !== ticket) return;
  if (copy) src = blob = URL.createObjectURL(copy.blob); else if (t.file) { const f = await files.get(t.id).catch(() => null); if (my !== ticket) return; if (!f) return broken("That file is no longer on this device."); src = blob = URL.createObjectURL(f.blob); } else if (t.src) src = t.src; else src = streamUrl(t.id);
  const known = copy ? "" : ytFor(t), full = want && !away ? known : ""; if (known) warm().catch(() => {}); if (!away) document.body.classList.toggle("vid", !!full);
  if (full) { audio.removeAttribute("src"); vid = full; lockScreen(t); say("deck"); try { await warm(); } catch { if (my === ticket) clipInstead(); return; } if (my !== ticket) return; loaded = full; return yt[play ? "loadVideoById" : "cueVideoById"]({ videoId: full, startSeconds: from }); }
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
export async function toggle() { if (!now()) return; const a = P.audio; if (!a.src) return open(true, load("pos", 0)); if (a.paused) a.play().catch(() => {}); else a.pause(); }
export async function next(ended) {
  if (ended && P.repeat === "one") { P.audio.currentTime = 0; counted = ""; return P.audio.play().catch(() => {}); }
  if (P.at + 1 < P.queue.length) { P.at++; return open(); }
  if (P.repeat === "all" && P.queue.length) { P.at = 0; return open(); }
  if (P.radio && P.queue.length) { const t = now(), have = new Set(P.queue.map((x) => x.id)), my = ticket; let more = []; try { const d = await telugu(), L = d.langs[t.genre] || d.langs.Telugu; more = t.kind ? d.full.filter((x) => x.kind === t.kind) : [...L.top, ...L.more]; } catch {}
    if (my !== ticket) return; more = mix(more.filter((x, i, a) => !have.has(x.id) && a.findIndex((y) => y.id === x.id) === i)).slice(0, 20); if (more.length) { P.queue.push(...more); P.at++; say("say", "Playing songs like the last one."); return open(); } }
  say("deck");
}
export function prev() { if (P.audio.currentTime > 4 || P.at < 1) { P.audio.currentTime = 0; return; } P.at--; open(); }
export const seek = (s) => { if (isFinite(s)) P.audio.currentTime = s; };
export const addNext = (t) => { if (!now()) return playList([t]); P.queue.splice(P.at + 1, 0, t); keep(); };
export const addLast = (t) => { if (!now()) return playList([t]); P.queue.push(t); keep(); };
export function remove(i) { if (i === P.at) return; P.queue.splice(i, 1); if (i < P.at) P.at--; keep(); }
export function move(i, d) { const j = i + d; if (j <= P.at || j >= P.queue.length || i <= P.at) return; [P.queue[i], P.queue[j]] = [P.queue[j], P.queue[i]]; keep(); }
export function shuffle() { P.shuffle = !P.shuffle; if (P.shuffle) P.queue = [...P.queue.slice(0, P.at + 1), ...mix(P.queue.slice(P.at + 1))]; keep(); }
export function repeat() { P.repeat = { off: "all", all: "one", one: "off" }[P.repeat]; keep(); }
export function radio() { P.radio = !P.radio; keep(); }
export function volume(v) { tube.volume = audio.volume = Math.max(0, Math.min(1, v)); keep(); }
let nap; export function sleep(min) { clearTimeout(nap); P.sleep = min ? Date.now() + min * 6e4 : null; if (min) nap = setTimeout(() => { if (away) away.stop = true; P.audio.pause(); P.sleep = null; say("deck"); }, min * 6e4); say("deck"); }
audio.onplaying = () => { note("playing"); place(); P.playing = true; P.waiting = false; fails = 0; say("deck"); };
audio.onpause = () => { if (vid) return; if (!audio.ended) note("paused"); P.playing = false; say("deck"); };
audio.onwaiting = () => { P.waiting = true; say("deck"); };
audio.onended = () => next(true);
audio.onerror = () => { if (audio.getAttribute("src") && now()) broken(); };
let last = 0; audio.ontimeupdate = () => !vid && onTime();
function onTime() { const audio = P.audio, t = now(); if (!t) return; say("time"); if (audio.currentTime > 5 && counted !== t.id) { counted = t.id; played(t); } if (!vid && Math.abs(audio.currentTime - last) > 5) { last = audio.currentTime; save("pos", last); } };
// The player in the phone's notification bar and on the lock screen. It keeps working while another app is open.
const MS = navigator.mediaSession; function note(state) { if (MS) MS.playbackState = state; }
function place() { const audio = P.audio; try { MS?.setPositionState?.({ duration: audio.duration, position: Math.min(audio.currentTime, audio.duration), playbackRate: 1 }); } catch {} }
audio.onseeked = audio.ondurationchange = place;
const halt = () => { if (away) away.stop = true; P.audio.pause(); };
const play = () => { if (away) away.stop = false; if (P.audio.src) P.audio.play().catch(() => {}); else toggle(); };
if (MS) for (const [k, f] of Object.entries({ play, pause: halt, stop: halt, nexttrack: () => { if (away) away.moved = true; next(); }, previoustrack: () => { if (away) away.moved = P.audio.currentTime <= 4 && P.at > 0 || away.moved; prev(); }, seekto: (d) => seek(d.seekTime) })) try { MS.setActionHandler(k, f); } catch {}
const s = load("queue", null); if (s?.queue?.length && !s.queue.some(gone)) { Object.assign(P, { queue: s.queue, at: Math.min(s.at, s.queue.length - 1), shuffle: s.shuffle, repeat: s.repeat || "off", radio: s.radio !== false }); vol = audio.volume = s.vol ?? 1; }
