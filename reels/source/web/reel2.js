// REEL 2 — 3 mistakes first-year students make
window.REEL = {
  glow: 'rgba(255,97,97,.07)',
  scenes: [
    // 0 — hook
    (S) => {
      S.head('1ST YEAR', '3 *first-year* mistakes');
      const v = S.vis();
      const cards = [1, 2, 3].map((n, i) => S.add(v, `<div class="card abs" style="left:${70 + i * 325}px;top:60px;width:290px;height:360px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px">
        ${C.emo('⚠️', 110)}<div class="mono" style="font-size:64px;font-weight:700;color:#FFD43B">0${n}</div></div>`));
      const tm = S.at('మూడు');
      cards.forEach((c, i) => S.pop(c, tm + i * .22, { sfx: 'pop2' }));
      const t3 = S.at('మూడో');
      S.tl.to(cards[2], { borderColor: '#FF6161', boxShadow: '0 0 60px rgba(255,97,97,.45)', scale: 1.08, duration: .4 }, t3);
      S.tl.to(cards.slice(0, 2), { opacity: .45, duration: .4 }, t3);
      S.sfx('riser', t3 - .3, .35);
      const ev = S.add(v, `<div class="abs" style="left:0;right:0;top:470px;text-align:center">${C.chip('😬 almost EVERYONE does #3', 'red')}</div>`);
      S.pop(ev, 'అందరూ', { sfx: 'error', v: .3 }); S.shake(cards[2], S.at('అందరూ', 1, .2), 10);
    },
    // 1 — mistake 1: chill year
    (S) => {
      S.head('MISTAKE 1', '"Chill year" *mindset*');
      const v = S.vis();
      const b = S.add(v, `<div class="abs" style="left:0;right:0;top:0;text-align:center">${C.emo('🏖️', 190)}</div>`);
      S.pop(b, 'chill'); S.float(b.firstChild, S.at('chill', 1, .5), 10);
      const yr = S.add(v, `<div class="abs" style="left:0;right:0;top:240px;text-align:center"><span class="chip c-yellow">YEAR 1 = HOLIDAY?</span></div>`);
      S.pop(yr, S.at('chill', 1, .3), { sfx: 'pop2' });
      const sen = S.add(v, `<div class="abs row" style="left:80px;top:400px;justify-content:flex-start;gap:20px;align-items:flex-end">${C.emo('😎', 110)}<div class="bubble them" style="font-size:36px">Ippudu enjoy chey,<br>tarvata chuddam!</div></div>`);
      S.rise(sen, 'Seniors', { sfx: 'pop' });
      S.type(sen.querySelector('.bubble'), S.at('Seniors', 1, .3), 22, false);
      const nope = S.add(v, `<div class="abs" style="left:0;right:0;top:630px;text-align:center">${C.chip('🚩 TRAP', 'red')}</div>`);
      S.pop(nope, 'చూద్దాం', { sfx: 'error', v: .3 });
    },
    // 2 — reality: 48 months
    (S) => {
      S.head('REALITY CHECK', 'Only *48* months');
      const v = S.vis();
      const grid = S.add(v, `<div class="abs" style="left:96px;top:20px;width:888px;display:grid;grid-template-columns:repeat(12,62px);gap:12px"></div>`);
      const sq = [];
      for (let i = 0; i < 48; i++) sq.push(S.add(grid, `<div style="width:62px;height:62px;border-radius:12px;background:#26262b;border:2px solid #34343a"></div>`));
      const lbls = [1, 2, 3, 4].map(i => S.add(v, `<div class="abs mono gry" style="left:10px;top:${32 + (i - 1) * 74}px;font-size:24px;font-weight:700">Y${i}</div>`));
      const t48 = S.at('నలభై');
      S.tl.fromTo(sq, { scale: 0 }, { scale: 1, duration: .25, ease: 'back.out(3)', stagger: .025 }, .3);
      S.tl.fromTo(lbls, { autoAlpha: 0 }, { autoAlpha: 1, duration: .3, stagger: .1 }, .5);
      S.tl.to(sq, { background: '#FFD43B', borderColor: '#FFD43B', duration: .2, stagger: .02 }, t48);
      S.sfx('tick', t48, .4); S.sfx('tick', t48 + .4, .4); S.sfx('tick', t48 + .8, .4);
      const big = S.add(v, `<div class="abs mono yel" style="left:0;right:0;top:330px;text-align:center;font-size:120px;font-weight:700">48</div>`);
      S.count(big, 0, 48, t48, 1.0); S.fade(big, t48, { d: .2 });
      const t12 = S.at('పన్నెండు');
      S.tl.to(sq.slice(0, 12), { background: '#FF6161', borderColor: '#FF6161', opacity: .55, duration: .2, stagger: .03 }, t12);
      S.tl.to(big, { color: '#FF6161', duration: .3 }, t12); S.count(big, 48, 36, t12, .8);
      S.sfx('error', t12, .35);
      const gone = S.add(v, `<div class="abs" style="left:0;right:0;top:500px;text-align:center">${C.chip('12 months GONE 💸', 'red')}</div>`);
      S.pop(gone, 'పోయాయి', { sfx: false });
    },
    // 3 — fix: 1 hour a day
    (S) => {
      S.head('FIX', '*1 hour* a day');
      const v = S.vis();
      const c = S.add(v, `<div class="abs" style="left:0;right:0;top:0;text-align:center">${C.emo('⏰', 170)}</div>`);
      S.pop(c, 'గంట', { rot: -30 }); S.tl.to(c.firstChild, { rotation: 8, duration: .1, yoyo: true, repeat: 7 }, S.at('గంట', 1, .4));
      const f = S.add(v, `<div class="abs row" style="left:0;right:0;top:240px">${C.chip('1 hr', 'blue')}<span class="big gry">×</span>${C.chip('1 skill', 'purple')}<span class="big gry">×</span>${C.chip('365 days', 'green')}</div>`);
      S.rise(f.children, 'skill', { stagger: .12, sfx: 'pop2' });
      const n = S.add(v, `<div class="abs" style="left:0;right:0;top:390px;text-align:center"><span class="mono yel" style="font-size:150px;font-weight:700" id="n">0</span><span class="big" style="margin-left:14px">hrs</span></div>`);
      S.rise(n, 'Year'); S.count(n.querySelector('#n'), 0, 365, S.at('మూడు'), 1.6);
      S.sfx('riser', S.at('మూడు', 1, -.2), .3); S.sfx('ding', S.at('మూడు', 1, 1.5), .5);
      S.burst(v, 540, 480, S.at('మూడు', 1, 1.5));
    },
    // 4 — mistake 2: only marks
    (S) => {
      S.head('MISTAKE 2', 'Only chasing *marks*');
      const v = S.vis();
      const rc = S.add(v, `<div class="card abs" style="left:90px;top:20px;width:430px;height:400px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
         ${C.emo('📄', 110)}<div class="lbl">CGPA</div><div class="mono grn" style="font-size:96px;font-weight:700">9.2</div></div>`);
      S.rise(rc, 'Marks', { sfx: 'pop' }); S.count(rc.querySelector('.grn'), 0, 9.2, S.at('CGPA'), .8, v => v.toFixed(1));
      const ok = S.add(rc, `<div class="abs" style="right:-20px;top:-26px">${C.chip('✓ good', 'green', 'fill-green sm')}</div>`);
      S.pop(ok, 'మంచిదే', { sfx: 'ding', v: .35 });
      const co = S.add(v, `<div class="abs col" style="left:600px;top:40px">${C.emo('🏢', 130)}<span class="lbl">COMPANY</span></div>`);
      S.pop(co, 'company');
      const bub = S.add(v, `<div class="abs" style="left:200px;top:480px"><div class="bubble them" style="font-size:44px">"What did you <span class="yel">build?</span>" 🤨</div></div>`);
      S.rise(bub, 'అడిగేది', { sfx: 'pop' });
      const sk = S.add(v, `<div class="abs" style="left:610px;top:290px">${C.chip('Projects: 0', 'red')}</div>`);
      S.pop(sk, 'build', { sfx: 'error', v: .35 }); S.shake(sk, S.at('build', 1, .3));
    },
    // 5 — fix: project per semester
    (S) => {
      S.head('FIX', 'Marks + *1 project* / sem');
      const v = S.vis();
      const sems = [];
      for (let i = 0; i < 8; i++) sems.push(S.add(v, `<div class="card abs" style="left:${78 + (i % 4) * 236}px;top:${30 + Math.floor(i / 4) * 230}px;width:212px;height:200px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;border-radius:22px">
        <div class="lbl">SEM ${i + 1}</div><div class="emo" style="font-size:80px;opacity:.15">🛠️</div></div>`));
      S.tl.fromTo(sems, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .35, stagger: .05, ease: 'power3.out' }, .3);
      const tp = S.at('semester');
      sems.forEach((s, i) => { S.tl.to(s.querySelector('.emo'), { opacity: 1, scale: 1.1, duration: .2 }, tp + i * .16); S.tl.to(s, { borderColor: '#3DDC84', duration: .2 }, tp + i * .16); });
      S.sfx('pop2', tp, .4); S.sfx('pop2', tp + .5, .4); S.sfx('pop2', tp + 1, .4);
      const eq = S.add(v, `<div class="abs row" style="left:0;right:0;top:520px">${C.chip('CGPA ✓', 'green')}<span class="big">+</span>${C.chip('8 projects ✓', 'green')}<span class="big">=</span>${C.emo('🔥', 80)}</div>`);
      S.rise(eq.children, 'project', { stagger: .1, sfx: 'ding', v: .4 });
    },
    // 6 — mistake 3: following the crowd
    (S) => {
      S.head('MISTAKE 3', 'Following the *crowd*');
      const v = S.vis();
      const row = S.add(v, `<div class="abs" style="left:0;top:120px;width:1080px;height:200px"></div>`);
      const sheep = [0, 1, 2, 3, 4].map(i => S.add(row, `<div class="abs" style="left:${40 + i * 170}px;top:20px">${C.emo('🐑', 130)}</div>`));
      const me = S.add(row, `<div class="abs" style="left:${40 + 5 * 170}px;top:0px">${C.emo('🧑‍🎓', 150)}</div>`);
      S.tl.fromTo([...sheep, me], { autoAlpha: 0, x: 200 }, { autoAlpha: 1, x: 0, duration: .5, stagger: .07, ease: 'power3.out' }, .3);
      const tf = S.at('Friends');
      S.tl.to([...sheep, me], { x: -120, duration: 2.4, ease: 'none' }, tf);
      sheep.forEach((sh, i) => S.tl.to(sh, { y: -14, duration: .2, yoyo: true, repeat: 5, ease: 'sine.inOut' }, tf + i * .05));
      S.sfx('pop2', tf, .3);
      const c = S.add(v, `<div class="abs" style="left:0;right:0;top:390px;text-align:center"><span class="chip c-grey">Same course as friends 🙄</span></div>`);
      S.pop(c, 'course', { sfx: 'pop' });
      const q = S.add(v, `<div class="abs" style="left:0;right:0;top:500px;text-align:center"><span class="chip c-yellow" style="font-size:40px">But YOUR interest? 🤔</span></div>`);
      S.pop(q, 'interest', { sfx: 'pop2' });
      S.tl.to(me, { y: -40, duration: .3, ease: 'back.out(3)' }, S.at('interest'));
    },
    // 7 — fix: ask a mentor
    (S) => {
      S.head('FIX', 'Ask a *mentor*');
      const v = S.vis();
      const b1 = S.add(v, `<div class="abs row" style="right:60px;top:20px;justify-content:flex-end;gap:16px;align-items:flex-end"><div class="bubble me">Which path fits<br>MY goal? 🎯</div>${C.emo('🧑‍🎓', 90)}</div>`);
      S.rise(b1, 'goal', { sfx: 'pop' });
      const typing = S.add(v, `<div class="abs row" style="left:60px;top:250px;justify-content:flex-start;gap:16px;align-items:flex-end">${C.emo('🧑‍🏫', 90)}<div class="bubble them" style="padding:26px 30px"><span class="d1">●</span> <span class="d2">●</span> <span class="d3">●</span></div></div>`);
      S.rise(typing, S.at('goal', 1, .7));
      S.tl.to(typing.querySelectorAll('span'), { opacity: .25, duration: .25, stagger: .12, yoyo: true, repeat: 5 }, S.at('goal', 1, .8));
      const b2 = S.add(v, `<div class="abs row" style="left:60px;top:250px;justify-content:flex-start;gap:16px;align-items:flex-end">${C.emo('🧑‍🏫', 90)}<div class="bubble them">I walked this path.<br>Let's map <span class="yel">YOURS</span> 🗺️</div></div>`);
      const tm = S.at('mentor');
      S.tl.set(typing, { autoAlpha: 0 }, tm); S.fade(b2, tm, { d: .2 }); S.sfx('pop', tm, .5);
      const ch = S.add(v, `<div class="abs" style="left:0;right:0;top:520px;text-align:center">${C.chip('🧭 Experience > guesswork', 'green')}</div>`);
      S.pop(ch, 'అడుగు', { sfx: 'ding', v: .4 });
    },
    // 8 — recap + CTA
    (S) => {
      S.head('RECAP', 'Save this ✅');
      const v = S.vis();
      const items = ['Chill year', 'Only marks', 'Follow the crowd'].map((t, i) => S.add(v, `<div class="card abs row" style="left:170px;width:740px;top:${i * 120}px;height:96px;justify-content:flex-start;padding-left:30px;gap:20px;border-radius:20px">
        ${C.emo('❌', 50)}<span style="font-size:44px;font-weight:700" class="t">${t}</span></div>`));
      const kws = ['Chill', 'marks', 'crowd'];
      items.forEach((it, i) => { S.rise(it, kws[i], { x: -40, y: 0, sfx: 'pop2' }); S.strike(it.querySelector('.t'), S.at(kws[i], 1, .5)); });
      const f = S.add(v, `<div class="abs" style="left:0;right:0;top:420px;text-align:center"><div style="font-size:50px;font-weight:700">Follow <span class="yel">@mentiby.official</span></div></div>`);
      const tf = S.at('follow', 2, -.2);
      S.rise(f, tf, { sfx: 'whoosh', v: .4 });
      const b = S.add(v, `<div class="abs" style="left:0;right:0;top:560px;text-align:center"><span class="cta-btn">＋ Follow mentiby</span></div>`);
      S.pop(b, tf + .35, { sfx: 'ding', v: .5 }); S.pulse(b.firstChild, tf + 1.2, 1.08);
      const sv = S.add(v, `<div class="abs" style="left:150px;top:555px">${C.emo('🔖', 80)}</div>`);
      S.pop(sv, 'Save', { rot: -20 });
    },
  ],
};
