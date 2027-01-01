// The video agent. It works the way a small production team would:
//   read the brief -> write -> direct -> rehearse (voice and timing) -> check -> wait for notes -> revise
import { uid } from "./store.js";
import { newScene, newProject, text, splitScript } from "./templates.js";
import { prepare, elementBox, avatarBox, RATIOS } from "./render.js";
import { BUILTIN, voices, defaultVoice, scriptLang, voiceById } from "./voice.js";
import { PRESENTERS } from "./puppet.js";
import { iconFor } from "./icons.js";

/* ---- 1. Read the brief ---- */
const KINDS = [["tutorial", /\b(how to|tutorial|lesson|teach|step[- ]by[- ]step|guide)\b/i], ["launch", /\b(launch|introduc|announc|new product|new app|unveil|promo|advert|\bad\b|sell)/i], ["greeting", /\b(welcome|greet|thank|birthday|festival|invite|invitation)/i], ["notice", /\b(notice|safety|awareness|warning|remind|health tip)/i], ["story", /\b(story|history|journey|biography)\b/i], ["explainer", /./]];
const TONES = [["funny", /funny|humou?r|witty|comic/i], ["exciting", /excit|energetic|upbeat|punchy|hype/i], ["calm", /calm|gentle|sooth|slow/i], ["formal", /formal|professional|corporate|serious/i], ["friendly", /./]];
const WORDS = { ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, "forty-five": 45, sixty: 60, ninety: 90, one: 1, two: 2, three: 3, half: 0.5, a: 1 };
const LENGTH = /\b(\d+(?:\.\d+)?|forty-five|ten|fifteen|twenty|thirty|forty|sixty|ninety|one|two|three|half a|a)[ -]*(seconds?|secs?|s|minutes?|mins?|m)\b/i;
export function readBrief(raw, opt = {}) {
  const b = raw.trim(), m = b.match(LENGTH); let seconds = opt.seconds || 40;
  if (m) { const k = m[1].toLowerCase().replace("half a", "half"), n = +m[1] || WORDS[k] || 1; seconds = /^m/i.test(m[2]) ? n * 60 : n; }
  seconds = Math.max(12, Math.min(180, seconds));
  const kind = KINDS.find(([, r]) => r.test(b))[0], tone = TONES.find(([, r]) => r.test(b))[0];
  const ratio = opt.ratio || (/\b(reel|short|shorts|tiktok|story format|vertical|tall|portrait|phone screen)\b/i.test(b) ? "9:16" : /\bsquare\b/i.test(b) ? "1:1" : "16:9");
  const audience = (b.match(/\bfor (?:the |our |my )?((?!free|sale|a |an |\d)[\w' -]{3,40}?)(?=[,.;:]|\s(?:about|with|in|that|who|using|to|on)\b|$)/i) || [])[1]?.trim() || "";
  let topic = b.split(/(?<=[.!?])\s|\n/)[0].replace(LENGTH, " ").replace(/^\s*(please |can you |could you |i want |i need |we need )*(to )?(create|make|build|generate|produce|write|give me|do)?\s*(me |us )?/i, "")
    .replace(/^(a|an|the)?\s*((short|quick|vertical|tall|square|wide|funny|friendly|upbeat|professional|exciting|calm|instagram|youtube|whatsapp|linkedin|marketing|product|promo)\s+)*(explainer|video|reel|clip|tutorial|ad|advert|short|lesson|story|notice|intro|announcement|launch)?\s*(video|reel|clip)?\s*(about|on|for|explaining|introducing|showing|announcing|of|that explains|to explain|where)?\s*/i, "")
    .replace(/,?\s*(in a |with a |keep it |make it )?(friendly|funny|upbeat|professional|calm|exciting|energetic|formal|serious|gentle|warm)( and \w+)?( tone| style| voice)?\.?\s*$/i, "").replace(/\s+/g, " ").trim().replace(/[.!?]$/, "");
  if (topic.length < 3) topic = b.replace(/[.!?]+$/, "");
  const facts = b.split(/(?<=[.!?])\s+|\n+|;/).slice(1).map((s) => s.replace(/^[-*•\d.)\s]+/, "").trim()).filter((s) => s.length > 6);
  const presenter = PRESENTERS.find((p) => new RegExp(`\\b${p.name}\\b`, "i").test(b))?.id || opt.presenter || null;
  return { raw: b, seconds, kind, tone, ratio, audience, topic, facts, presenter, lang: opt.lang || scriptLang(b) || "en", scenes: Math.max(3, Math.min(10, Math.round(seconds / 9))) };
}

/* ---- 2. Write ---- */
const ARC = { tutorial: "Scene 1 says what the viewer will be able to do. The middle scenes are the steps, in order. The last scene says how to check it worked.", launch: "Scene 1 hooks the viewer with the problem. The middle scenes show what it does and why it helps. The last scene says what to do next.", greeting: "Scene 1 greets the viewer. The middle scenes say why this matters. The last scene ends warmly.", notice: "Scene 1 says what to watch for. The middle scenes give clear actions. The last scene repeats the one thing to remember.", story: "Scene 1 opens on a moment. The middle scenes move forward in time. The last scene says what it means today.", explainer: "Scene 1 hooks the viewer with a question or problem. The middle scenes explain one idea each. The last scene says what to do next." };
export const writerPrompt = (b) => `Video request: "${b.raw.slice(0, 1800)}"
Topic: ${b.topic}.${b.audience ? ` Audience: ${b.audience}.` : ""} Tone: ${b.tone}.
Write exactly ${b.scenes} scenes. For each scene write two lines:
TITLE: at most 5 words shown on screen
SAY: what the presenter says out loud, about ${Math.round((b.seconds * 2.35) / b.scenes)} words, full sentences
${ARC[b.kind]} Use only facts from the request. Do not invent prices, numbers, names, websites or phone numbers.`;
export function parseScenes(out) {
  const res = []; let cur = null;
  for (let l of out.replace(/[*#_`]/g, "").split("\n")) {
    l = l.trim(); const m = l.match(/^(?:scene\s*\d+\s*[:.-]?\s*)?(title|say)\s*:\s*(.*)$/i);
    if (m && /title/i.test(m[1])) { cur = { title: m[2].replace(/^["“]|["”]$/g, "").trim(), say: "" }; res.push(cur); }
    else if (m) { cur ||= (res.push({ title: "", say: "" }), res.at(-1)); cur.say = m[2].replace(/^["“]|["”]$/g, "").trim(); }
    else if (cur && l && !/^scene\s*\d+/i.test(l) && cur.say) cur.say += " " + l;
  }
  return res.filter((s) => s.say);
}
// A small model sometimes makes up figures or leaves blanks. Anything the brief didn't say is cut.
export function honest(scenes, brief) {
  const known = new Set((brief.raw.match(/\d+(?:[.,]\d+)?/g) || [])), bad = (s) => /\[[^\]]*\]|https?:|www\.|\.com\b/i.test(s) || (s.match(/\d+(?:[.,]\d+)?/g) || []).some((n) => !known.has(n) && !(brief.kind === "tutorial" && +n <= 10)) || /\b(money[- ]back|guarantee|award[- ]winning|clinically|scientifically)\b/i.test(s) && !/guarantee|award|clinic|scien/i.test(brief.raw);
  let cut = 0;
  const out = scenes.map((s) => { const parts = s.say.match(/[^.!?।]+[.!?।]*/g) || [s.say], ok = parts.filter((x) => !bad(x)); cut += parts.length - ok.length; return { title: bad(s.title) ? "" : s.title, say: ok.join("").trim() }; }).filter((s) => s.say);
  return { scenes: out, cut };
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// No-download writer: fills a proven structure with the brief's own words, and invents nothing.
export function quickWrite(b) {
  const t = b.topic.replace(/^(our|my|your|the|a|an)\s+/i, (x) => x.toLowerCase()), T = cap(t.replace(/^(our|my|a|an|the)\s+/i, "")), who = b.audience ? ` for ${b.audience}` : "";
  const open = { tutorial: [`Today: ${T}`, `In the next few moments, you'll learn ${/^how/i.test(t) ? t : "about " + t}. Follow along, one step at a time.`], launch: [`Meet ${T}`, `Here is something new${who}. Say hello to ${t}.`], greeting: [T, `Hello, and thank you for being here. This is about ${t}.`], notice: ["Please take note", `This is a short message${who} about ${t}. It will only take a moment.`], story: [T, `Every story starts somewhere. This one is about ${t}.`], explainer: [`${T}, explained`, `What should you know about ${t}? Let's keep it simple.`] }[b.kind];
  const facts = b.facts.length ? b.facts : [], mid = facts.slice(0, 8).map((f) => [heading(f), /[.!?]$/.test(f) ? cap(f) : cap(f) + "."]);
  const end = { tutorial: ["Now you try", "That's everything. Go through it once more, then try it yourself."], launch: ["Take a look", `If ${t} sounds useful, get in touch. We'd love to show you.`], greeting: ["Thank you", "Thank you for watching. See you soon."], notice: ["Pass it on", "Please share this with someone who needs to hear it."], story: ["Thanks for listening", "And that is the story so far. Thank you for listening."], explainer: ["Want to know more?", "That's the short version. If you have a question, just ask."] }[b.kind];
  return { scenes: [open, ...mid, end].map(([title, say]) => ({ title, say })), thin: !facts.length };
}
const heading = (s) => { const w = s.split(/[.!?।,:;]/)[0].trim().split(/\s+/); return cap(w.slice(0, 6).join(" ")) + (w.length > 6 ? "…" : ""); };

/* ---- 3. Direct: what each scene looks like ---- */
const LOOK = { funny: ["sunrise", "street"], exciting: ["lamp", "street"], calm: ["leaf", "river"], formal: ["studio", "lamp"], friendly: ["lamp", "lamp"] };
const listIn = (s) => { const m = s.match(/(?:^|[:,]|\b(?:it|you|we|they|to|with|for|are|is|get|check|use|need)\b)\s*([^.!?:]*?,[^.!?]*?,?\s+(?:and|or)\s+[^.!?]+)/i); if (!m) return null; const a = m[1].split(/\s*,\s*(?:and |or )?|\s+(?:and|or)\s+/).map((x) => x.trim()).filter(Boolean); return a.length >= 3 && a.length <= 4 && a.every((x) => x.split(" ").length <= 5) ? a : null; };
const statIn = (s) => s.match(/(?:₹|\$|€|£|Rs\.?\s?)?\d[\d,.]*\d?\s?(?:%|percent|times|x\b|litres?|hours?|minutes?|days?|years?|km|kg|lakh|crore|million)?/i)?.[0]?.trim();
export function direct(scripts, b, { presenter, voice } = {}) {
  const tall = b.ratio === "9:16", sq = b.ratio === "1:1" || b.ratio === "4:5", [hero, song] = LOOK[b.tone], dark = "#4A1020", ink = "#26203F";
  const beds = [hero, "studio", "leaf", "sunrise"].filter((x, i, a) => a.indexOf(x) === i), who = presenter || b.presenter || "r-anika";
  let side = 0;
  const scenes = scripts.map((s, i) => {
    const first = i === 0, last = i === scripts.length - 1, list = !first && listIn(s.say), stat = !first && statIn(s.say), icon = iconFor(s.title + " " + s.say);
    const layout = first || last ? "right" : list || stat ? "left" : ++side % 2 ? "bubble" : "right", kind = first || last ? hero : beds[1 + ((i - 1) % (beds.length - 1))];
    const col = kind === "lamp" ? dark : ink, x = tall || sq ? 0.08 : layout === "left" ? 0.47 : 0.06, w = tall || sq ? 0.84 : layout === "bubble" ? 0.58 : 0.46, y = tall ? 0.09 : sq ? 0.07 : 0.13;
    const els = [text(s.title || heading(s.say), { x, y, w, size: first ? (sq ? 9 : 11) : sq ? 7.5 : 9, color: col })];
    if (list) list.forEach((t, n) => els.push({ ...text(cap(t), { x: x + (tall || sq ? 0.12 : 0.075), y: y + (sq ? 0.13 : 0.2) + n * (tall ? 0.06 : sq ? 0.075 : 0.13), w: w - 0.12, size: sq ? 5 : 6, weight: 600, color: col, anim: "pop" }), cue: t.split(" ")[0] }, { id: uid(), type: "icon", icon: "tick", x, y: y + (sq ? 0.13 : 0.2) + n * (tall ? 0.06 : sq ? 0.075 : 0.13), w: tall || sq ? 0.08 : 0.05, color: "#2F7A4F", anim: "pop", cue: t.split(" ")[0] }));
    else if (stat && !tall && !sq) els.push({ ...text(stat, { x, y: y + 0.24, w, size: 22, color: "#B81D37", anim: "pop" }), cue: stat.split(" ")[0] });
    else if (icon) els.push({ id: uid(), type: "icon", icon, ...(tall ? { x: 0.38, y: 0.28, w: 0.24 } : sq ? { x: 0.08, y: 0.2, w: 0.14 } : layout === "bubble" ? { x: 0.13, y: 0.4, w: 0.2 } : { x, y: first ? 0.55 : 0.46, w: 0.15 }), color: kind === "lamp" ? "#B81D37" : "#2B4C9B", anim: "pop", at: 0.5 });
    const sc = newScene({ script: s.say, layout, presenter: who, ratio: b.ratio, lang: scriptLang(s.say, b.lang) || b.lang, bg: { type: "backdrop", kind }, elements: els, transition: first ? "none" : last ? "iris" : i % 2 ? "slide" : "fade" });
    if (voice) sc.voice = { id: voice, rate: 1, pitch: 0 }; else if (who.startsWith("r-")) sc.voice.id = bestVoice(b.lang, who); return sc;
  });
  return newProject({ name: cap(b.topic).slice(0, 60), ratio: b.ratio, scenes, music: { kind: song, volume: 0.1 } });
}
let CAST = []; export const setCast = (c) => (CAST = c);
export function bestVoice(lang, who) {
  const tone = (CAST.find((p) => p.id === who) || {}).tone || "f";
  return voices().find((v) => v.kind === "studio" && v.tone === tone && /professional|educator|clear|trust/i.test(v.desc || ""))?.id || defaultVoice(lang, tone);
}

/* ---- 4 and 5. Rehearse, time and check ---- */
export async function rehearse(p, cast, { seconds, onStep } = {}) {
  const notes = []; let plan = await prepare(p, cast, { onStep });
  if (seconds) {
    const talk = plan.scenes.reduce((a, s) => a + (s.buf?.duration || 0), 0), rest = plan.dur - talk, want = seconds - rest;
    const rate = Math.max(0.88, Math.min(1.12, talk / Math.max(3, want)));
    if (Math.abs(plan.dur - seconds) > 2.5 && Math.abs(rate - 1) > 0.03) { const before = plan.dur; p.scenes.forEach((s) => (s.voice.rate = Math.round(rate * 100) / 100)); if (!p.scenes.some((s) => s.voice.id.startsWith("el:"))) plan = await prepare(p, cast); if (plan.dur !== before) notes.push(`Adjusted the speaking pace to get from ${Math.round(before)} to ${Math.round(plan.dur)} seconds.`); else p.scenes.forEach((s) => (s.voice.rate = 1)); }
  }
  const c = document.createElement("canvas").getContext("2d"), [W, H] = RATIOS[p.ratio]; let shrunk = 0;
  p.scenes.forEach((s, i) => {
    const P = plan.scenes[i];
    for (const e of s.elements) if (e.cue) { const w = P.words.find((w) => w.text.toLowerCase().replace(/[^\p{L}\p{N}₹$%]/gu, "").startsWith(e.cue.toLowerCase().replace(/[^\p{L}\p{N}₹$%]/gu, ""))); e.at = w ? Math.max(0, Math.round((w.start - 0.1) * 10) / 10) : 0.5; }
    // The heading must not run into what sits below it, or into the presenter's face.
    const h = s.elements.find((e) => e.type === "text"); if (!h) return; const a = s.avatar.id && avatarBox(s.avatar, W, H);
    const below = Math.min(H * 0.8, ...s.elements.filter((e) => e !== h).map((e) => e.y * H), ...(a && s.avatar.shape !== "circle" && p.ratio !== "16:9" ? [a.y + a.h * 0.1] : []));
    for (let k = 0; k < 14; k++) { const b = elementBox(c, h, W, H), wide = Math.max(...h.text.split(/\s/).map((w) => c.measureText(w).width)); if (b.y + b.h < below - H * 0.01 && wide <= b.w) break; h.size *= 0.93; if (!k) shrunk++; }
  });
  // The plan holds copies of text elements, so pass the new sizes and timings on to it.
  p.scenes.forEach((s, i) => plan.scenes[i].elements.forEach((e, n) => { e.size = s.elements[n].size; e.at = s.elements[n].at; }));
  if (shrunk) notes.push(`Made ${shrunk} heading${shrunk > 1 ? "s" : ""} smaller so nothing overlaps.`);
  return { plan, notes };
}

/* ---- 6. Revise from a note ---- */
export function readNote(msg, p, cast) {
  const m = msg.toLowerCase(), does = []; const sc = m.match(/\b(?:scene|part)\s*(\d+)/), idx = sc ? +sc[1] - 1 : /\b(first|opening|intro)\b/.test(m) ? 0 : /\b(last|ending|closing|final)\b/.test(m) ? p.scenes.length - 1 : null;
  if (idx != null && !p.scenes[idx]) return { does: [], miss: `There are only ${p.scenes.length} scenes.` };
  const on = idx == null ? p.scenes : [p.scenes[idx]], where = idx == null ? "every scene" : `scene ${idx + 1}`, scenes = on;
  if (/\b(go ahead|looks? (good|great|perfect|fine)|approve|make the video|render|export|generate it|perfect)\b/.test(m) && m.length < 90) return { approve: true, does };
  if (idx != null && /\b(delete|remove|drop|cut)\b(?!.*\b(caption|music|presenter|avatar|title|icon)\b)/.test(m)) { if (p.scenes.length < 2) return { does, miss: "A video needs at least one scene." }; p.scenes.splice(idx, 1); return { does: [`Removed scene ${idx + 1}.`] }; }
  const say = msg.match(/\b(?:say|says|saying|read)s?\s*[:"“]\s*(.+?)["”]?\s*$/is); if (say && idx != null) { p.scenes[idx].script = say[1].trim(); return { does: [`Scene ${idx + 1} now says your line.`] }; }
  const ttl = msg.match(/\btitle\b.*?(?:to|:|as)\s*["“]?(.+?)["”]?\s*$/is); if (ttl && idx != null) { const e = p.scenes[idx].elements.find((x) => x.type === "text"); if (e) { e.text = ttl[1]; return { does: [`Changed the title of scene ${idx + 1}.`] }; } }
  const who = cast.find((c) => new RegExp(`\\b${c.name.replace(/[^\w ]/g, "")}\\b`, "i").test(msg)); if (who && c0(msg, who)) { scenes.forEach((s) => { s.avatar.id = who.id; if (s.voice.id.startsWith("es:")) { const v = voiceById(s.voice.id); s.voice.id = BUILTIN.find((x) => x.lang === v.lang && x.tone === (who.tone || "f")).id; } else if (who.id.startsWith("r-")) s.voice.id = bestVoice("en", who.id); }); does.push(`${who.name} now presents ${where}.`); }
  const shape = /\b(vertical|tall|reel|9:16|portrait)\b/.test(m) ? "9:16" : /\b(square|1:1)\b/.test(m) ? "1:1" : /\b(wide|landscape|16:9|youtube)\b/.test(m) ? "16:9" : null; if (shape && shape !== p.ratio) return { does, reshape: shape };
  if (/\bmusic\b/.test(m)) { if (/\b(no|off|remove|without|stop)\b/.test(m)) { p.music.kind = "none"; does.push("Took the music off."); } else { p.music.kind = /calm|slow|soft/.test(m) ? "river" : /fast|upbeat|happy|bright|energ/.test(m) ? "street" : "lamp"; if (/quiet|lower/.test(m)) p.music.volume = Math.max(0.03, p.music.volume / 2); if (/loud/.test(m)) p.music.volume = Math.min(0.6, p.music.volume * 2); does.push("Changed the music."); } }
  if (/\b(caption|subtitle)s?\b/.test(m)) { p.captions = !/\b(no|off|remove|without|hide)\b/.test(m); does.push(p.captions ? "Captions are on." : "Captions are off."); }
  if (/\b(slower|slow down)\b/.test(m)) { scenes.forEach((s) => (s.voice.rate = Math.max(0.7, (s.voice.rate || 1) - 0.1))); does.push("Slowed the voice down."); } if (/\b(faster|speed up|quicker)\b/.test(m)) { scenes.forEach((s) => (s.voice.rate = Math.min(1.2, (s.voice.rate || 1) + 0.1))); does.push("Sped the voice up."); }
  const bed = { lamp: /lamp|orange|warm/, dusk: /dusk|night|purple|dark/, leaf: /leaf|green|nature/, studio: /plain|studio|white|clean/, grid: /grid|blue|workbench|tech/, sunrise: /sunrise|pink|morning/ }; if (/\bbackground|backdrop\b/.test(m)) { const k = Object.keys(bed).find((x) => bed[x].test(m)); if (k) { scenes.forEach((s) => { s.bg = { type: "backdrop", kind: k }; s.elements.forEach((e) => { if (e.type === "text" && !/B81D37/i.test(e.color)) e.color = k === "dusk" || k === "grid" ? "#FFFFFF" : k === "lamp" ? "#4A1020" : "#26203F"; if (e.type === "icon") e.color = k === "dusk" || k === "grid" ? "#F9B548" : k === "lamp" ? "#B81D37" : "#2B4C9B"; }); }); does.push(`Changed the background of ${where}.`); } }
  if (does.length) return { does };
  if (/\b(shorter|trim|too long)\b/.test(m)) return { does, length: 0.7, idx }; if (/\b(longer|more detail|too short|expand)\b/.test(m)) return { does, length: 1.4, idx };
  return { does, rewrite: true, idx };
}
const c0 = (msg, who) => who.name.length > 1 && /\b(use|presenter|change|switch|with|make|by|avatar|have|let)\b/i.test(msg);
export const notePrompt = (p, b, msg, idx, factor) => {
  const list = (idx == null ? p.scenes : [p.scenes[idx]]).map((s) => `TITLE: ${s.elements.find((e) => e.type === "text")?.text || ""}\nSAY: ${s.script}`).join("\n\n");
  return `This is ${idx == null ? "the script of a video" : "one scene of a video"} about ${b.topic}:\n\n${list}\n\nRewrite it following this note: "${msg}"${factor ? ` Each SAY should be about ${factor < 1 ? "two thirds of" : "one and a half times"} its current length.` : ""}\nKeep the same number of scenes and the same TITLE: and SAY: lines. Do not invent prices, numbers, names or websites.`;
};
export const trim = (s) => { const a = s.match(/[^.!?।]+[.!?।]*/g) || [s]; return a.length > 1 ? a.slice(0, Math.max(1, Math.round(a.length * 0.6))).join("").trim() : s; };
export function splitReady(raw) { return splitScript(raw).map((say) => ({ title: heading(say), say })); }

/* ---- the writing model, in its own thread ---- */
let worker, n = 0; const jobs = new Map();
export function think(prompt, { onPart, onLoad, max, load } = {}) {
  if (!worker) {
    worker = new Worker(new URL("./brain-worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data: d }) => { if (d.progress != null) { for (const j of jobs.values()) j.onLoad?.(d.progress, d.mb); return; } const j = jobs.get(d.id); if (!j) return; if (d.part != null) return j.onPart?.(d.part); jobs.delete(d.id); d.error ? j.no(new Error(d.error)) : j.ok(d.text); };
    worker.onerror = () => stopThinking("The writing model could not start in this browser. Use the quick writer.");
  }
  return new Promise((ok, no) => { const id = ++n; jobs.set(id, { ok, no, onPart, onLoad }); worker.postMessage({ id, prompt, max, load }); });
}
export function stopThinking(why = "Stopped.") { worker?.terminate(); worker = null; for (const j of jobs.values()) j.no(new Error(why)); jobs.clear(); }
