// Portrait shots for the making-of Short: index.html?v=1, window.renderShot(name, frame)
import { lerp, outExpo, key, clamp } from './core.js';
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
