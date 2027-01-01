// The realistic cast: people who do not exist, made with an open image model. Landmarks are in portrait pixels (960 x 1152).
// mouth: centre x, lip line y, half width, lip height. eyes: centre x, y, half width, half height.
export const REAL = [
  { id: "r-anika", name: "Anika", role: "Host", tone: "f", face: { mouth: [406, 673.5, 66, 30], bend: 7, mouthTilt: -0.05, chin: 776, half: 175, nose: 636, eyes: [[298, 497, 48, 20], [492, 487, 58, 25]], eyeTilt: [0.08, -0.2] } },
  { id: "r-rohan", name: "Rohan", role: "Business expert", tone: "m", face: { mouth: [501, 621.5, 78, 30], bend: 2, mouthTilt: 0.12, chin: 755, half: 185, nose: 566, eyes: [[432, 411, 50, 15], [617, 433, 48, 16]], eyeTilt: [0.17, 0.05] } },
  { id: "r-sudha", name: "Sudha", role: "Teacher", tone: "f", face: { mouth: [467, 514, 66, 27], bend: 6, mouthTilt: 0.11, chin: 615, half: 145, nose: 476, eyes: [[405, 344, 44, 17], [570, 365, 46, 16]], eyeTilt: [0.2, 0.05] } },
  { id: "r-daniel", name: "Daniel", role: "Guide", tone: "m", face: { mouth: [415, 667.5, 80, 27], bend: -5, mouthTilt: -0.144, chin: 825, half: 190, nose: 610, eyes: [[293, 462, 50, 17], [488, 434, 52, 16]], eyeTilt: [-0.08, -0.2] } },
].map((p, i) => ({ ...p, kind: "real", builtin: true, phase: i * 2.3 }));
const cache = new Map();
export function castImage(p) {
  if (!cache.has(p.id)) cache.set(p.id, (async () => { const el = new Image(); el.src = new URL(`../cast/${p.id.slice(2)}.webp`, import.meta.url).href; await el.decode(); return { kind: "image", el, w: el.naturalWidth, h: el.naturalHeight }; })().catch(() => { cache.delete(p.id); throw new Error(`${p.name}'s portrait did not load. Check your connection.`); }));
  return cache.get(p.id);
}
