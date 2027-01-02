import { streamUrl, trending, telugu } from "./api.js";
import { files, load, save, played } from "./store.js";
const audio = new Audio(); audio.preload = "auto";
// Songs from YouTube play in YouTube's own player, which has to stay visible. This gives it the same controls as an audio element.
let yt, ytReady, loaded = "", vol = 1, tick;
const tube = { get src() { return loaded && loaded === now()?.yt ? loaded : ""; }, get currentTime() { return yt?.getCurrentTime?.() || 0; }, set currentTime(s) { yt?.seekTo?.(s, true); }, get duration() { return yt?.getDuration?.() || 0; }, get paused() { return yt?.getPlayerState?.() !== 1; }, play: async () => yt?.playVideo?.(), pause: () => yt?.pauseVideo?.(), get volume() { return vol; }, set volume(v) { vol = v; yt?.setVolume?.(v * 100); } };
export const warm = () => (ytReady ||= new Promise((ok, no) => {
  const fail = () => { ytReady = null; no(new Error("YouTube's player didn't load. Check your connection.")); }, late = setTimeout(fail, 20000);
  window.onYouTubeIframeAPIReady = () => { yt = new YT.Player("tube", { width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0, origin: location.origin }, events: { onReady: () => { clearTimeout(late); ok(); }, onStateChange: (e) => state(e.data), onError: () => now()?.yt && broken() } }); };
  const s = Object.assign(document.createElement("script"), { src: "https://www.youtube.com/iframe_api" }); s.onerror = fail; document.head.append(s);
}));
function state(n) { if (!now()?.yt) return; if (n === 1) { P.playing = true; P.waiting = false; fails = 0; yt.setVolume(vol * 100); clearInterval(tick); tick = setInterval(onTime, 400); say("deck"); } else { clearInterval(tick); if (n === 2) { P.playing = false; say("deck"); } if (n === 0) next(true); } }
export const P = { queue: [], at: -1, shuffle: false, repeat: "off", radio: true, playing: false, waiting: false, get audio() { return now()?.yt ? tube : audio; }, sleep: null };
const say = (n, d) => dispatchEvent(new CustomEvent(n, { detail: d }));
export const now = () => P.queue[P.at];
const keep = () => { save("queue", { queue: P.queue.slice(0, 300), at: P.at, shuffle: P.shuffle, repeat: P.repeat, radio: P.radio, vol }); say("deck"); };
let blob = "", fails = 0, ticket = 0, counted = "";
async function open(play = true, from = 0) {
  const t = now(), my = ++ticket; if (!t) return; audio.pause(); if (!t.yt) { clearInterval(tick); yt?.stopVideo?.(); loaded = ""; } document.body.classList.toggle("vid", !!t.yt); P.playing = false; counted = ""; P.waiting = play; keep();
  if (blob) { URL.revokeObjectURL(blob); blob = ""; }
  if (t.yt) { audio.removeAttribute("src"); try { await warm(); } catch (e) { if (my === ticket) { P.waiting = false; say("say", e.message); say("deck"); } return; } if (my !== ticket) return; loaded = t.yt; return yt[play ? "loadVideoById" : "cueVideoById"]({ videoId: t.yt, startSeconds: from }); }
  let src; if (t.file) { const f = await files.get(t.id).catch(() => null); if (my !== ticket) return; if (!f) return broken("That file is no longer on this device."); src = blob = URL.createObjectURL(f.blob); } else src = streamUrl(t.id);
  audio.src = src; if (from) audio.currentTime = from;
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: "Paata", artwork: t.art ? [{ src: t.art, sizes: "480x480" }] : [] });
  if (play) audio.play().catch((e) => { if (e.name === "NotAllowedError") { P.waiting = false; say("deck"); } });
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
  if (P.radio && P.queue.length) { const t = now(), have = new Set(P.queue.map((x) => x.id)), my = ticket; let more = []; try { if (t.yt) more = (await telugu()).top; else more = await trending(t.genre && !t.file ? { genre: t.genre } : {}); if (!t.yt && more.filter((x) => !have.has(x.id)).length < 5) more = more.concat(await trending()); } catch {}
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
export function volume(v) { vol = Math.max(0, Math.min(1, v)); audio.volume = vol; tube.volume = vol; keep(); }
let nap; export function sleep(min) { clearTimeout(nap); P.sleep = min ? Date.now() + min * 6e4 : null; if (min) nap = setTimeout(() => { P.audio.pause(); P.sleep = null; say("deck"); }, min * 6e4); say("deck"); }
audio.onplaying = () => { P.playing = true; P.waiting = false; fails = 0; say("deck"); };
audio.onpause = () => { if (now()?.yt) return; P.playing = false; say("deck"); };
audio.onwaiting = () => { P.waiting = true; say("deck"); };
audio.onended = () => next(true);
audio.onerror = () => { if (audio.getAttribute("src") && now() && !now().yt) broken(); };
let last = 0; function onTime() { const audio = P.audio; const t = now(); if (!t) return; say("time"); if (audio.currentTime > 5 && counted !== t.id) { counted = t.id; played(t); } if (Math.abs(audio.currentTime - last) > 5) { last = audio.currentTime; save("pos", last); } } audio.ontimeupdate = () => !now()?.yt && onTime();
if ("mediaSession" in navigator) for (const [k, f] of Object.entries({ play: toggle, pause: toggle, nexttrack: () => next(), previoustrack: prev, seekto: (d) => seek(d.seekTime) })) try { navigator.mediaSession.setActionHandler(k, f); } catch {}
const s = load("queue", null); if (s?.queue?.length) { Object.assign(P, { queue: s.queue, at: Math.min(s.at, s.queue.length - 1), shuffle: s.shuffle, repeat: s.repeat || "off", radio: s.radio !== false }); audio.volume = vol = s.vol ?? 1; document.body.classList.toggle("vid", !!now()?.yt); }
