// REEL 1 — A student with a mentor vs without one
const P = (S, panel, html, top, set) => S.add(panel, `<div class="abs" style="left:0;right:0;top:${top}px;display:flex;justify-content:center">${html}</div>`, set);

window.REEL = {
  glow: 'rgba(255,212,59,.07)',
  scenes: [
    // 0 — hook: same start
    (S) => {
      S.head('SAME START', 'Same college. *Same* marks.');
      const v = S.vis();
      const card = (x, name, c) => S.add(v, `<div class="card abs" style="left:${x}px;top:30px;width:400px;height:470px;display:flex;flex-direction:column;align-items:center;padding-top:40px;gap:18px">
        ${C.emo('🧑‍🎓', 170)}<div class="big" style="font-size:58px">${name}</div>
        <div class="row" style="gap:10px">${C.chip('B.Tech', 'blue', 'sm')}${C.chip('8.1 CGPA', 'purple', 'sm')}</div></div>`);
      const a = card(90, 'Ravi'), b = card(590, 'Kiran');
      S.rise(a, .35, { sfx: 'pop' }); S.rise(b, .5);
      const later = S.add(v, `<div class="abs" style="left:0;right:0;top:545px;text-align:center"><span class="chip c-yellow">⏳ 4 YEARS LATER</span></div>`);
      S.pop(later, 'నాలుగేళ్ల', { sfx: 'swipe' });
      const job = S.add(b, `<div class="abs" style="right:-24px;top:-30px">${C.emo('💼', 100)}</div>`);
      const cj = S.add(b, `<div class="abs" style="left:0;right:0;bottom:-30px;text-align:center">${C.chip('JOB ✓', 'green', 'fill-green')}</div>`);
      S.pop(job, 'job', { sfx: 'ding', v: .45 }); S.pop(cj, S.at('job', 1, .1), { sfx: false });
      const q = S.add(a, `<div class="abs" style="right:-24px;top:-30px">${C.emo('❓', 100)}</div>`);
      const cq = S.add(a, `<div class="abs" style="left:0;right:0;bottom:-30px;text-align:center">${C.chip('CONFUSED', 'red')}</div>`);
      S.pop(q, 'confusion', { sfx: 'error', v: .35 }); S.pop(cq, S.at('confusion', 1, .1), { sfx: false }); S.shake(a, S.at('confusion', 1, .3));
      const why = S.add(v, `<div class="abs big yel" style="left:0;right:0;top:640px;text-align:center;font-size:70px">Why? 🤔</div>`);
      S.pop(why, 'ఎందుకు', { sfx: 'pop2' });
    },
    // 1 — the difference
    (S) => {
      S.head('THE DIFFERENCE', 'Kiran had a *mentor*');
      const v = S.vis();
      const k = S.add(v, `<div class="abs col" style="left:600px;top:330px">${C.emo('🧑‍🎓', 170)}<div class="big" style="font-size:50px">Kiran</div></div>`);
      const m = S.add(v, `<div class="abs col" style="left:620px;top:-10px">${C.emo('🧑‍🏫', 130)}<span class="chip sm c-yellow">MENTOR</span></div>`);
      const r = S.add(v, `<div class="abs col" style="left:160px;top:330px">${C.emo('🧑‍🎓', 170)}<div class="big" style="font-size:50px">Ravi</div></div>`);
      const svg = S.add(v, `<svg class="abs" style="left:0;top:0" width="1080" height="760"><path d="M690 225 C 740 260, 740 290, 690 330" stroke="#FFD43B" stroke-width="7" fill="none" stroke-dasharray="1" stroke-linecap="round"/></svg>`);
      S.rise(k, .3); S.rise(r, .3);
      S.pop(m, 'mentor', { sfx: 'ding', v: .45 }); S.draw(svg.querySelector('path'), S.at('mentor', 1, .2), .5);
      S.float(m.firstChild, S.at('mentor', 1, .6), 10);
      S.tl.to(r, { opacity: .35, filter: 'grayscale(1)', duration: .4 }, S.at('Ravi'));
      const no = S.add(v, `<div class="abs" style="left:130px;top:600px">${C.chip('NO MENTOR ✗', 'red')}</div>`);
      S.pop(no, 'లేడు', { sfx: 'error', v: .3 });
    },
    // 2 — round 1
    (S) => {
      S.head('ROUND 1', 'What to *learn?*');
      const v = S.vis(); const { L, R } = C.vs(S, v);
      const tiles = [];
      for (let i = 0; i < 10; i++) {
        const x = 70 + (i % 3) * 112 + (i % 2) * 14, y = 120 + Math.floor(i / 3) * 112 + (i % 3) * 8;
        tiles.push(S.add(L, `<div class="abs" style="left:${x}px;top:${y}px;width:100px;height:74px;border-radius:14px;background:#e33;display:flex;align-items:center;justify-content:center;transform:rotate(${(i * 23) % 17 - 8}deg)"><span style="font-size:34px;color:#fff">▶</span></div>`));
      }
      const t10 = S.at('పది');
      S.tl.fromTo(tiles, { autoAlpha: 0, scale: .2, y: -60 }, { autoAlpha: 1, scale: 1, y: 0, duration: .35, ease: 'back.out(2)', stagger: .08 }, t10);
      S.sfx('pop', t10, .4); S.sfx('pop', t10 + .4, .4); S.sfx('pop', t10 + .7, .4);
      const lt = P(S, L, `<span class="chip c-red sm">10 courses 😵</span>`, 590);
      S.pop(lt, S.at('start'), { sfx: false });
      // roadmap
      const svg = S.add(R, `<svg class="abs" style="left:0;top:0" width="470" height="720"><path d="M235 130 L235 520" stroke="#3DDC84" stroke-width="8" stroke-linecap="round"/></svg>`);
      const dots = [0, 1, 2, 3].map(i => S.add(R, `<div class="abs" style="left:205px;top:${115 + i * 128}px;width:60px;height:60px;border-radius:50%;background:#3DDC84;color:#0b2a17;font-weight:700;font-size:30px;display:flex;align-items:center;justify-content:center">${i + 1}</div>`));
      const tr = S.at('roadmap', 1, -.3);
      S.draw(svg.querySelector('path'), tr, .9);
      S.tl.fromTo(dots, { scale: 0 }, { scale: 1, duration: .35, ease: 'back.out(3)', stagger: .22 }, tr);
      S.sfx('pop2', tr, .4); S.sfx('pop2', tr + .45, .4);
      const rt = P(S, R, `<span class="chip c-green sm">1 roadmap ✅</span>`, 590);
      S.pop(rt, tr + .8, { sfx: 'ding', v: .35 });
    },
    // 3 — round 2
    (S) => {
      S.head('ROUND 2', 'Stuck on an *error*');
      const v = S.vis(); const { L, R } = C.vs(S, v);
      const err = P(S, L, `<div class="win" style="width:400px"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div><div class="body" style="font-size:26px;color:#FF6161">Error:\nline 12 ✗</div></div>`, 120);
      S.rise(err, 'error', { sfx: 'error', v: .4 }); S.shake(err, S.at('error', 1, .3), 10);
      const clk = P(S, L, `<div class="col">${C.emo('⏳', 110)}<div class="big red" style="font-size:60px">Day <b class="d">1</b></div></div>`, 340);
      S.rise(clk, 'మూడు'); S.count(clk.querySelector('.d'), 1, 3, S.at('మూడు', 1, .2), 1.1);
      S.sfx('tick', S.at('మూడు', 1, .2), .5); S.sfx('tick', S.at('మూడు', 1, .7), .5); S.sfx('tick', S.at('మూడు', 1, 1.2), .5);
      const b1 = P(S, R, `<div class="bubble me" style="font-size:30px;padding:18px 22px">Sir, line 12 error? 🙏</div>`, 120);
      const b2 = P(S, R, `<div class="bubble them" style="font-size:30px;padding:18px 22px">Missing ) 😉</div>`, 250);
      S.rise(b1, 'అడుగుతాడు', { sfx: 'pop' }); S.rise(b2, S.at('అడుగుతాడు', 1, .6), { sfx: 'pop' });
      const fx = P(S, R, `<div class="col">${C.emo('⚡', 110)}<div class="big grn" style="font-size:60px">10 min</div></div>`, 380);
      S.pop(fx, 'fix', { sfx: 'ding', v: .45 });
    },
    // 4 — round 3
    (S) => {
      S.head('ROUND 3', 'Final year *project*');
      const v = S.vis(); const { L, R } = C.vs(S, v);
      const doc = P(S, L, C.emo('📋', 150), 130); S.pop(doc, 'copy');
      const keys = P(S, L, `<div class="row" style="gap:12px">${C.chip('Ctrl+C', 'grey')}${C.chip('Ctrl+V', 'grey')}</div>`, 340);
      S.rise(keys, S.at('copy', 1, .2), { sfx: 'pop2' });
      const lab = P(S, L, `<span class="chip c-red sm">COPIED ✗</span>`, 470); S.pop(lab, S.at('copy', 1, .6), { sfx: false });
      const code = P(S, R, C.win('main.py', `<span class="pur">def</span> <span class="blu">solve</span>():\n  <span class="grn">fix</span>(real)`, 400), 130);
      S.rise(code, 'real'); S.type(code.querySelector('.body'), S.at('real', 1, .1), 26);
      const t = P(S, R, C.emo('🛠️', 120), 360); S.pop(t, 'build');
      const lab2 = P(S, R, `<span class="chip c-green sm">BUILT IT ✓</span>`, 510); S.pop(lab2, S.at('build', 1, .3), { sfx: 'ding', v: .4 });
    },
    // 5 — round 4
    (S) => {
      S.head('ROUND 4', 'The *interview*');
      const v = S.vis(); const { L, R } = C.vs(S, v);
      const sc = P(S, L, C.emo('😰', 170), 140); S.pop(sc, 'భయం', { sfx: 'error', v: .3 }); S.shake(sc, S.at('భయం', 1, .4), 8);
      const ecg = S.add(L, `<svg class="abs" style="left:35px;top:400px" width="400" height="120"><path d="M0 60 L90 60 L110 20 L130 100 L150 10 L170 110 L190 60 L260 60 L280 25 L300 95 L320 60 L400 60" stroke="#FF6161" stroke-width="6" fill="none" stroke-linejoin="round"/></svg>`);
      S.draw(ecg.querySelector('path'), S.at('భయం', 1, .2), 1.2, 'none');
      const strong = P(S, R, C.emo('💪', 150), 120); S.pop(strong, 'Kiran');
      const ticks = [1, 2, 3].map((n, i) => P(S, R, `<span class="chip c-green sm">Mock #${n} ✓</span>`, 320 + i * 82));
      const tm = S.at('mock', 1, -.4);
      ticks.forEach((t, i) => S.pop(t, tm + i * .3, { sfx: 'pop2', v: .4 }));
    },
    // 6 — result
    (S) => {
      S.head('RESULT', '4 years *later*');
      const v = S.vis(); const { L, R } = C.vs(S, v);
      const q = P(S, L, C.emo('🔍', 150), 150); S.pop(q, 'Ravi');
      S.tl.to(q, { keyframes: { x: [0, -30, 30, -20, 0] }, duration: 2, ease: 'sine.inOut' }, S.at('వెతుకుతున్నాడు'));
      const ql = P(S, L, `<span class="chip c-red">Still searching…</span>`, 400); S.pop(ql, 'వెతుకుతున్నాడు', { sfx: false });
      const j = P(S, R, C.emo('💼', 150), 150); S.pop(j, 'first', { sfx: 'impact', v: .5 });
      const jl = P(S, R, `<span class="chip fill-green">FIRST JOB ✓</span>`, 400); S.pop(jl, 'join', { sfx: 'ding', v: .55 });
      S.burst(R, 235, 230, S.at('join'));
    },
    // 7 — truth: shortcut
    (S) => {
      S.head('THE TRUTH', 'Mentor = *shortcut*');
      const v = S.vis();
      const svg = S.add(v, `<svg class="abs" style="left:0;top:0" width="1080" height="760">
        <path class="long" d="M150 620 C 150 420, 420 640, 420 430 S 760 560, 640 330 S 300 300, 420 160 S 850 260, 900 120" stroke="#55555c" stroke-width="10" fill="none" stroke-dasharray="4 22" stroke-linecap="round"/>
        <path class="short" d="M150 620 L900 120" stroke="#FFD43B" stroke-width="12" fill="none" stroke-linecap="round"/></svg>`);
      const st = S.add(v, `<div class="abs" style="left:95px;top:600px">${C.emo('🧑‍🎓', 110)}</div>`);
      const go = S.add(v, `<div class="abs" style="left:850px;top:30px">${C.emo('🏁', 110)}</div>`);
      S.pop(st, .3); S.pop(go, .5);
      const ml = S.add(v, `<div class="abs" style="left:110px;top:150px">${C.chip('mistakes ✗', 'grey')}</div>`);
      S.fade(svg.querySelector('.long'), 'mistakes', { d: .6 }); S.pop(ml, 'mistakes', { sfx: 'pop2' });
      gsap.set(svg.querySelector('.long'), { opacity: 0 });
      const magic = S.add(v, `<div class="abs" style="left:640px;top:600px">${C.chip('not magic ✨', 'purple')}</div>`);
      S.pop(magic, 'magic');
      S.draw(svg.querySelector('.short'), S.at('save', 1, -.2), .8, 'power3.inOut'); S.sfx('whoosh', S.at('save', 1, -.2), .5);
      const yrs = S.add(v, `<div class="abs" style="left:430px;top:330px;transform:rotate(-33deg)">${C.chip('saves years ⏱', 'yellow', 'fill-yellow')}</div>`);
      S.pop(yrs, S.at('shortcut', 1, 0), { sfx: 'ding', v: .45 });
    },
    // 8 — CTA
    (S) => {
      S.head('YOUR TURN', '*Ravi* or _Kiran?_');
      C.endCard(S, '💬', 'Comment below 👇', { askAt: 'Comment' });
    },
  ],
};
