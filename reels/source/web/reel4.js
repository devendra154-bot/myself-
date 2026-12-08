// REEL 4 — One student question, answered by a mentor
window.REEL = {
  glow: 'rgba(61,220,132,.07)',
  scenes: [
    // 0 — the question (DM)
    (S) => {
      S.head('STUDENT QUESTION', 'Sai · *ECE* 2nd year');
      const v = S.vis();
      const ph = S.add(v, `<div class="card abs" style="left:110px;top:0;width:860px;height:620px;border-radius:40px;overflow:hidden">
        <div class="row" style="justify-content:flex-start;gap:20px;padding:26px 30px;border-bottom:2px solid #2b2b31">
          <div style="width:76px;height:76px;border-radius:50%;background:linear-gradient(135deg,#5AA9FF,#B98CFF);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:38px">S</div>
          <div><div style="font-size:36px;font-weight:700">Sai</div><div class="gry" style="font-size:24px">ECE · 2nd year</div></div>
          <div style="margin-left:auto">${C.chip('DM', 'grey', 'sm')}</div></div></div>`);
      S.rise(ph, .25, { sfx: 'swipe' });
      const typing = S.add(ph, `<div class="abs" style="left:30px;top:170px"><div class="bubble them" style="padding:22px 30px"><span>●</span> <span>●</span> <span>●</span></div></div>`);
      const tq = S.at('భాయ్');
      S.fade(typing, S.at('Sai'), { d: .2 });
      S.tl.to(typing.querySelectorAll('span'), { opacity: .25, duration: .2, stagger: .1, yoyo: true, repeat: 5 }, S.at('Sai', 1, .2));
      const q = S.add(ph, `<div class="abs" style="left:30px;top:170px;right:60px"><div class="bubble them" style="font-size:44px">Bhai, nenu ECE. Naku <span class="yel">software job</span> vasthunda? 😟</div></div>`);
      S.tl.set(typing, { autoAlpha: 0 }, tq);
      S.fade(q, tq, { d: .15 }); S.sfx('pop', tq, .6);
      S.type(q.firstChild, tq, 20);
      const seen = S.add(ph, `<div class="abs gry" style="left:34px;top:420px;font-size:24px">Seen ✓✓</div>`);
      S.fade(seen, S.at('వస్తుందా'));
      const qq = S.add(v, `<div class="abs" style="left:880px;top:-40px">${C.emo('❓', 120)}</div>`);
      S.pop(qq, 'వస్తుందా', { rot: 30 }); S.float(qq.firstChild, S.at('వస్తుందా', 1, .5), 10);
    },
    // 1 — short answer
    (S) => {
      S.head('SHORT ANSWER', '*YES.* 100%.');
      const v = S.vis();
      const ring = S.add(v, `<div class="abs" style="left:390px;top:40px;width:300px;height:300px;border-radius:50%;border:8px solid #3DDC84"></div>`);
      const ok = S.add(v, `<div class="abs" style="left:0;right:0;top:85px;text-align:center">${C.emo('✅', 200)}</div>`);
      const tv = S.at('వస్తుంది');
      S.pop(ok, tv, { sfx: 'impact', v: .55, from: .2 });
      S.tl.fromTo(ring, { scale: .5, autoAlpha: 1 }, { scale: 1.8, autoAlpha: 0, duration: .9, ease: 'power2.out' }, tv);
      const pc = S.add(v, `<div class="abs" style="left:0;right:0;top:400px;text-align:center"><span class="mono grn" style="font-size:150px;font-weight:700"><b id="p">0</b>%</span></div>`);
      S.rise(pc, 'Hundred'); S.count(pc.querySelector('#p'), 0, 100, S.at('Hundred'), .9);
      S.sfx('ding', S.at('percent'), .5); S.burst(v, 540, 480, S.at('percent'));
    },
    // 2 — fact: skills > branch
    (S) => {
      S.head('FACT', '*Skills* > Branch');
      const v = S.vis();
      const jp = S.add(v, `<div class="card abs" style="left:100px;top:10px;width:880px;padding:36px 40px">
        <div class="row" style="justify-content:flex-start;gap:20px">${C.emo('🏢', 70)}<div><div style="font-size:42px;font-weight:700">Software Engineer</div><div class="gry" style="font-size:26px">Hiring · Freshers</div></div></div>
        <div class="lbl" style="margin-top:30px">ELIGIBILITY</div>
        <div style="font-size:44px;font-weight:700;margin-top:8px"><span class="hl">Any engineering branch</span> ✓</div>
        <div class="lbl" style="margin-top:30px">MUST HAVE</div>
        <div class="row sk" style="justify-content:flex-start;gap:12px;margin-top:12px">${C.chip('Coding', 'blue', 'sm')}${C.chip('DSA', 'purple', 'sm')}${C.chip('Projects', 'green', 'sm')}</div></div>`);
      S.rise(jp, 'companies', { sfx: 'swipe' });
      S.rise(jp.querySelectorAll('.sk .chip'), 'skills', { stagger: .12, y: 20, sfx: 'pop2' });
      S.sweep(jp.querySelector('.hl'), 'any');
      const br = S.add(v, `<div class="abs" style="left:150px;top:560px">${C.chip('Branch ✗ filter', 'grey')}</div>`);
      const sk = S.add(v, `<div class="abs" style="left:590px;top:560px">${C.chip('Skills ✓ filter', 'green', 'fill-green')}</div>`);
      S.pop(br, 'branch'); S.strike(br.firstChild, S.at('కాదు'));
      S.pop(sk, S.at('skills', 1, .2), { sfx: 'ding', v: .4 });
    },
    // 3 — step 1: language
    (S) => {
      S.head('MENTOR PLAN · 1', 'Master *1 language*');
      const v = S.vis();
      const py = S.add(v, `<div class="card abs col" style="left:110px;top:0;width:360px;height:280px;justify-content:center">${C.emo('🐍', 100)}<div class="big" style="font-size:50px">Python</div></div>`);
      const or = S.add(v, `<div class="vsb abs" style="left:492px;top:92px;font-size:34px">OR</div>`);
      const jv = S.add(v, `<div class="card abs col" style="left:610px;top:0;width:360px;height:280px;justify-content:center">${C.emo('☕', 100)}<div class="big" style="font-size:50px">Java</div></div>`);
      S.pop(py, 'Python'); S.pop(or, S.at('లేదా'), { sfx: 'pop2' }); S.pop(jv, 'Java');
      const w = S.add(v, `<div class="abs" style="left:110px;top:340px">${C.win('first.py', `<span class="pur">print</span>(<span class="grn">"Hello, job!"</span>)`, 860)}</div>`);
      S.rise(w, 'బాగా'); S.type(w.querySelector('.body'), S.at('బాగా', 1, .2), 30);
    },
    // 4 — step 2: DSA daily
    (S) => {
      S.head('MENTOR PLAN · 2', '*2* DSA problems / day');
      const v = S.vis();
      const cal = S.add(v, `<div class="abs" style="left:120px;top:0;width:840px;display:grid;grid-template-columns:repeat(15,48px);gap:8px"></div>`);
      const cells = []; for (let i = 0; i < 90; i++) cells.push(S.add(cal, `<div style="width:48px;height:48px;border-radius:9px;background:#202024"></div>`));
      S.tl.fromTo(cal, { autoAlpha: 0 }, { autoAlpha: 1, duration: .3 }, .3);
      const td = S.at('రెండు');
      S.tl.to(cells, { background: (i) => ['#1f6f43', '#2ea25f', '#3DDC84'][i % 3], duration: .08, stagger: .025 }, td);
      S.sfx('tick', td, .35); S.sfx('tick', td + .5, .35); S.sfx('tick', td + 1, .35); S.sfx('tick', td + 1.5, .35);
      const n = S.add(v, `<div class="abs" style="left:0;right:0;top:420px;text-align:center"><span class="mono yel" style="font-size:140px;font-weight:700" id="n">0</span><span class="big yel">+</span><div class="lbl" style="margin-top:6px">PROBLEMS IN 6 MONTHS</div></div>`);
      S.rise(n, 'ఆరు'); S.count(n.querySelector('#n'), 0, 360, S.at('ఆరు', 1, .2), 1.8);
      S.sfx('ding', S.at('పైగా'), .45);
    },
    // 5 — step 3: ECE advantage
    (S) => {
      S.head('MENTOR PLAN · 3', 'ECE = your *superpower*');
      const v = S.vis();
      const eq = S.add(v, `<div class="abs row" style="left:0;right:0;top:20px;gap:30px">${C.emo('📡', 130)}<span class="big gry">+</span>${C.emo('💻', 130)}<span class="big gry">=</span>${C.emo('🤖', 150)}</div>`);
      const it = eq.children;
      S.pop(it[0], 'ECE'); S.pop(it[1], S.at('ECE', 1, .25), { sfx: false }); S.pop(it[2], 'advantage');
      S.pop(it[3], 'IoT', { sfx: false }); S.pop(it[4], 'IoT', { sfx: 'ding', v: .4 });
      const ch = S.add(v, `<div class="abs row" style="left:0;right:0;top:250px">${C.chip('IoT', 'blue')}${C.chip('Embedded', 'purple')}${C.chip('Software', 'green')}</div>`);
      S.rise(ch.children, 'embedded', { stagger: .15, sfx: 'pop2' });
      const rare = S.add(v, `<div class="abs" style="left:0;right:0;top:420px;text-align:center"><div class="card" style="display:inline-flex;align-items:center;gap:18px;padding:22px 40px;border-color:#FFD43B">${C.emo('⭐', 70)}<span class="big yel" style="font-size:54px">Rare combo</span></div></div>`);
      S.pop(rare, 'చాలా', { sfx: 'impact', v: .4 });
    },
    // 6 — step 4: GitHub proof
    (S) => {
      S.head('MENTOR PLAN · 4', 'Push it to *GitHub*');
      const v = S.vis();
      const card = S.add(v, `<div class="card abs" style="left:90px;top:0;width:900px;padding:30px 36px">
        <div class="row" style="justify-content:flex-start;gap:16px">${C.emo('🐙', 56)}<span class="mono" style="font-size:32px;font-weight:700">github.com/sai-ece</span></div>
        <div class="gr" style="margin-top:26px;display:grid;grid-template-columns:repeat(20,34px);gap:7px"></div>
        <div class="row" style="justify-content:flex-start;gap:12px;margin-top:24px">${C.chip('📌 iot-weather', 'white', 'sm')}${C.chip('📌 dsa-300', 'white', 'sm')}</div></div>`);
      S.rise(card, 'GitHub', { sfx: 'swipe' });
      const gr = card.querySelector('.gr'); const cells = [];
      for (let i = 0; i < 140; i++) cells.push(S.add(gr, `<div style="width:34px;height:34px;border-radius:7px;background:#202024"></div>`));
      const shades = ['#0e4429', '#006d32', '#26a641', '#39d353'];
      S.tl.to(cells, { background: (i) => (i * 7919) % 5 === 0 ? '#202024' : shades[(i * 31) % 4], duration: .05, stagger: { each: .012, from: 'start' } }, S.at('GitHub', 1, .3));
      const pr = S.add(v, `<div class="abs" style="left:0;right:0;top:520px;text-align:center">${C.chip('= Your PROOF ✓', 'green', 'fill-green')}</div>`);
      S.pop(pr, 'proof', { sfx: 'ding', v: .45 });
    },
    // 7 — mentor tip quote
    (S) => {
      S.head('MENTOR TIP', 'Remember this 👇');
      const v = S.vis();
      const q = S.add(v, `<div class="card abs" style="left:90px;top:20px;width:900px;padding:56px 56px 50px;border-color:#FFD43B">
        <div class="yel" style="font-size:150px;line-height:.6;font-weight:700">“</div>
        <div style="font-size:66px;font-weight:700;line-height:1.15;margin-top:10px">Branch is your <span class="hl1 grn">start</span>,<br>not your <span class="hl2 red">limit.</span></div>
        <div class="row gry" style="justify-content:flex-start;gap:14px;margin-top:30px;font-size:28px">${C.emo('🧑‍🏫', 44)} — your mentor</div></div>`);
      S.rise(q, .3, { sfx: 'swipe' });
      S.sweep(q.querySelector('.hl1'), 'starting', 'rgba(61,220,132,.22)');
      S.sweep(q.querySelector('.hl2'), 'limit', 'rgba(255,97,97,.22)'); S.sfx('pop2', 'limit', .4);
    },
    // 8 — CTA
    (S) => {
      S.head('YOUR QUESTION?', 'Your doubt *next* 👇');
      C.endCard(S, '💬', 'Comment your doubt — mentor answers!', { askAt: 'Comment' });
    },
  ],
};
