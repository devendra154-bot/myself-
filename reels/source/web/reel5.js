// REEL 5 — Confused student to a clear plan (before / after)
const CHAOS = [['Python?', 'blue', 90, 40], ['Java?', 'purple', 600, 10], ['GATE?', 'red', 330, 190], ['Job?', 'green', 760, 230], ['MBA?', 'yellow', 70, 330], ['Data Science?', 'blue', 470, 390], ['Govt job?', 'grey', 150, 520], ['Higher studies?', 'purple', 520, 560]];
window.REEL = {
  glow: 'rgba(185,140,255,.08)',
  scenes: [
    // 0 — confused mode
    (S) => {
      S.head('BEFORE', 'Confused mode 😵‍💫');
      const v = S.vis();
      const kw = ['Python', 'Java', 'GATE', 'job', 'ఇలా', 'ఇలా', 'confused', 'confused'];
      CHAOS.forEach(([t, c, x, y], i) => {
        const e = S.add(v, `<div class="abs" style="left:${x}px;top:${y}px">${C.chip(t, c)}</div>`);
        S.pop(e, S.at(kw[i], 1, (i % 2) * .15), { rot: (i % 2 ? 1 : -1) * 20, sfx: i < 4 ? 'pop' : (i === 4 ? 'pop2' : false), v: .45 });
        const n = Math.floor((S.dur - 1) / .9);
        S.tl.to(e, { x: (i % 2 ? 1 : -1) * (14 + i * 2), y: (i % 3 - 1) * 16, rotation: (i % 2 ? 4 : -4), duration: .9, yoyo: true, repeat: n, ease: 'sine.inOut' }, S.at(kw[i], 1, .4));
      });
      S.tl.to(S.root.querySelector('.title'), { keyframes: { rotation: [0, -2, 2, -1, 0] }, duration: .6 }, S.at('confused'));
      S.sfx('error', S.at('confused'), .3);
    },
    // 1 — busy, zero progress
    (S) => {
      S.head('BEFORE', 'Busy… but *0* progress');
      const v = S.vis();
      const st = S.add(v, `<div class="card abs" style="left:110px;top:0;width:860px;padding:34px 40px">
        <div class="lbl">SCREEN TIME TODAY</div>
        <div class="row" style="justify-content:flex-start;gap:20px;margin-top:16px">${C.emo('📱', 70)}<span style="font-size:46px;font-weight:700">Reels</span><span class="mono red" style="margin-left:auto;font-size:50px;font-weight:700" id="h">0h 00m</span></div>
        <div class="row" style="justify-content:flex-start;gap:20px;margin-top:18px">${C.emo('▶️', 70)}<span style="font-size:46px;font-weight:700">Tutorials</span><span class="mono yel" style="margin-left:auto;font-size:40px;font-weight:700" id="t">0 started</span></div></div>`);
      S.rise(st, 'reels', { sfx: 'swipe' });
      const h = st.querySelector('#h'); const o = { v: 0 };
      S.tl.to(o, { v: 272, duration: 1.4, ease: 'power2.out', onUpdate: () => h.textContent = `${Math.floor(o.v / 60)}h ${String(Math.floor(o.v % 60)).padStart(2, '0')}m` }, S.at('reels', 1, .2));
      const tt = st.querySelector('#t');
      S.tl.set(tt, { textContent: '1 started' }, S.at('tutorial')); S.sfx('pop2', 'tutorial', .4);
      S.tl.set(tt, { textContent: '2 started' }, S.at('tutorial', 2)); S.sfx('pop2', S.at('tutorial', 2), .4);
      S.tl.set(tt, { textContent: '3 started · 0 done' }, S.at('tutorial', 2, .7));
      const pb = S.add(v, `<div class="abs" style="left:110px;top:400px;width:860px">
        <div class="row" style="justify-content:space-between"><span class="lbl">CAREER PROGRESS</span><span class="mono red" style="font-size:44px;font-weight:700">0%</span></div>
        <div style="margin-top:14px;height:36px;border-radius:18px;background:#26262b;overflow:hidden"><i style="display:block;height:100%;width:6%;background:#FF6161;border-radius:18px"></i></div></div>`);
      S.rise(pb, 'Progress'); S.shake(pb, 'zero', 12); S.sfx('error', 'zero', .4);
    },
    // 2 — the 15-min mentor call
    (S) => {
      S.head('THE TURN', 'One *15-min* mentor call');
      const v = S.vis();
      const ring = [0, 1, 2].map(i => S.add(v, `<div class="abs" style="left:415px;top:40px;width:250px;height:250px;border-radius:50%;border:5px solid #3DDC84"></div>`));
      const ph = S.add(v, `<div class="abs" style="left:415px;top:40px;width:250px;height:250px;border-radius:50%;background:#3DDC84;display:flex;align-items:center;justify-content:center">${C.emo('📞', 120)}</div>`);
      const tc = S.at('mentor');
      S.pop(ph, tc, { sfx: 'ding', v: .4 });
      ring.forEach((r, i) => S.tl.fromTo(r, { scale: 1, autoAlpha: .8 }, { scale: 1.9, autoAlpha: 0, duration: 1.4, repeat: 2, ease: 'power1.out' }, tc + i * .45));
      const tm = S.add(v, `<div class="abs" style="left:0;right:0;top:350px;text-align:center"><span class="mono" style="font-size:96px;font-weight:700" id="c">00:00</span><div class="lbl" style="margin-top:4px">WITH MENTOR 🧑‍🏫</div></div>`);
      S.rise(tm, 'పదిహేను'); const o = { v: 0 }, c = tm.querySelector('#c');
      S.tl.to(o, { v: 900, duration: 1.4, ease: 'power1.inOut', onUpdate: () => c.textContent = `${String(Math.floor(o.v / 60)).padStart(2, '0')}:${String(Math.floor(o.v % 60)).padStart(2, '0')}` }, S.at('పదిహేను'));
      const q = S.add(v, `<div class="abs" style="left:0;right:0;top:580px;text-align:center">${C.chip('Only 3 questions', 'yellow', 'fill-yellow')}</div>`);
      S.pop(q, 'questions', { sfx: 'pop2' });
    },
    // 3 — the 3 questions
    (S) => {
      S.head('3 QUESTIONS', 'The mentor *asked:*');
      const v = S.vis();
      const qs = [['What do you enjoy?', '❤️', 'ఇష్టం'], ['Job or higher studies?', '🧭', 'Job'], ['Hours per day?', '⏰', 'గంటలు']];
      qs.forEach(([t, e, k], i) => {
        const c = S.add(v, `<div class="card abs row" style="left:100px;width:880px;top:${i * 190}px;height:160px;justify-content:flex-start;gap:28px;padding-left:36px">
          <span class="mono yel" style="font-size:56px;font-weight:700">0${i + 1}</span>${C.emo(e, 64)}<span style="font-size:48px;font-weight:700">${t}</span></div>`);
        S.rise(c, S.at(k, 1, -.25), { x: 60, y: 0, sfx: 'pop', v: .5 });
      });
    },
    // 4 — chaos collapses into one goal
    (S) => {
      S.head('AFTER', '*1 clear goal* 🎯');
      const v = S.vis();
      const tg = S.at('goal', 1, -.4);
      CHAOS.forEach(([t, c, x, y], i) => {
        const e = S.add(v, `<div class="abs" style="left:${x}px;top:${y}px">${C.chip(t, c)}</div>`);
        S.tl.fromTo(e, { autoAlpha: 0 }, { autoAlpha: .9, duration: .2 }, .1);
        S.tl.to(e, { left: 440, top: 300, scale: .2, autoAlpha: 0, duration: .55, ease: 'power3.in' }, tg + i * .04);
      });
      S.sfx('whoosh', tg, .6);
      const g = S.add(v, `<div class="abs" style="left:0;right:0;top:220px;text-align:center"><div class="card" style="display:inline-flex;flex-direction:column;align-items:center;gap:10px;padding:40px 60px;border-color:#3DDC84;background:#102a1b">${C.emo('🎯', 120)}<span class="big grn" style="font-size:72px">Web Developer</span></div></div>`);
      const tw = S.at('Web');
      S.pop(g, tg + .6, { sfx: 'impact', v: .5, from: .2 }); S.sfx('ding', tw, .5);
      S.burst(v, 540, 370, tg + .65);
    },
    // 5 — 90 day plan
    (S) => {
      S.head('AFTER', 'Clear *90-day* plan');
      const v = S.vis();
      const ms = [['MONTH 1', 'HTML · CSS · JS', '🧱', 'blue', 'one'], ['MONTH 2', 'React', '⚛️', 'purple', 'two'], ['MONTH 3', 'Projects + Resume', '🚀', 'green', 'three']];
      const line = S.add(v, `<div class="abs" style="left:150px;top:120px;width:780px;height:8px;background:#2b2b31;border-radius:4px"><i style="display:block;height:100%;width:100%;background:#FFD43B;border-radius:4px;transform-origin:0 50%;transform:scaleX(0)"></i></div>`);
      S.fade(line, .3);
      ms.forEach(([m, t, e, c, k], i) => {
        const card = S.add(v, `<div class="card abs col" style="left:${60 + i * 330}px;top:200px;width:300px;height:400px;justify-content:center;padding:20px">
          <span class="chip c-${c} sm">${m}</span>${C.emo(e, 100)}<div style="font-size:40px;font-weight:700;text-align:center;line-height:1.15">${t}</div></div>`);
        const dot = S.add(v, `<div class="abs dot" style="left:${195 + i * 330}px;top:111px;background:#FFD43B"></div>`);
        const tk = S.at(k, 1, -.2);
        S.rise(card, tk, { sfx: 'pop', v: .5 }); S.pop(dot, tk, { sfx: false });
        S.tl.to(line.firstChild, { scaleX: (i + 1) / 3, duration: .4, ease: 'power2.out' }, tk);
      });
      const d = S.add(v, `<div class="abs" style="left:0;right:0;top:-10px;text-align:center">${C.chip('📅 90 days', 'yellow')}</div>`);
      S.pop(d, 'తొంభై', { sfx: 'pop2' });
    },
    // 6 — before vs after split wipe
    (S) => {
      S.head('BEFORE vs AFTER', 'Same student.');
      const v = S.vis();
      const L = S.add(v, `<div class="panel l" style="border-color:#5a2a2a;background:#1d1214"><div class="ph c-red">BEFORE</div></div>`);
      const R = S.add(v, `<div class="panel r" style="border-color:#1f5a3a;background:#101d16"><div class="ph c-green">AFTER</div></div>`);
      S.rise(L, 'Before', { x: -60, y: 0, sfx: 'swipe' });
      const tabs = S.add(L, `<div class="abs" style="left:40px;top:120px;width:390px;display:grid;grid-template-columns:repeat(5,70px);gap:10px"></div>`);
      const ts = []; for (let i = 0; i < 10; i++) ts.push(S.add(tabs, `<div style="height:52px;border-radius:10px 10px 4px 4px;background:#3a2326;border:2px solid #FF6161"></div>`));
      S.tl.fromTo(ts, { autoAlpha: 0, y: -20 }, { autoAlpha: 1, y: 0, duration: .2, stagger: .06 }, S.at('పది'));
      const lt = S.add(L, `<div class="abs col" style="left:0;right:0;top:300px"><span class="mono red" style="font-size:96px;font-weight:700">10</span><span class="lbl">TABS OPEN</span><span class="mono red" style="font-size:60px;font-weight:700;margin-top:30px">0%</span><span class="lbl">PROGRESS</span></div>`);
      S.rise(lt, S.at('పది', 1, .3));
      S.rise(R, 'After', { x: 60, y: 0, sfx: 'swipe' });
      const rt = S.add(R, `<div class="abs col" style="left:0;right:0;top:110px">${C.emo('🎯', 110)}<span class="mono grn" style="font-size:96px;font-weight:700;margin-top:6px">1</span><span class="lbl">GOAL</span></div>`);
      S.pop(rt, 'ఒకే');
      const days = S.add(R, `<div class="abs row" style="left:0;right:0;top:520px;gap:10px"></div>`);
      const ds = []; for (let i = 0; i < 7; i++) ds.push(S.add(days, `<div style="width:46px;height:46px;border-radius:10px;background:#3DDC84;display:flex;align-items:center;justify-content:center;color:#0b2a17;font-weight:700;font-size:28px">✓</div>`));
      S.tl.fromTo(ds, { scale: 0 }, { scale: 1, duration: .25, ease: 'back.out(3)', stagger: .08 }, S.at('progress', 2, -.3));
      S.sfx('ding', S.at('progress', 2), .45);
      const dl = S.add(R, `<div class="abs" style="left:0;right:0;top:600px;text-align:center"><span class="lbl">DAILY PROGRESS</span></div>`);
      S.fade(dl, S.at('progress', 2));
    },
    // 7 — lesson
    (S) => {
      S.head('THE LESSON', 'What you really need');
      const v = S.vis();
      const m = S.add(v, `<div class="abs" style="left:0;right:0;top:40px;text-align:center"><span class="gry" style="font-size:96px;font-weight:700;position:relative;display:inline-block" id="m">Motivation</span></div>`);
      S.rise(m, 'motivation'); S.strike(m.querySelector('#m'), S.at('కాదు'));
      S.tl.to(m, { opacity: .45, scale: .85, duration: .3 }, S.at('కాదు', 1, .3));
      const c = S.add(v, `<div class="abs" style="left:0;right:0;top:230px;text-align:center"><span class="yel" style="font-size:180px;font-weight:700;letter-spacing:-3px">Clarity</span></div>`);
      const tc = S.at('Clarity');
      S.pop(c, tc, { sfx: 'impact', v: .55, from: .4 });
      S.tl.fromTo(c.firstChild, { textShadow: '0 0 0 rgba(255,212,59,0)' }, { textShadow: '0 0 60px rgba(255,212,59,.6)', duration: .6 }, tc + .1);
      const gt = S.add(v, `<div class="abs" style="left:0;right:0;top:500px;text-align:center"><span class="big" style="font-size:80px">Clarity <span class="yel">&gt;</span> <span class="gry">Motivation</span></span></div>`);
      S.rise(gt, tc + .6);
    },
    // 8 — CTA
    (S) => {
      S.head('SAVE THIS', 'Confused? *Start here.*');
      C.endCard(S, '🧭', 'Save this reel 🔖', { askAt: 'save' });
    },
  ],
};
