// Portrait shots for the making-of Short: index.html?v=1, window.renderShot(name, frame)
import { lerp, outExpo, inExpo, key, clamp, ss } from './core.js';
const s = (len, f) => ({ len, f });
export const SHOTS = {
  ember: s(100, u => ({ t: 1.2 + u * .85, fov: 48 })),
  burst: s(26, u => ({ t: 5.12 + u, fov: 58, e: { fl: [0, 0, 0, 0], ex: .8 + .5 * Math.exp(-u * 5) } })),
  sunset: s(20, u => ({ t: 20.6 + u * .5, tod: .60 + u * .05, cam: [[-46 + u * 5, 9, 98], [3, 38, -20], .02], fov: 50 })),
  atoms: s(20, u => ({ t: 24.5 + u, fovk: 1.45 })),
  city: s(26, u => ({ t: 11.4 + u, fovk: 1.45 })),
  // the "one number" demo: tod is the only value that changes. u is seconds since 19.2 in the Short
  demo: s(160, u => ({ t: 19.9 + u * .12, tod: TOD(u), cam: [[-50 + u * 1.1, 9, 104], [4, 11, -30], 0], fov: 54, e: { ex: lerp(1, 1.3, clamp((TOD(u) - .8) / .2)), sk: lerp(.015, .22, clamp((TOD(u) - .7) / .3)), n: 6 } })),
  build: s(52, u => ({ t: 16.7 + u * 1.05, cam: [[-44 - u * 3, 12, 108 - u * 3], [4, 31, -30], .02], fov: 50 })),
  dive: s(40, u => ({ t: 25.3 + u, fovk: 1.4 })),
  roll: s(44, u => ({ t: 35.8 + u * .95, cam: [[0, lerp(-.8, .2, u / 1.8), 23.4 - u * .9], [0, -.2, 0], 0], fov: 42 })),
  end: s(90, u => { const e = outExpo(u / 1.3); return { t: 41 + u * .95, cam: [[0, lerp(.7, 2, e), lerp(8, 34, e) - u * .35], [0, lerp(.8, -2.6, e), 0], 0], fov: 50, e: { fade: 1 } }; }),
};
export const TOD = u => key([[0, .42], [3.4, .42], [3.95, .2], [4.45, .22], [5.0, .64], [5.55, .66], [6.05, 1], [7, 1]], u);

// The whole film, re-framed for portrait. Same scenes, timing and cuts as the widescreen version.
const BEACON = [6.2, 69, 0], mix3 = (a, b, q) => a.map((v, i) => lerp(v, b[i], q));
function filmCam(t, name) {
  if (name === 'spark') {
    if (t < 5) return { fov: 48 };
    if (t < 9) { const a = t - 5, e = outExpo(a / 1.6), q = inExpo((t - 8.05) / .95) * (t > 8.05); return { cam: [mix3([0, lerp(.5, 2, e), lerp(4.6, 34, e) - a * .35], [3.55, 2.02, .1], q), mix3([0, lerp(.55, -1.4, e), 0], [3.55, 2.02, -3], q), q * .12], fov: 50 }; }
    if (t < 41) return { cam: [[0, .55, 6.2 - (t - 37.5) * .22], [0, .55, 0], 0], fov: 50 };
    return SHOTS.end.f(t - 41 < 0 ? 0 : (t - 41) / .95);
  }
  if (name === 'city') return { fovk: lerp(1.45, 1.12, ss(12.8, 14.5, t)) };
  if (name === 'bridge') {
    const u = t - 15; let p = key([[0, [0, 27, 98]], [1.1, [0, 27, 92]], [2.3, [-36, 16, 106]], [3.6, [-48, 11, 106]], [5.4, [-46, 9, 98]], [7, [-40, 14, 92]]], u), l = key([[0, [0, 29, 0]], [1.1, [0, 29, 0]], [2.3, [3, 31, -26]], [3.6, [4, 33, -30]], [5.4, [3, 37, -22]], [7, [4, 42, -14]]], u);
    if (t > 21.4) { const q = Math.pow(clamp((t - 21.4) / 1.46), 1.7); p = mix3(p, [5.8, 69.1, .8], q); l = mix3(l, BEACON, ss(21.4, 22.3, t)); }
    return { cam: [p, l, 0], fov: key([[0, 40.3], [1.1, 42], [2.6, 50], [7, 50]], u) };
  }
  if (name === 'atoms') return { fovk: 1.4 };
  return { fovk: t < 29.3 ? 1.5 : t < 31 ? 1.5 : t < 32.5 ? 1.55 : t < 34 ? 1.7 : t < 35.8 ? 1.6 : 1.72 };
}
SHOTS.film = s(1116, (u, name) => { const e = {}; if (u >= 41) e.fade = 1 - ss(45.9, 46.4, u); if (u >= 22.875 && u < 27) e.n = 16; if (u >= 27 && u < 37.5) e.n = 10; return { ...filmCam(u, name), t: u, e }; });
