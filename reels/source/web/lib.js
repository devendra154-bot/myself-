// ===== mentiby reel engine: deterministic GSAP timeline, seeked per frame =====
const MASTER = gsap.timeline({ paused: true });
const CUES = []; const WARN = [];
const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };

// title markup: *yellow* _green_ ~red~ ^blue^
function titleHTML(s) {
  const map = { '*': 'y', '_': 'g', '~': 'r', '^': 'b' };
  let out = '', cls = null;
  const tokens = s.split(/(\s+)/);
  for (let tok of tokens) {
    if (/^\s+$/.test(tok)) { out += ' '; continue; }
    let c = cls, open = tok[0], close = tok[tok.length - 1];
    if (map[open] && !cls) { cls = map[open]; c = cls; tok = tok.slice(1); }
    let ending = false;
    if (cls && map[close] === cls && tok.length) { tok = tok.slice(0, -1); ending = true; }
    out += `<span class="w ${c || ''}">${tok}</span>`;
    if (ending) cls = null;
  }
  return out;
}

function makeScene(root, sc, idx) {
  const tl = gsap.timeline();
  const text = sc.chars.join('');
  const S = {
    root, tl, dur: sc.dur, vo: sc.vo, idx, start: sc.start,
    at(word, occ = 1, off = 0) {
      if (typeof word === 'number') return word;
      let i = -1, from = 0;
      for (let k = 0; k < occ; k++) { i = text.indexOf(word, from); if (i < 0) break; from = i + 1; }
      if (i < 0) { WARN.push(`scene ${idx}: "${word}" not found`); return sc.vo + 0.5 + off; }
      return Math.max(0, sc.vo + sc.times[i] + off);
    },
    T(t) { return typeof t === 'string' ? S.at(t) : (t ?? 0); },
    add(parent, html, set) { const e = typeof html === 'string' ? $(html) : html; (parent || root).appendChild(e); if (set) gsap.set(e, set); return e; },
    sfx(n, t, v = 1) { CUES.push({ n, t: sc.start + S.T(t), v }); },
    head(tag, title, o = {}) {
      const tg = tag ? S.add(root, `<div class="tag">${tag}</div>`) : null;
      const ti = S.add(root, `<div class="title">${titleHTML(title)}</div>`, o.size ? { fontSize: o.size } : null);
      if (tg) tl.fromTo(tg, { autoAlpha: 0, y: 18, scale: .85 }, { autoAlpha: 1, y: 0, scale: 1, duration: .38, ease: 'back.out(2.2)' }, .05);
      tl.fromTo(ti.querySelectorAll('.w'), { autoAlpha: 0, y: 46, filter: 'blur(10px)' },
        { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: .5, ease: 'power3.out', stagger: .055 }, .12);
      return { tg, ti };
    },
    vis() { return S.add(root, `<div class="vis"></div>`); },
    pop(el, t, o = {}) { t = S.T(t); tl.fromTo(el, { autoAlpha: 0, scale: o.from ?? .3, rotation: o.rot ?? 0 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: o.d ?? .5, ease: o.ease ?? 'back.out(2)' }, t); if (o.sfx !== false) S.sfx(o.sfx || 'pop', t, o.v ?? .55); return t; },
    rise(el, t, o = {}) { t = S.T(t); tl.fromTo(el, { autoAlpha: 0, y: o.y ?? 50, x: o.x ?? 0 }, { autoAlpha: 1, y: 0, x: 0, duration: o.d ?? .5, ease: o.ease ?? 'power3.out', stagger: o.stagger ?? 0 }, t); if (o.sfx) S.sfx(o.sfx, t, o.v ?? .5); return t; },
    fade(el, t, o = {}) { t = S.T(t); tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: o.d ?? .4, ease: 'power1.out' }, t); return t; },
    out(el, t, o = {}) { t = S.T(t); tl.to(el, { autoAlpha: 0, scale: o.scale ?? .9, duration: o.d ?? .3, ease: 'power2.in' }, t); return t; },
    shake(el, t, amp = 14) { t = S.T(t); tl.to(el, { keyframes: { x: [0, -amp, amp, -amp * .7, amp * .7, -amp * .3, 0] }, duration: .5, ease: 'none' }, t); return t; },
    pulse(el, t, s = 1.12) { t = S.T(t); tl.to(el, { scale: s, duration: .16, yoyo: true, repeat: 1, ease: 'power2.out' }, t); return t; },
    float(el, t, amp = 12, per = 1.4) { t = S.T(t); const n = Math.max(1, Math.floor((S.dur - t) / per)); tl.to(el, { y: `-=${amp}`, duration: per / 2, yoyo: true, repeat: n * 2 - 1, ease: 'sine.inOut' }, t); },
    count(el, a, b, t, d = 1, fmt = (v) => Math.round(v)) { t = S.T(t); const o = { v: a }; el.textContent = fmt(a); tl.to(o, { v: b, duration: d, ease: 'power2.out', onUpdate: () => el.textContent = fmt(o.v) }, t); return t; },
    draw(path, t, d = .8, ease = 'power2.inOut') { t = S.T(t); const L = path.getTotalLength(); gsap.set(path, { strokeDasharray: L, strokeDashoffset: L }); tl.to(path, { strokeDashoffset: 0, duration: d, ease }, t); return t; },
    type(el, t, cps = 28, snd = true) { // reveal characters (keeps inner spans)
      t = S.T(t); const chars = [];
      const walk = (n) => { [...n.childNodes].forEach(c => { if (c.nodeType === 3) { const f = document.createDocumentFragment(); [...c.textContent].forEach(ch => { const s = document.createElement('span'); s.textContent = ch; s.style.opacity = 0; f.appendChild(s); chars.push(s); }); c.replaceWith(f); } else walk(c); }); };
      walk(el); tl.to(chars, { opacity: 1, duration: .001, stagger: 1 / cps }, t);
      if (snd) S.sfx('type', t, .35); return t + chars.length / cps;
    },
    strike(el, t, color = '#FF6161') { t = S.T(t); const l = S.add(el, `<i style="position:absolute;left:-4%;top:52%;height:6px;width:108%;background:${color};border-radius:3px;transform-origin:0 50%"></i>`); el.style.position = 'relative'; tl.fromTo(l, { scaleX: 0 }, { scaleX: 1, duration: .35, ease: 'power2.out' }, t); return t; },
    sweep(el, t, color = 'rgba(255,212,59,.28)') { t = S.T(t); el.style.position = 'relative'; const l = S.add(el, `<i style="position:absolute;left:-6px;right:-6px;top:8%;bottom:8%;background:${color};border-radius:6px;transform-origin:0 50%;z-index:-1"></i>`); el.style.zIndex = 0; el.style.isolation = 'isolate'; tl.fromTo(l, { scaleX: 0 }, { scaleX: 1, duration: .45, ease: 'power2.out' }, t); return t; },
    burst(parent, x, y, t, colors = ['#FFD43B', '#3DDC84', '#5AA9FF', '#FF6161', '#B98CFF'], n = 18) {
      t = S.T(t);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (i % 3) * .2, r = 150 + (i * 37) % 110;
        const d = S.add(parent, `<i class="abs" style="left:${x}px;top:${y}px;width:${12 + i % 3 * 5}px;height:${12 + i % 3 * 5}px;border-radius:${i % 2 ? '50%' : '3px'};background:${colors[i % colors.length]}"></i>`);
        tl.fromTo(d, { x: 0, y: 0, scale: 0, autoAlpha: 1 }, { x: Math.cos(a) * r, y: Math.sin(a) * r, scale: 1, rotation: i * 40, duration: .7, ease: 'power3.out' }, t);
        tl.to(d, { autoAlpha: 0, duration: .35 }, t + .5);
      }
      return t;
    },
  };
  return S;
}

// ---- reusable components ----
const C = {
  chip: (txt, c = 'blue', cls = '') => `<span class="chip c-${c} ${cls}">${txt}</span>`,
  emo: (e, s = 140) => `<span class="emo" style="font-size:${s}px">${e}</span>`,
  win: (title, body, w = 860) => `<div class="win" style="width:${w}px"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><b>${title}</b></div><div class="body">${body}</div></div>`,
  // VS two-panel layout. returns {L,R,vs}
  vs(S, vis, lname = 'RAVI', rname = 'KIRAN', lc = 'red', rc = 'green') {
    const L = S.add(vis, `<div class="panel l"><div class="ph c-${lc}">${lname}</div></div>`);
    const R = S.add(vis, `<div class="panel r"><div class="ph c-${rc}">${rname}</div></div>`);
    const v = S.add(vis, `<div class="vsb abs" style="left:492px;top:312px">VS</div>`);
    S.tl.fromTo(L, { autoAlpha: 0, x: -80 }, { autoAlpha: 1, x: 0, duration: .5, ease: 'power3.out' }, .2);
    S.tl.fromTo(R, { autoAlpha: 0, x: 80 }, { autoAlpha: 1, x: 0, duration: .5, ease: 'power3.out' }, .2);
    S.pop(v, .45, { sfx: 'pop2' });
    return { L, R, v };
  },
  endCard(S, emoji, ask, opts = {}) {
    const vis = S.vis();
    const e = S.add(vis, `<div class="abs" style="left:0;right:0;top:20px;text-align:center">${C.emo(emoji, 170)}</div>`);
    S.pop(e, .15); S.float(e.firstChild, 1, 10);
    if (ask) { const a = S.add(vis, `<div class="abs" style="left:60px;right:60px;top:250px;text-align:center"><span class="bubble them" style="display:inline-block">${ask}</span></div>`); S.rise(a, opts.askAt ?? .5, { sfx: 'pop' }); }
    const f = S.add(vis, `<div class="abs" style="left:0;right:0;top:420px;text-align:center"><div style="font-size:56px;font-weight:700">Follow</div><div class="yel" style="font-size:72px;font-weight:700;margin-top:4px">@mentiby.official</div></div>`);
    const t2 = opts.followAt != null ? S.T(opts.followAt) : S.at(opts.followWord || 'follow', opts.followOcc || 1, -.2);
    S.rise(f, t2, { sfx: 'whoosh', v: .4 });
    const b = S.add(vis, `<div class="abs" style="left:0;right:0;top:640px;text-align:center"><span class="cta-btn">＋ Follow mentiby</span></div>`);
    S.pop(b, t2 + .45, { sfx: 'ding', v: .5 });
    S.pulse(b.firstChild, t2 + 1.4, 1.08);
    return vis;
  },
};

function boot(reel) {
  const TL = window.TL, R = window.REEL;
  if (R.glow) document.documentElement.style.setProperty('--glow', R.glow);
  MASTER.fromTo('#prog i', { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: TL.total }, 0);
  MASTER.fromTo('#grid', { x: 0, y: 0 }, { x: -72, y: -144, ease: 'none', duration: TL.total }, 0);
  MASTER.fromTo('#glow', { scale: .9 }, { scale: 1.15, ease: 'sine.inOut', duration: TL.total / 4, yoyo: true, repeat: 3 }, 0);
  MASTER.fromTo('#wm', { autoAlpha: 0 }, { autoAlpha: 1, duration: .6 }, .2);
  const holder = document.getElementById('scenes');
  R.scenes.forEach((fn, i) => {
    const sc = TL.scenes[i];
    const root = $(`<div class="scene" data-i="${i}"></div>`); holder.appendChild(root);
    const S = makeScene(root, sc, i);
    fn(S);
    MASTER.add(S.tl, sc.start);
    // slow push-in on every scene
    MASTER.fromTo(root, { scale: 1 }, { scale: 1.035, ease: 'none', duration: sc.dur }, sc.start);
    MASTER.fromTo(root, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: .34, ease: 'power3.out' }, sc.start);
    if (i < R.scenes.length - 1) MASTER.to(root, { autoAlpha: 0, y: -28, filter: 'blur(6px)', duration: .26, ease: 'power2.in' }, sc.start + sc.dur - .26);
    if (i > 0) CUES.push({ n: 'whoosh', t: Math.max(0, sc.start - .12), v: .32 });
  });
  if (R.global) {
    const G = {
      layer: document.getElementById('global'), tl: MASTER,
      start: (i) => TL.scenes[i].start, end: (i) => TL.scenes[i].start + TL.scenes[i].dur,
      ctx: (i) => { const S = makeScene(document.getElementById('global'), TL.scenes[i], i); MASTER.add(S.tl, TL.scenes[i].start); return S; },
    };
    R.global(G);
  }
  MASTER.seek(0);
  window.TOTAL = TL.total; window.CUES = CUES; window.WARN = WARN;
  window.seek = (t) => { MASTER.seek(t, false); };
  document.fonts.load('700 74px "Space Grotesk"').then(() => document.fonts.load('40px "Noto Color Emoji"', '🎓')).then(() => document.fonts.ready).then(() => { window.READY = true; });
}
