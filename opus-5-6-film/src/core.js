import * as THREE from 'three';
export { THREE };
const V = new URLSearchParams(location.search).get('v') === '1'; // portrait mode for the Short
export const W = V ? 1080 : 1920, H = V ? 1920 : 1080, VH = V ? 1920 : 804, FPS = 24, DUR = 45;
export const ASPECT = W / VH;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const outExpo = t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t));
export const inExpo = t => t <= 0 ? 0 : Math.pow(2, 10 * (clamp(t) - 1));
export const inOut = t => { t = clamp(t); return t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2; };
export function RNG(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// smooth keyframes: [[t, v|[..]], ...] (monotone-ish Catmull-Rom)
export function key(ks, t) {
  const n = ks.length; if (t <= ks[0][0]) return ks[0][1]; if (t >= ks[n - 1][0]) return ks[n - 1][1];
  let i = 0; while (t > ks[i + 1][0]) i++;
  const g = (a, j) => Array.isArray(a) ? a[j] : a;
  const f = j => {
    const t0 = ks[i][0], t1 = ks[i + 1][0], p0 = g(ks[i][1], j), p1 = g(ks[i + 1][1], j), h = t1 - t0, u = (t - t0) / h;
    const m0 = i > 0 ? (p1 - g(ks[i - 1][1], j)) / (t1 - ks[i - 1][0]) : 0, m1 = i < n - 2 ? (g(ks[i + 2][1], j) - p0) / (ks[i + 2][0] - t0) : 0;
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * h * m1;
  };
  return Array.isArray(ks[0][1]) ? ks[0][1].map((_, j) => f(j)) : f(0);
}
// handheld drift
export const drift = (t, s = 1) => [Math.sin(t * .9 + 1) * .6 + Math.sin(t * 2.1) * .3, Math.sin(t * 1.1 + 4) * .6 + Math.sin(t * 2.7 + 2) * .25].map(x => x * s);
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return s;}`;
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function tex(c, o = {}) { const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; Object.assign(t, o); return t; }
export const CLAY = [0.85, 0.32, 0.14];   // linear, a touch hotter than the brand swatch
export function cam(fov = 35) { return new THREE.PerspectiveCamera(fov, ASPECT, .05, 4000); }
export function aim(c, p, l, roll = 0) { c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...l); c.rotateZ(roll); c.updateMatrixWorld(); }
