import { uid } from "./store.js";
import { defaultVoice, scriptLang } from "./voice.js";
import { PRESENTERS } from "./puppet.js";
import { REAL } from "./cast.js";

export const LAYOUTS = {
  right: { name: "Right", x: 0.76, y: 1, scale: 0.82, shape: "cut" }, left: { name: "Left", x: 0.24, y: 1, scale: 0.82, shape: "cut" }, centre: { name: "Centre", x: 0.5, y: 1, scale: 0.86, shape: "cut" },
  bubble: { name: "Bubble", x: 0.86, y: 0.95, scale: 0.34, shape: "circle" }, close: { name: "Close-up", x: 0.5, y: 1.3, scale: 1.3, shape: "cut" },
};
export function text(t, o = {}) { return { id: uid(), type: "text", text: t, x: 0.06, y: 0.14, w: 0.5, size: 9, color: "#26203F", weight: 800, align: "left", anim: "rise", at: 0.1, ...o }; }
export function newScene(o = {}) {
  const { layout = "right", presenter = "p-lasya", ratio = "16:9", lang = "en", ...rest } = o;
  const l = { ...LAYOUTS[layout] }; delete l.name;
  if (ratio !== "16:9") { if (layout === "right" || layout === "left") Object.assign(l, { x: 0.5, scale: ratio === "9:16" ? 0.52 : 0.64 }); if (layout === "bubble" && ratio === "9:16") Object.assign(l, { scale: 0.2, x: 0.78, y: 0.97 }); if (ratio === "9:16" && layout === "centre") l.scale = 0.58; }
  const tone = [...PRESENTERS, ...REAL].find((p) => p.id === presenter)?.tone || "f";
  return { id: uid(), script: "", avatar: { id: presenter, ...l }, voice: { id: defaultVoice(lang, tone), rate: 1, pitch: 0 }, bg: { type: "backdrop", kind: "studio" }, elements: [], transition: "none", minDur: 2, audio: null, ...rest };
}
export function newProject(o = {}) {
  return { id: uid(), name: "Untitled video", ratio: "16:9", captions: true, captionStyle: "word", music: { kind: "none", volume: 0.2 }, scenes: [], created: Date.now(), updated: Date.now(), ...o };
}
// Each paragraph becomes a scene; long ones are split at sentence ends.
export function splitScript(s) {
  return s.split(/\n\s*\n|\n/).map((x) => x.trim()).filter(Boolean).flatMap((p) => {
    const sent = p.match(/[^.!?।]+[.!?।]*(?:\s+|$)/g) || [p], out = []; let cur = "";
    for (const x of sent) { if (cur && (cur + x).length > 220) { out.push(cur.trim()); cur = ""; } cur += x; }
    if (cur.trim()) out.push(cur.trim()); return out;
  });
}
const heading = (s) => { const first = s.split(/[.!?।,:;]/)[0].trim(), w = first.split(/\s+/); return w.length > 7 ? w.slice(0, 7).join(" ") + "…" : first; };
export function fromScript(script, { ratio = "16:9", presenter = "p-lasya", lang = "en", voice } = {}) {
  const parts = splitScript(script), beds = ["lamp", "studio", "leaf", "sunrise"], lay = ["right", "left", "bubble", "right"];
  const tall = ratio !== "16:9";
  const scenes = parts.map((p, i) => {
    const layout = i === 0 ? "right" : lay[i % 4], left = layout === "left";
    const t = text(heading(p), { x: tall ? 0.08 : left ? 0.47 : 0.06, y: tall ? 0.1 : 0.16, w: tall ? 0.84 : layout === "bubble" ? 0.66 : 0.46, size: i === 0 ? 10 : 8, color: i % 4 === 0 ? "#4A1020" : "#26203F" });
    return newScene({ script: p, layout, presenter, ratio, lang: scriptLang(p, lang) || lang, bg: { type: "backdrop", kind: beds[i % 4] }, elements: [t], transition: i ? "fade" : "none", ...(voice ? { voice: { ...voice } } : {}) });
  });
  return newProject({ name: heading(parts[0] || "Untitled video"), ratio, scenes: scenes.length ? scenes : [newScene({ ratio, presenter, lang })] });
}
const T = (name, use, ratio, presenter, rows, extra = {}) => ({ id: name.toLowerCase().replace(/\W+/g, "-"), name, use, ratio, make: () => newProject({ name, ratio, ...extra, scenes: rows.map(([script, title, layout, kind, o = {}], i) => newScene({ script, layout, presenter: o.presenter || presenter, ratio, lang: o.lang || "en", bg: { type: "backdrop", kind }, transition: i ? o.tr || "fade" : "none", elements: [text(title, { x: ratio === "16:9" ? (layout === "left" ? 0.47 : 0.06) : 0.08, y: ratio === "16:9" ? 0.2 : 0.1, w: ratio === "16:9" ? (layout === "bubble" ? 0.7 : 0.46) : 0.84, size: o.size || 9, color: kind === "dusk" || kind === "grid" ? "#FFFFFF" : kind === "lamp" ? "#4A1020" : "#26203F" }), ...(o.more || [])] })) }) });
export const TEMPLATES = [
  T("Product launch", "Marketing", "16:9", "p-arjun", [["Meet the thing you didn't know you were missing. Today we're launching it.", "Say hello to your new product", "right", "lamp"], ["It does three things, and it does them well. It saves time, it saves money, and it just works.", "Saves time.\nSaves money.\nJust works.", "left", "studio", { size: 11 }], ["Order this week and get free delivery. The link is below.", "Free delivery this week", "right", "sunrise", { tr: "iris" }]], { music: { kind: "street", volume: 0.15 } }),
  T("How-to lesson", "Learning", "16:9", "p-meher", [["Today you will blink your first LED with an Arduino. You need one board, one LED and one resistor.", "Blink your first LED", "right", "grid"], ["Put the long leg of the LED in pin thirteen, through the resistor. The short leg goes to ground.", "Long leg to pin 13\nShort leg to ground", "bubble", "grid", { size: 10 }], ["Upload the blink sketch. If the light flashes once a second, you did it.", "Upload, then watch it flash", "right", "leaf"]]),
  T("Vertical reel", "Social", "9:16", "p-dev", [["Stop scrolling. This sensor can hear a leaking pipe through a wall.", "It hears leaks through walls", "right", "lamp", { size: 11 }], ["Here is how. Water under pressure hums, and this little board listens for that hum.", "Pressure makes pipes hum", "right", "dusk", { tr: "slide", size: 11 }], ["Follow for one useful gadget every day.", "One gadget a day", "right", "sunrise", { tr: "slide", size: 11 }]], { music: { kind: "street", volume: 0.14 } }),
  T("Personal hello", "Sales", "16:9", "p-tomas", [["Hi {{name}}, I had a look at {{company}} and made this short video just for you.", "Hi {{name}}", "right", "sunrise", { size: 14 }], ["I think we can help {{company}} answer customers faster. Reply to this message and I'll show you how.", "An idea for {{company}}", "left", "studio"]]),
  T("Telugu welcome", "Local", "16:9", "p-lasya", [["నమస్కారం! మా ఛానెల్‌కు స్వాగతం.", "నమస్కారం!", "right", "lamp", { lang: "te", size: 14 }], ["ఈ రోజు మనం ఒక కొత్త ప్రాజెక్ట్ చూద్దాం.", "కొత్త ప్రాజెక్ట్", "left", "leaf", { lang: "te", size: 12 }]]),
  T("Health notice", "Information", "1:1", "p-anita", [["Drink a glass of water before every meal. Small habits keep you well.", "Water first", "right", "leaf", { size: 12 }], ["If you feel dizzy in the heat, sit in the shade and ask for help.", "Dizzy? Find shade.", "right", "sunrise", { size: 11 }]]),
];
