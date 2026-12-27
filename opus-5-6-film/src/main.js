import { THREE, W, H, VH, FPS, DUR, clamp, lerp, ss, outExpo, inExpo, canvas, aim, NOISE } from './core.js';
import { sparkScene } from './spark.js'; import { cityScene } from './city.js'; import { bridgeScene } from './bridge.js'; import { atomScene } from './atoms.js'; import { drumScene, STATS } from './drums.js'; import { SHOTS } from './shots.js';
const HT = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
export const SUBS = [ // subtitles, in the lower bar
  [1.2, 4.35, 'Every great thing starts as a spark.'], [5.95, 8.5, 'This one is Claude Opus 5.6.'], [9.9, 11.2, 'It writes the code.'], [11.3, 13.2, 'Then it checks its own work.'],
  [15.9, 17.8, 'It sees in three dimensions,'], [17.85, 19.9, 'and builds what it sees.'], [20.2, 22.05, 'From an entire skyline'], [22.15, 24.4, 'down to the atoms inside it.'],
  [38.0, 39.1, 'And the price?'], [39.5, 40.85, 'Exactly the same.']];
// Tamil-English cut: index.html?lang=ta
const SUBS_TA = [
  [1.2, 4.75, 'Ovvoru periya vishayamum oru spark-la dhaan start aagum.'], [5.95, 8.6, 'Idhu dhaan Claude Opus 5.6.'], [9.9, 11.3, 'Code-a adhuve ezhudhum.'], [11.4, 13.6, 'Apparam, adhuve check pannum.'],
  [15.9, 17.75, 'Three dimensions-la paakkum.'], [17.8, 20.0, 'Paaththadha appadiye build pannum.'], [20.2, 22.1, 'Oru full skyline-la irundhu'], [22.2, 24.6, 'adhukkulla irukkura atoms varaikkum.'],
  [37.9, 39.4, 'Aana price enna?'], [39.5, 40.9, 'Adhe pazhaya price dhaan.']];
// Telugu-English cut: index.html?lang=te
const SUBS_TE = [
  [1.2, 4.75, 'Prathi goppa vishayam oka spark thone start avuthundi.'], [5.95, 8.6, 'Idhe Claude Opus 5.6.'], [9.9, 11.35, 'Code adhe raasthundi.'], [11.4, 13.6, 'Tharvatha, adhe check chesthundi.'],
  [15.9, 17.75, 'Three dimensions lo choosthundi.'], [17.8, 20.0, 'Choosindi alaage build chesthundi.'], [20.2, 22.1, 'Oka full skyline nunchi'], [22.2, 24.6, 'dhaani lopala unna atoms varaku.'],
  [37.9, 39.4, 'Mari, price entha?'], [39.5, 40.9, 'Adhe paatha price.']];
const LANG = new URLSearchParams(location.search).get('lang'), LINES = { ta: SUBS_TA, te: SUBS_TE }[LANG] || SUBS, ASK = { ta: 'Neenga enna build panna poreenga?', te: 'Meeru em build chesthaaru?' }[LANG] || 'What will you build?';
async function init() {
  for (const [n, f, w, s] of [['Serif4', 'source-serif-4-latin-400-normal', '400', 'normal'], ['Serif4', 'source-serif-4-latin-700-normal', '700', 'normal'], ['Serif4', 'source-serif-4-latin-400-italic', '400', 'italic'], ['Mono', 'jetbrains-mono-latin-600-normal', '600', 'normal']]) { const ff = new FontFace(n, `url(fonts/${f}.woff2)`, { weight: w, style: s }); await ff.load(); document.fonts.add(ff); }
  const cv = document.getElementById('c'); cv.width = W; cv.height = H;
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = false; R.outputColorSpace = THREE.LinearSRGBColorSpace; R.toneMapping = THREE.NoToneMapping;
  const S = { spark: sparkScene(), city: cityScene(), bridge: bridgeScene(), atoms: atomScene(), drums: drumScene() };
  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), fsS = new THREE.Scene(), fsM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); fsM.frustumCulled = false; fsS.add(fsM);
  const mat = (u, f, o = {}) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`, fragmentShader: `varying vec2 v;${f}`, ...o });
  const pass = (m, rt) => { fsM.material = m; R.setRenderTarget(rt); R.render(fsS, fsCam); };
  const one = new THREE.WebGLRenderTarget(W, VH, { ...HT }), acc = new THREE.WebGLRenderTarget(W, VH, { ...HT, type: THREE.FloatType, depthBuffer: false });
  const add = mat({ a: { value: null }, k: { value: 1 } }, `uniform sampler2D a;uniform float k;void main(){vec3 c=texture2D(a,v).rgb;c=min(max(c,0.),vec3(40.));gl_FragColor=vec4(c*k,1.);}`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const L = 6, dn = [], up = []; for (let i = 0; i < L; i++) { const w = W >> (i + 1), h = VH >> (i + 1); dn.push(new THREE.WebGLRenderTarget(w, h, { ...HT, depthBuffer: false })); up.push(new THREE.WebGLRenderTarget(w, h, { ...HT, depthBuffer: false })); }
  const st = [0, 1].map(() => new THREE.WebGLRenderTarget(W >> 3, VH >> 2, { ...HT, depthBuffer: false }));
  const down = mat({ a: { value: null }, p: { value: new THREE.Vector2() }, first: { value: 0 } }, `uniform sampler2D a;uniform vec2 p;uniform float first;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec3 s=texture2D(a,v+vec2(i,j)*p).rgb;float q=(i==0?2.:1.)*(j==0?2.:1.);if(first>.5)q/=1.+max(s.r,max(s.g,s.b))*.25;c+=s*q;w+=q;}gl_FragColor=vec4(c/w,1.);}`);
  const upm = mat({ a: { value: null }, b: { value: null }, p: { value: new THREE.Vector2() } }, `uniform sampler2D a,b;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)c+=texture2D(a,v+vec2(i,j)*p).rgb*(i==0?2.:1.)*(j==0?2.:1.)/16.;gl_FragColor=vec4(mix(texture2D(b,v).rgb,c,.62),1.);}`);
  const streak = mat({ a: { value: null }, d: { value: 1 }, th: { value: 0 } }, `uniform sampler2D a;uniform float d,th;void main(){vec3 c=vec3(0.);for(int i=-8;i<=8;i++){vec3 s=texture2D(a,v+vec2(float(i)*d,0.)).rgb;if(th>.0)s=max(s-th,0.);c+=s*exp(-float(i*i)*.03);}gl_FragColor=vec4(c/10.2,1.);}`);
  const [ov, X] = canvas(W, H), ovT = new THREE.CanvasTexture(ov); ovT.generateMipmaps = false; ovT.minFilter = THREE.LinearFilter;
  const fin = mat({ a: { value: acc.texture }, b: { value: up[0].texture }, s: { value: st[0].texture }, o: { value: ovT }, f: { value: 0 }, ex: { value: 1 }, bl: { value: .1 }, sk: { value: .1 }, fl: { value: new THREE.Vector4() }, fade: { value: 1 }, ca: { value: .0012 }, warm: { value: 0 } },
    `uniform sampler2D a,b,s,o;uniform float f,ex,bl,sk,fade,ca,warm;uniform vec4 fl;${NOISE}
    vec3 aces(vec3 x){const mat3 m1=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),m2=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=m1*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(m2*x,0.,1.);}
    void main(){float bar=${((H - VH) / 2 / H).toFixed(6)};vec2 u=vec2(v.x,(v.y-bar)/(1.-2.*bar));vec3 c=vec3(0.);
      if(u.y>0.&&u.y<1.){vec2 q=u-.5;float r2=dot(q*vec2(1.,.6),q*vec2(1.,.6));vec2 d=q*r2*ca*14.;
        c=vec3(texture2D(a,u+d).r,texture2D(a,u).g,texture2D(a,u-d).b);vec3 B=texture2D(b,u).rgb;c=mix(c,B,bl);c+=texture2D(s,u).rgb*sk*vec3(1.,.62,.42);
        c*=ex*(1.-r2*1.15);c=mix(c,fl.rgb,fl.a);c=aces(c*1.25);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);
        float g=h21(v*vec2(${W}.,${H}.)+fract(f*vec2(.754,.569))*913.)+h21(v*vec2(${W}.,${H}.)*1.0+fract(f*vec2(.38,.91))*517.)-1.;float lu=dot(c,vec3(.3,.6,.1));c+=g*.030*(1.-lu*.75)*smoothstep(-.02,.12,lu);c*=fade;}
      vec4 t=texture2D(o,v);c=mix(c,t.rgb/max(t.a,.001),t.a);gl_FragColor=vec4(c,1.);}`);
  // --- edit: which scene(s) at time t, exposure, flashes
  const IV = [1.5, 1.2, .9], HOT = [6, 3.2, 1.6];
  function edit(t) {
    const e = { mix: [], n: 8, ex: 1, bl: .10, sk: .12, fl: [0, 0, 0, 0], fade: 1, mode: 'open' };
    if (t < 9) { e.mix = [['spark', 1]]; e.n = t < 5 ? 8 : 10; e.bl = .16; e.sk = .5; e.fade = ss(0, .5, t); if (t >= 5) e.fl = [...HOT, .9 * Math.exp(-(t - 5) * 13)]; const w = inExpo((t - 8.45) / .55); if (t > 8.45) e.fl = [...IV, w]; e.ex = 1 + 1.2 * Math.exp(-Math.max(0, t - 5) * 4) * (t >= 5); }
    else if (t < 15.35) { e.fl = [...IV, Math.exp(-(t - 9) * 6)]; e.bl = .07; e.sk = .015; e.ex = 1.12 - .12 * ss(14, 15.3, t); const d = ss(14.55, 15.35, t); e.mix = d <= 0 ? [['city', 1]] : [['city', 1 - d], ['bridge', d]]; e.n = 14; }
    else if (t < 22.875) { e.mix = [['bridge', 1]]; e.n = t < 21.7 ? 7 : 12; e.bl = .10; e.sk = lerp(.015, .22, ss(20.4, 21.8, t)); e.ex = lerp(1, 1.35, ss(21, 22, t)); if (t > 22.55) e.fl = [5, 1.7, .6, Math.pow(clamp((t - 22.55) / .32), 2)]; }
    else if (t < 27) { e.mix = [['atoms', 1]]; e.n = 22; e.bl = .13; e.sk = .12; e.ex = 1.25; e.fl = t < 24 ? [5, 1.7, .6, Math.exp(-(t - 22.875) * 5)] : [...HOT, inExpo((t - 26.45) / .55) * (t > 26.45)]; }
    else if (t < 37.5) { e.mix = [['drums', 1]]; e.n = 14; e.bl = .07; e.sk = .035; for (const q of [27, 31, 34]) if (t >= q && t < q + .5) e.fl = [...HOT, .75 * Math.exp(-(t - q) * 22)]; for (const s of STATS) { const a = t - s.land - .1; if (a >= 0 && a < .6) e.ex = 1 + .55 * Math.exp(-a * 9); } }
    else { e.mix = [['spark', 1]]; e.mode = t < 41 ? 'price' : 'end'; e.n = 10; e.bl = .16; e.sk = .5; e.fade = t < 41 ? ss(37.62, 38.1, t) : 1 - ss(44.45, 44.95, t); if (t >= 41) { e.fl = [...HOT, .9 * Math.exp(-(t - 41) * 13)]; e.ex = 1 + 1.2 * Math.exp(-(t - 41) * 4); } }
    return e;
  }
  const CREAM = '244,232,214';
  function text(s, x, y, px, a, o = {}) { if (a <= 0) return; X.save(); X.font = `${o.it ? 'italic ' : ''}${o.w || 400} ${px}px Serif4`; X.fontVariantNumeric = 'lining-nums'; X.textAlign = o.al || 'center'; X.fillStyle = `rgba(${o.c || CREAM},${a})`; if (o.sh) { X.shadowColor = `rgba(0,0,0,${.55 * a})`; X.shadowBlur = 26; } X.fillText(s, x, y); X.restore(); }
  function overlay(t) {
    X.clearRect(0, 0, W, H);
    for (const [a, b, s] of LINES) if (t >= a && t < b) text(s, W / 2, 1024, 40, .92 * Math.min(ss(a, a + .15, t), ss(b, b - .15, t)));
    for (const s of STATS) if (t >= s.t0 && t < s.t1) { const a = ss(s.t0 + .1, s.t0 + .4, t), done = t >= s.land + .05, k = done ? outExpo((t - s.land - .05) / .4) : 0, u = s.pct ? '%' : '';
      const dark = s.bg[0] > .7, c = dark ? '38,22,14' : CREAM; const y = 838, sx = (1 - outExpo((t - s.t0) / .7)) * 60;
      text(s.label, 120 + sx, y, 56, a, { al: 'left', c }); text(s.src, 122 + sx, y + 46, 29, a * .82, { al: 'left', c });
      if (!done) text(`Opus 5.5: ${s.from}${u}`, 1800, y, 56, a * (1 - ss(s.roll, s.land, t) * .65), { al: 'right', c }); else { text(`Opus 5.6: ${s.to}${u}`, 1800, y + (1 - k) * 18, 56, k, { al: 'right', c, w: 700 }); text(`up from ${s.from}${u}`, 1798, y + 46, 29, k * .82, { al: 'right', c }); } }
    if (t >= 39.45 && t < 41) { const a = ss(39.5, 39.9, t) * (1 - ss(40.75, 40.98, t)); text('$4 in. $20 out.', 1050, 560, 104, a, { al: 'left' }); text('Per million tokens, unchanged from Opus 5.5', 1056, 622, 32, a * .75 * ss(39.8, 40.2, t), { al: 'left' }); }
    if (t >= 42.9) { const f = 1 - ss(44.45, 44.95, t), a = ss(42.95, 43.4, t) * f; text(ASK, W / 2, 1002 - 262 - 0 + (1 - outExpo((t - 42.95) / .8)) * 16, 58, a, { it: 1 }); }
    if (t >= 41.9) { const f = 1 - ss(44.45, 44.95, t); text('Independent fan film, not made by Anthropic. Benchmark scores as published by Anthropic, December 21, 2026.', W / 2, 1020, 25, .72 * ss(41.9, 42.4, t) * f); }
    ovT.needsUpdate = true;
  }
  const HAL = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  window.renderShot = (name, f, q = 1) => renderFrame(f, q, SHOTS[name].f);
  window.SHOTS = SHOTS;
  window.renderFrame = (f, nScale = 1, shot) => {
    const o0 = shot ? shot(f / FPS) : {}, t0 = o0.t ?? f / FPS, e = { ...edit(t0), ...o0.e }; R.setRenderTarget(acc); R.setClearColor(0, 1); R.clear();
    for (const [name, wt] of nScale ? e.mix : []) { const s = S[name], n = Math.max(2, Math.round(e.n * nScale * (e.mix.length > 1 ? .6 : 1)));
      for (let i = 0; i < n; i++) { const t = t0 + (i + .5) / n * (t0 >= 9 && t0 < 14.5 ? .3 : .5) / FPS; const o = shot ? shot(f / FPS + t - t0, name) : {}; window.TOD = o.tod; s.update(shot ? o.t : t, e.mode); const c = s.camera; if (o.cam) { aim(c, ...o.cam); s.focus = Math.hypot(...o.cam[0].map((v, j) => v - o.cam[1][j])) * (name === 'drums' ? .87 : 1); } if (o.fov || o.fovk) c.fov = o.fov || Math.min(100, c.fov * o.fovk);
        const k = i + 1 + (f % 7) * n, r = Math.sqrt(HAL(k, 2)), th = HAL(k, 3) * 6.2832, jx = HAL(k, 5) - .5, jy = HAL(k, 7) - .5, ox = r * Math.cos(th) * s.ap, oy = r * Math.sin(th) * s.ap, P = c.projectionMatrix;
        c.updateProjectionMatrix(); c.translateX(ox); c.translateY(oy); c.updateMatrixWorld(); P.elements[8] += -P.elements[0] * ox / s.focus + jx * 2 / W; P.elements[9] += -P.elements[5] * oy / s.focus + jy * 2 / VH; c.projectionMatrixInverse.copy(P).invert();
        s.pre && s.pre(R); R.setRenderTarget(one); R.setClearColor(0, 1); R.clear(); R.render(s.scene, c);
        add.uniforms.a.value = one.texture; add.uniforms.k.value = wt / n; pass(add, acc); } }
    let src = acc; for (let i = 0; i < L; i++) { down.uniforms.a.value = src.texture; down.uniforms.p.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i === 0 ? 1 : 0; pass(down, dn[i]); src = dn[i]; }
    let u = dn[L - 1]; for (let i = L - 2; i >= 0; i--) { upm.uniforms.a.value = u.texture; upm.uniforms.b.value = dn[i].texture; upm.uniforms.p.value.set(1 / u.width, 1 / u.height); pass(upm, up[i]); u = up[i]; }
    streak.uniforms.a.value = dn[1].texture; streak.uniforms.d.value = 1 / 240; streak.uniforms.th.value = 1.1; pass(streak, st[0]); streak.uniforms.th.value = 0; streak.uniforms.a.value = st[0].texture; streak.uniforms.d.value = 5 / 240; pass(streak, st[1]); streak.uniforms.a.value = st[1].texture; streak.uniforms.d.value = 1.5 / 240; pass(streak, st[0]);
    shot ? (X.clearRect(0, 0, W, H), ovT.needsUpdate = true) : overlay(t0); const U = fin.uniforms; U.f.value = f; U.ex.value = e.ex; U.bl.value = e.bl; U.sk.value = e.sk; U.fl.value.set(...e.fl); U.fade.value = e.fade; pass(fin, null); R.getContext().finish();
  };
  window.grab = (q = .96) => cv.toDataURL('image/jpeg', q); window.READY = true;
}
init().catch(e => { console.error(e.stack || e); window.ERR = String(e); });
