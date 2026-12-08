// REEL 3 — Roadmap: diploma to first job in 30 seconds
const STEPS = [
  ['Branch basics', ['Maths', 'Core subjects'], 'blue'],
  ['Pick ONE skill', ['Web Dev', 'AutoCAD', 'PLC'], 'purple'],
  ['Build 2 projects', ['Project 1', 'Project 2'], 'yellow'],
  ['Internship', ['Any company ✓'], 'green'],
  ['Resume + LinkedIn', ['1 page', 'Clean profile'], 'blue'],
  ['Apply + Mock', ['50 applies', 'Mock interviews'], 'purple'],
];
const stepScene = (n, tag, title, emo, kw) => (S) => {
  S.head(`STEP ${n}/6`, title);
};
window.REEL = {
  glow: 'rgba(90,169,255,.08)',
  scenes: [
    // 0 — hook
    (S) => {
      S.head('ROADMAP', 'Diploma → *First Job*');
      const v = S.vis();
      const a = S.add(v, `<div class="abs col" style="left:90px;top:120px">${C.emo('🎓', 150)}<span class="chip c-blue sm">DIPLOMA</span></div>`);
      const b = S.add(v, `<div class="abs col" style="left:770px;top:120px">${C.emo('💼', 150)}<span class="chip c-green sm">FIRST JOB</span></div>`);
      const svg = S.add(v, `<svg class="abs" style="left:0;top:0" width="1080" height="760"><path d="M290 200 C 420 80, 640 80, 760 200" stroke="#FFD43B" stroke-width="8" fill="none" stroke-dasharray="18 16" stroke-linecap="round"/></svg>`);
      S.pop(a, 'Diploma'); S.pop(b, 'job');
      S.draw(svg.querySelector('path'), 'roadmap', .9);
      const tm = S.add(v, `<div class="abs" style="left:0;right:0;top:420px;text-align:center"><div class="card" style="display:inline-flex;align-items:center;gap:22px;padding:22px 44px;border-radius:30px;border-color:#FFD43B">${C.emo('⏱️', 90)}<span class="mono yel" style="font-size:110px;font-weight:700">0:30</span></div></div>`);
      S.pop(tm, 'ముప్పై', { sfx: 'impact', v: .45 });
      S.pulse(tm.firstChild, 'Timer', 1.1); S.sfx('tick', 'Timer', .7); S.sfx('riser', S.at('Timer', 1, .2), .3);
    },
    stepScene(1, '', 'Strong *basics*'),
    stepScene(2, '', 'Pick *ONE* skill'),
    stepScene(3, '', 'Build *2 projects*'),
    stepScene(4, '', 'Get an *internship*'),
    stepScene(5, '', 'Resume + *LinkedIn*'),
    (S) => {
      S.head('STEP 6/6', 'Apply + *mock interviews*');
      const td = S.at('Done');
      const o = S.add(S.root, `<div class="abs" style="left:0;right:0;top:860px;text-align:center;z-index:9"><div class="card" style="display:inline-flex;align-items:center;gap:24px;padding:30px 50px;border-color:#3DDC84;background:#102a1b">${C.emo('🎉', 100)}<span class="big grn" style="font-size:80px">FIRST JOB!</span></div></div>`);
      S.pop(o, td, { sfx: 'impact', v: .6, from: .5 }); S.sfx('ding', td + .1, .6);
      S.burst(S.root, 540, 930, td + .1, undefined, 26);
    },
    // 7 — bonus fork
    (S) => {
      S.head('BONUS TIP', 'Job or *Lateral entry?*');
      const v = S.vis();
      const me = S.add(v, `<div class="abs" style="left:0;right:0;top:0;text-align:center">${C.emo('🤔', 130)}</div>`);
      S.pop(me, .3);
      const svg = S.add(v, `<svg class="abs" style="left:0;top:0" width="1080" height="760"><path class="p1" d="M540 160 C 540 240, 290 230, 290 320" stroke="#5AA9FF" stroke-width="8" fill="none" stroke-linecap="round"/><path class="p2" d="M540 160 C 540 240, 790 230, 790 320" stroke="#B98CFF" stroke-width="8" fill="none" stroke-linecap="round"/></svg>`);
      const tj = S.at('Job'), tl2 = S.at('lateral');
      S.draw(svg.querySelector('.p1'), tj, .5); S.draw(svg.querySelector('.p2'), tl2, .5);
      const c1 = S.add(v, `<div class="card abs col" style="left:120px;top:330px;width:340px;height:250px;justify-content:center">${C.emo('💼', 90)}<div class="big" style="font-size:44px">Job now</div></div>`);
      const c2 = S.add(v, `<div class="card abs col" style="left:620px;top:330px;width:340px;height:250px;justify-content:center">${C.emo('🎓', 90)}<div class="big" style="font-size:44px">B.Tech</div><span class="lbl" style="font-size:22px">LATERAL ENTRY</span></div>`);
      S.pop(c1, tj + .3); S.pop(c2, tl2 + .3);
      const tb = S.at('రెండూ');
      [c1, c2].forEach((c, i) => { const k = S.add(c, `<div class="abs" style="right:-22px;top:-26px">${C.chip('✓', 'green', 'fill-green')}</div>`); S.pop(k, tb + i * .2, { sfx: i ? false : 'ding', v: .45 }); S.tl.to(c, { borderColor: '#3DDC84', duration: .3 }, tb + i * .2); });
      const ch = S.add(v, `<div class="abs" style="left:0;right:0;top:630px;text-align:center">${C.chip('Decide by YOUR situation', 'yellow')}</div>`);
      S.pop(ch, 'situation', { sfx: 'pop2' });
    },
    // 8 — CTA
    (S) => {
      S.head('SAVE THIS', 'Share with a *diploma friend*', { size: 66 });
      C.endCard(S, '📤', 'Save 🔖 &amp; Share 📤', { askAt: 'save' });
    },
  ],
  global(G) {
    const L = G.layer, tl = G.tl;
    const t0 = G.start(1), t1 = G.end(6);
    const box = $(`<div class="abs" style="left:0;top:560px;width:1080px;height:780px"></div>`); L.appendChild(box);
    tl.fromTo(box, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .45, ease: 'power3.out' }, t0);
    tl.to(box, { autoAlpha: 0, y: -30, filter: 'blur(6px)', duration: .3 }, t1 - .3);
    const RH = 122, X = 130;
    const rail = $(`<div class="abs" style="left:${X + 27}px;top:40px;width:6px;height:${RH * 5}px;background:#2b2b31;border-radius:3px"><i style="display:block;width:100%;height:100%;background:#3DDC84;border-radius:3px;transform-origin:50% 0;transform:scaleY(0)"></i></div>`); box.appendChild(rail);
    const rows = STEPS.map(([t, chips, c], i) => {
      const r = $(`<div class="abs" style="left:${X}px;top:${i * RH + 10}px;width:860px;height:${RH}px;display:flex;gap:30px;align-items:flex-start">
        <div class="node" style="flex:none;width:60px;height:60px;border-radius:50%;background:#26262b;border:4px solid #3a3a42;display:flex;align-items:center;justify-content:center;font-family:'Space Mono';font-weight:700;font-size:28px;color:#8b8b8f">${i + 1}</div>
        <div><div class="st" style="font-size:46px;font-weight:700;line-height:1.05;color:#77777d">${t}</div><div class="row cs" style="justify-content:flex-start;gap:10px;margin-top:10px">${chips.map(x => C.chip(x, c, 'sm')).join('')}</div></div></div>`);
      box.appendChild(r); return r;
    });
    rows.forEach((r, i) => {
      const s = G.start(i + 1), e = G.end(i + 1);
      const ctx = G.ctx(i + 1);
      const node = r.querySelector('.node'), st = r.querySelector('.st'), cs = r.querySelectorAll('.chip');
      gsap.set(cs, { autoAlpha: 0 });
      tl.to(node, { background: '#FFD43B', borderColor: '#FFD43B', color: '#111', scale: 1.18, boxShadow: '0 0 40px rgba(255,212,59,.6)', duration: .3, ease: 'back.out(3)' }, s + .1);
      tl.to(st, { color: '#ffffff', x: 8, duration: .3 }, s + .1);
      ctx.sfx('pop2', .1, .5);
      // chips appear on their spoken word where possible
      cs.forEach((c, k) => { const t = s + Math.min(ctx.dur - .6, .7 + k * .45); tl.fromTo(c, { autoAlpha: 0, y: 14, scale: .8 }, { autoAlpha: 1, y: 0, scale: 1, duration: .3, ease: 'back.out(2)' }, t); });
      // done
      tl.to(node, { background: '#3DDC84', borderColor: '#3DDC84', color: '#0b2a17', scale: 1, boxShadow: '0 0 0 rgba(0,0,0,0)', duration: .25 }, e - .2);
      tl.set(node, { innerHTML: '✓' }, e - .2);
      tl.to(st, { color: '#cfcfd4', x: 0, duration: .25 }, e - .2);
      if (i < 5) tl.to(rail.firstChild, { scaleY: (i + 1) / 5, duration: .35, ease: 'power2.inOut' }, e - .2);
    });
    // countdown timer
    const tdone = G.start(6) + G.ctx(6).at('Done');
    const tm = $(`<div class="abs" style="right:60px;top:70px"><div class="card" style="display:flex;align-items:center;gap:14px;padding:12px 26px;border-radius:20px;border-color:#FFD43B">${C.emo('⏱️', 50)}<span class="mono yel" style="font-size:54px;font-weight:700">0:30</span></div></div>`);
    L.appendChild(tm);
    const num = tm.querySelector('.mono');
    tl.fromTo(tm, { autoAlpha: 0, x: 60 }, { autoAlpha: 1, x: 0, duration: .4, ease: 'power3.out' }, t0);
    const o = { v: 30 };
    tl.to(o, { v: 0, duration: tdone - t0, ease: 'none', onUpdate: () => num.textContent = '0:' + String(Math.ceil(o.v)).padStart(2, '0') }, t0);
    tl.to(tm.firstChild, { borderColor: '#3DDC84', duration: .2 }, tdone); tl.to(num, { color: '#3DDC84', duration: .2 }, tdone);
    tl.to(tm, { scale: 1.15, duration: .15, yoyo: true, repeat: 1 }, tdone);
    tl.to(tm, { autoAlpha: 0, duration: .3 }, t1 - .3);
  },
};
