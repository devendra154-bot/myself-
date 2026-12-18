{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- references ---------- */
const REFS = [
  {n:1, kind:'reel', file:'ref01', tpl:'glass', title:'7 Claude video hacks', style:'Orange glass widgets',
   pal:['#08060a','#ff8a1f','#9b5cff','#ffffff'], copy:['Dark background, orange glow, glass cards with a thin glowing border','Small "HACK 01 / 07" label above a 2-line headline, second line orange','Tenglish caption at the bottom, keyword in orange','Ends on an MCQ card: "Ask me MCQs"']},
  {n:2, kind:'reel', file:'ref02', tpl:'navy', title:'OpenAI Skydive on Mac', style:'Navy & gold editorial',
   pal:['#0a1230','#e8c27a','#f5d76e','#ffffff'], copy:['Navy to warm-bottom gradient, tiny caps label above the title','Serif headline with one italic gold word ("Meet *Skydive*")','One emoji or small UI card in the middle, chips under it','Bold white captions, key word yellow. Ends with gold "Follow devinventor" pill']},
  {n:3, kind:'reel', file:'ref03', tpl:'navy', title:'ESP32-S31 explained', style:'Navy & gold editorial',
   pal:['#0a1230','#e8c27a','#f5d76e','#ffffff'], copy:['Same look as Skydive, used for hardware','Big gold number ("320") for one fact per beat','Rows of glass pills for specs, terminal card for "how to start"','"Save for your *project*" + follow card at the end']},
  {n:4, kind:'reel', file:'ref04', tpl:'lime', title:'AI calling agent demo', style:'Real screen + green UI',
   pal:['#0b0f0e','#2ee6a6','#ff4d4d','#ffffff'], copy:['Real screen recording of the product working','Green "LIVE AI CALL" / "CALL DASHBOARD" tag top left','Pop-up "Lead captured" card over the footage','Word-by-word captions, keyword green; ends on you at the desk + "DM me"']},
  {n:5, kind:'reel', file:'ref05', tpl:'ai101', title:'Mentiby: how Maps shows traffic', style:'Tech breakdown (other creator)',
   pal:['#0d1424','#f5c84b','#ff6b6b','#7fd3ff'], copy:['Reference from @mentiby.official, not ours','"TECH BREAKDOWN" label + small yellow topic tag','One emoji per beat with a coloured line of text','Calm navy centre glow, almost no motion']},
  {n:6, kind:'reel', file:'ref06', tpl:'lavender', title:'ATS-friendly resume in 2 min', style:'Lavender clay + character',
   pal:['#ece8ff','#6c4cf5','#9be7c4','#ffb38a'], copy:['Light lavender with soft 3D bubbles','Cartoon character on the side (friend #1 for 2-friend videos)','Chunky purple 3D headings, pastel cards for each step','White caption card at the bottom, highlighted words']},
  {n:7, kind:'reel', file:'ref07', tpl:'lavender', title:'Voice clear ga raavaali', style:'Light glass',
   pal:['#f3f1ff','#5b5bf7','#ff7a7a','#111111'], copy:['Frosted white cards on a light background','One trick per screen: "Silent room", "Pause 0.5s"','Illustrations as simple flat UI (fan, AC toggles, waveform)','Big "FOLLOW" + DI card + purple button at the end']},
  {n:8, kind:'explainer', file:'ref08', tpl:'navy', title:'Relay: how it works (Telugu)', style:'16:9 visual learning diagram',
   pal:['#0a1a1f','#f2c14e','#3ad1c4','#ffffff'], copy:['Landscape lesson for YouTube, Telugu title','Animated circuit diagram that changes state (coil on/off)','Subtitle bar at the bottom, key words yellow','Chapter tag top right: 01 intro, 02 parts…']},
  {n:9, kind:'reel', file:'ref09', tpl:'dayred', title:'Day 15: how I edit with Claude', style:'Day-N series, black & red',
   pal:['#0c0c0d','#ff2d3d','#ffffff','#7a7a7a'], copy:['"DEV INVENTOR • CLAUDE" top left, red "DAY 15" pill top right','Numbered step cards 01, 02, 03 with phone mock-ups','Caption card: keyword in a red box','Ends with "Follow for Day 16" card and a teaser']},
  {n:10, kind:'reel', file:'ref10', tpl:'lime', title:'Claude got him hired', style:'Lime stats + character',
   pal:['#1b1c1c','#d4ff3a','#ffffff','#8a8a8a'], copy:['Charcoal with neon-lime chips for stats (740 · 68 · 12 · 1)','Big numbers count up, falling-paper / pixel effects','Cartoon presenter at the bottom pointing up (friend #2)','CTA: "APPLY ani comment cheyandi"']},
  {n:11, kind:'reel', file:'ref11', tpl:'glass', title:'3D room story', style:'3D cozy room + floating UI',
   pal:['#c98d5a','#2b2622','#ffffff','#e8483c'], copy:['Warm 3D desk scene, camera moves through the room','Floating app cards (PhotoCraft, Claude, usage meter)','Phone comments screen as the payoff','Story first, tool second']},
  {n:12, kind:'cover', img:'thumb-ai101.jpg', tpl:'ai101', title:'AI 101: What is an LLM?', style:'AI 101 grid',
   pal:['#0b0b0c','#ffc531','#ffffff','#f28b8b'], copy:['Dark grid background, soft warm glow in the middle','Yellow "AI 101" tag above a white question, keyword yellow','One big emoji in the centre','Word-by-word caption, small devinventor mark']},
  {n:13, kind:'cover', img:'thumb-skydive.jpg', tpl:'cinematic', title:'Skydive cover', style:'Cinematic movie poster',
   pal:['#0d0707','#f2513a','#ffc79a','#ff6a2b'], copy:['Fiery movie-poster light, people in the middle','Red "NEW AI TOOL" pill at the top','Headline with one italic serif word, giant gradient serif title','Small proof card showing the tool working']}
];
const KINDS = [['all','All 13'],['reel','Reels'],['explainer','Explainers'],['cover','Covers']];
let kind = 'all';
function renderRefs(){
  $('filters').innerHTML = KINDS.map(([k,l]) => `<button type="button" data-k="${k}" class="${k===kind?'on':''}">${l}</button>`).join('');
  $('refgrid').innerHTML = REFS.filter(r => kind==='all' || r.kind===kind).map(r => `
    <article class="tile">
      <button class="pv" type="button" data-play="${r.n}" aria-label="Open ${esc(r.title)}">
        <img src="refs/${r.file ? r.file+'.jpg' : r.img}" alt="" loading="lazy">
        <span>${r.n}</span><b>${r.file ? '▶ Play' : 'View'}</b>
      </button>
      <div class="tx">
        <h3>${esc(r.title)}</h3>
        <div class="chips"><span class="chip">${esc(r.style)}</span></div>
        <div class="sw">${r.pal.map(c => `<i style="background:${c}" title="${c}"></i>`).join('')}</div>
        <ul>${r.copy.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
        <button type="button" data-use="${r.tpl}">Use this look</button>
      </div>
    </article>`).join('');
}
$('filters').addEventListener('click', e => { const k = e.target.dataset.k; if(k){ kind = k; renderRefs(); } });
$('refgrid').addEventListener('click', e => {
  const p = e.target.closest('[data-play]'), u = e.target.closest('[data-use]');
  if(u){ setTpl(u.dataset.use); location.hash = 'maker'; return; }
  if(!p) return;
  const r = REFS.find(x => x.n == p.dataset.play);
  if(r.file){ $('vid').hidden = false; $('vid').src = 'refs/'+r.file+'.mp4'; $('vid').poster = 'refs/'+r.file+'.jpg'; }
  else { $('vid').removeAttribute('src'); $('vid').poster = 'refs/'+r.img; }
  $('dlg').showModal();
  if(r.file) $('vid').play().catch(()=>{});
});
const closeDlg = () => { $('vid').pause(); $('dlg').close(); };
$('dlgX').addEventListener('click', closeDlg);
$('dlg').addEventListener('click', e => { if(e.target === $('dlg')) closeDlg(); });
$('dlg').addEventListener('close', () => $('vid').pause());

/* ---------- views ---------- */
const VIEWS = ['refs','maker','recipe','samples'];
function show(){
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'refs';
  VIEWS.forEach(x => $('v-'+x).classList.toggle('on', x===v));
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('on', a.dataset.v===v));
  if(v==='maker') draw();
}
addEventListener('hashchange', show);

/* ---------- thumbnail maker ---------- */
const cv = $('cv'), ctx = cv.getContext('2d'), W = 1080, H = 1920;
const TPLS = {
  cinematic:{name:'Cinematic poster', acc:'#ff7a2f', light:false, pos:{arrow:{hx:620,hy:760,tx:850,ty:520},wid:{x:520,y:940}}},
  ai101:{name:'AI 101 grid', acc:'#ffc531', light:false, pos:{arrow:{hx:600,hy:900,tx:860,ty:720},wid:{x:500,y:1120}}},
  glass:{name:'Orange glass', acc:'#ff8a1f', light:false, pos:{arrow:{hx:620,hy:930,tx:860,ty:770},wid:{x:470,y:1120}}},
  navy:{name:'Navy & gold', acc:'#e8c27a', light:false, pos:{arrow:{hx:620,hy:840,tx:860,ty:700},wid:{x:500,y:1000}}},
  dayred:{name:'Day-N red', acc:'#ff2d3d', light:false, pos:{arrow:{hx:640,hy:1000,tx:860,ty:770},wid:{x:420,y:1250}}},
  lime:{name:'Lime stats', acc:'#d4ff3a', light:false, pos:{arrow:{hx:640,hy:960,tx:870,ty:800},wid:{x:440,y:1120}}},
  lavender:{name:'Lavender clay', acc:'#6c4cf5', light:true, pos:{arrow:{hx:640,hy:940,tx:860,ty:770},wid:{x:440,y:1150}}},
  endcard:{name:'Follow end card', acc:'#e8c27a', light:false, pos:{arrow:{hx:620,hy:900,tx:850,ty:700},wid:{x:500,y:1000}}}
};
let tpl = 'cinematic', photo = null;
const POS0 = () => JSON.parse(JSON.stringify(TPLS[tpl].pos));
let pos = POS0();

function setTpl(t){
  tpl = t; pos = POS0(); $('acc').value = TPLS[t].acc;
  $('tpls').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.t===t));
  draw();
}
$('tpls').innerHTML = Object.entries(TPLS).map(([k,v]) => `<button type="button" data-t="${k}">${v.name}</button>`).join('');
$('tpls').addEventListener('click', e => { const t = e.target.dataset.t; if(t) setTpl(t); });

const val = id => $(id).value;
function rr(x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
function glow(c,b){ ctx.shadowColor = c; ctx.shadowBlur = b; }
function noGlow(){ ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; }

function drawPhoto(x,y,w,h,{fade=true}={}){
  if(!photo){ return false; }
  const z = val('zoom')/100, s = Math.max(w/photo.width, h/photo.height)*z;
  const dw = photo.width*s, dh = photo.height*s;
  const dx = x+(w-dw)/2, dy = y+(h-dh)/2 + val('py')/100*h;
  ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
  ctx.drawImage(photo, dx, dy, dw, dh); ctx.restore();
  return true;
}
function emoji(size, y){
  const e = val('emoji').trim(); if(!e) return;
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, W/2, y);
}
/* headline with *accent* word(s) */
function rich(text, y, {size=72, font='Inter', weight=800, color='#fff', acc, accFont, accStyle='', align='center', x=W/2, maxW=940, lh=1.12}){
  const runs = []; text.split(/(\*[^*]+\*)/).forEach(p => { if(!p) return; const a = p.startsWith('*'); (a?p.slice(1,-1):p).split(/(\s+)/).forEach(w => w && runs.push({w, a})); });
  const f = a => a && accFont ? `${accStyle} ${weight} ${size}px "${accFont}",serif` : `${weight} ${size}px "${font}",sans-serif`;
  const lines = [[]]; let lw = 0;
  runs.forEach(r => { ctx.font = f(r.a); const m = ctx.measureText(r.w).width;
    if(lw + m > maxW && lines.at(-1).length && r.w.trim()){ lines.push([]); lw = 0; }
    if(!lines.at(-1).length && !r.w.trim()) return;
    lines.at(-1).push({...r, m}); lw += m; });
  ctx.textBaseline = 'alphabetic';
  lines.forEach((ln,i) => {
    while(ln.length && !ln.at(-1).w.trim()) ln.pop();
    const tw = ln.reduce((s,r) => s+r.m, 0);
    let cx = align==='center' ? x - tw/2 : x;
    ln.forEach(r => { ctx.font = f(r.a); ctx.fillStyle = r.a ? acc : color; ctx.textAlign = 'left'; ctx.fillText(r.w, cx, y + i*size*lh); cx += r.m; });
  });
  return y + (lines.length-1)*size*lh;
}
function fit(text, font, max, start){ let s = start; ctx.font = font.replace('$', s); while(ctx.measureText(text).width > max && s > 40){ s -= 4; ctx.font = font.replace('$', s); } return s; }
function pill(text, y, {bg, fg='#fff', font='800 38px Inter', pad=34, h=76, x=W/2, align='center', spacing='6px', glowC}){
  ctx.font = font; ctx.letterSpacing = spacing; const w = ctx.measureText(text).width + pad*2;
  const px = align==='center' ? x - w/2 : x;
  if(glowC) glow(glowC, 40); ctx.fillStyle = bg; rr(px, y, w, h, 16); ctx.fill(); noGlow();
  ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, px+pad, y+h/2+2); ctx.letterSpacing = '0px';
  return w;
}
function footer(y, color){
  const h = val('handle').trim(); if(!h) return;
  ctx.font = 'italic 700 50px "Playfair Display",serif'; const w = ctx.measureText(h).width;
  const x = W/2 - (w+50)/2;
  ctx.save(); ctx.translate(x+16, y-16); ctx.rotate(Math.PI/4); ctx.fillStyle = color; ctx.fillRect(-14,-14,28,28); ctx.restore();
  ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(h, x+50, y-14);
}
function grid(step, c){ ctx.strokeStyle = c; ctx.lineWidth = 1; for(let x=0;x<=W;x+=step){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();} for(let y=0;y<=H;y+=step){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();} }
function radial(x,y,r,c){ const g = ctx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,c); g.addColorStop(1,'transparent'); ctx.fillStyle = g; ctx.fillRect(0,0,W,H); }
function lin(stops){ const g = ctx.createLinearGradient(0,0,0,H); stops.forEach(([o,c]) => g.addColorStop(o,c)); ctx.fillStyle = g; ctx.fillRect(0,0,W,H); }

/* widgets + arrow, drawn on top of every look */
let hit = [];
function widgets(acc, light){
  const lines = val('widgets').split('\n').map(s => s.trim()).filter(Boolean).slice(0,4); if(!lines.length) return;
  ctx.font = '700 40px Inter';
  const w = Math.min(860, Math.max(380, ...lines.map(l => ctx.measureText(l).width + 80)));
  const h = 66 + lines.length*58, y = pos.wid.y, x = pos.wid.x = Math.max(20, Math.min(W-w-20, pos.wid.x));
  if(light){ ctx.fillStyle = 'rgba(255,255,255,.82)'; glow('rgba(90,70,200,.25)', 40); }
  else { ctx.fillStyle = 'rgba(22,18,20,.78)'; glow(acc+'88', 50); }
  rr(x, y, w, h, 28); ctx.fill(); noGlow();
  ctx.lineWidth = 2.5; ctx.strokeStyle = light ? 'rgba(108,76,245,.35)' : acc+'aa'; ctx.stroke();
  ['#ff5f57','#febc2e','#28c840'].forEach((c,i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x+34+i*30, y+32, 9, 0, 7); ctx.fill(); });
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  lines.forEach((l,i) => { ctx.fillStyle = light ? '#1d1730' : (i===lines.length-1 && lines.length>1 ? acc : '#fff'); ctx.fillText(l, x+34, y+86+i*58, w-60); });
  hit.push({k:'wid', x, y, w, h});
}
function arrow(acc, light){
  const label = val('plabel').trim(); if(!label) return;
  const {hx, hy, tx, ty} = pos.arrow;
  const mx = (hx+tx)/2 + (ty-hy)*0.35, my = (hy+ty)/2 - (tx-hx)*0.35;
  ctx.strokeStyle = acc; ctx.lineWidth = 12; ctx.lineCap = 'round'; glow(acc, 24);
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(mx, my, hx, hy); ctx.stroke();
  const a = Math.atan2(hy-my, hx-mx);
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx-50*Math.cos(a-0.5), hy-50*Math.sin(a-0.5));
  ctx.moveTo(hx, hy); ctx.lineTo(hx-50*Math.cos(a+0.5), hy-50*Math.sin(a+0.5)); ctx.stroke(); noGlow();
  ctx.font = '800 44px Inter'; const w = ctx.measureText(label).width + 56;
  const lx = Math.max(20, Math.min(W-w-20, tx - w/2)), ly = ty - 92;
  ctx.fillStyle = light ? '#fff' : acc; rr(lx, ly, w, 80, 40); ctx.fill();
  ctx.fillStyle = light ? '#1d1730' : '#111'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, lx+w/2, ly+42);
  hit.push({k:'head', x:hx-60, y:hy-60, w:120, h:120}, {k:'tail', x:lx, y:ly, w, h:120});
}

const LOOKS = {
  cinematic(acc){
    ctx.fillStyle = '#0d0707'; ctx.fillRect(0,0,W,H);
    if(drawPhoto(0,0,W,H)){ lin([[0,'rgba(13,7,7,.55)'],[.25,'rgba(13,7,7,0)'],[.55,'rgba(13,7,7,.05)'],[.72,'rgba(13,7,7,.85)'],[1,'#050100']]);
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = acc; ctx.globalAlpha = .45; ctx.fillRect(0,0,W,H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    else { radial(W/2, 820, 700, acc+'55'); emoji(300, 820); }
    if(val('badge')) pill(val('badge').toUpperCase(), 120, {bg:'#f2513a', glowC:'#f2513a'});
    rich(val('head'), 1240, {size:76, weight:800, acc:'#f4b27a', accFont:'Playfair Display', accStyle:'italic'});
    const t = val('title').toUpperCase();
    if(t){ const s = fit(t, '900 $px "Playfair Display"', 900, 200); const g = ctx.createLinearGradient(0,1360,0,1360+s); g.addColorStop(0,'#ffd2ad'); g.addColorStop(1,'#ff6a2b');
      ctx.font = `900 ${s}px "Playfair Display"`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; glow('#ff6a2b', 40); ctx.fillStyle = g; ctx.fillText(t, W/2, 1360+s*0.78); noGlow(); }
    ctx.fillStyle = '#ece6e1'; ctx.font = '500 46px Inter'; ctx.textAlign = 'center'; ctx.fillText(val('sub'), W/2, 1620, 960);
    footer(1800, '#f1ece8');
  },
  ai101(acc){
    ctx.fillStyle = '#0b0b0c'; ctx.fillRect(0,0,W,H); grid(54, 'rgba(255,255,255,.05)'); radial(W/2, 900, 520, 'rgba(255,170,60,.14)');
    if(val('badge')) pill(val('badge').toUpperCase(), 300, {bg:acc, fg:'#111', font:'700 40px "JetBrains Mono"', spacing:'2px', pad:22, h:70});
    rich(val('head'), 470, {size:86, weight:900, acc, maxW:960});
    if(drawPhoto(190, 600, 700, 700)){ ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.15)'; rr(190,600,700,700,40); ctx.stroke(); } else emoji(240, 950);
    if(val('title')){ ctx.fillStyle = '#fff'; ctx.font = '900 100px Inter'; ctx.textAlign = 'center'; ctx.fillText(val('title'), W/2, 1430, 960); }
    if(val('sub')){ ctx.fillStyle = '#bdb5ad'; ctx.font = '500 44px Inter'; ctx.fillText(val('sub'), W/2, 1530, 960); }
    footer(1680, '#8c8681');
  },
  glass(acc){
    ctx.fillStyle = '#08060a'; ctx.fillRect(0,0,W,H); radial(W/2, 1000, 760, acc+'40'); radial(820, 1350, 420, 'rgba(155,92,255,.22)');
    if(val('badge')){ ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.font = '700 32px "JetBrains Mono"'; ctx.letterSpacing = '8px'; ctx.textAlign = 'center'; ctx.fillText(val('badge').toUpperCase(), W/2, 170); ctx.letterSpacing = '0px'; }
    rich(val('head'), 330, {size:112, weight:900, acc, maxW:980, lh:1.05});
    if(drawPhoto(140, 560, 800, 820)){ ctx.lineWidth = 4; glow(acc, 40); ctx.strokeStyle = acc+'cc'; rr(140,560,800,820,48); ctx.stroke(); noGlow(); } else emoji(300, 960);
    if(val('title')){ ctx.fillStyle = '#fff'; ctx.font = '900 88px Inter'; ctx.textAlign = 'center'; ctx.fillText(val('title'), W/2, 1530, 980); }
    if(val('sub')){ rich(val('sub').includes('*') ? val('sub') : val('sub'), 1630, {size:50, weight:700, acc, maxW:960}); }
    footer(1800, 'rgba(255,255,255,.55)');
  },
  navy(acc){
    lin([[0,'#0a1230'],[.55,'#0a1028'],[1,'#2a1a0c']]); radial(W/2, 1900, 800, 'rgba(232,160,80,.25)');
    if(val('badge')){ ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '700 28px Inter'; ctx.letterSpacing = '6px'; ctx.textAlign = 'center'; ctx.fillText(val('badge').toUpperCase(), W/2, 330); ctx.letterSpacing = '0px'; }
    rich(val('head'), 430, {size:92, weight:400, font:'Playfair Display', acc, accFont:'Playfair Display', accStyle:'italic'});
    if(drawPhoto(190, 560, 700, 640)){ ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(232,194,122,.5)'; rr(190,560,700,640,36); ctx.stroke(); } else emoji(260, 880);
    if(val('title')){ ctx.fillStyle = acc; ctx.font = '400 150px "Playfair Display"'; ctx.textAlign = 'center'; ctx.fillText(val('title'), W/2, 1380, 980); }
    if(val('sub')) rich(val('sub'), 1520, {size:56, weight:800, acc:'#f5d76e', maxW:960});
    footer(1760, 'rgba(255,255,255,.5)');
  },
  dayred(acc){
    ctx.fillStyle = '#0c0c0d'; ctx.fillRect(0,0,W,H); radial(W*0.8, 1400, 700, acc+'30');
    ctx.fillStyle = '#7a7a7a'; ctx.font = '700 30px "JetBrains Mono"'; ctx.textAlign = 'left'; ctx.letterSpacing = '4px'; ctx.fillText('DEV INVENTOR • CLAUDE', 64, 120); ctx.letterSpacing = '0px';
    if(val('badge')){ ctx.font = '900 34px Inter'; const w = ctx.measureText(val('badge').toUpperCase()).width + 40; pill(val('badge').toUpperCase(), 78, {bg:acc, font:'900 34px Inter', pad:20, h:62, x:W-64-w, align:'left', spacing:'0px'}); }
    rich(val('head'), 330, {size:124, weight:900, acc, align:'left', x:64, maxW:900, lh:1.0});
    if(drawPhoto(300, 640, 700, 1000)){ ctx.lineWidth = 10; ctx.strokeStyle = '#222'; rr(300,640,700,1000,60); ctx.stroke(); } else emoji(280, 1100);
    if(val('title')){ ctx.fillStyle = '#fff'; ctx.font = '900 84px Inter'; ctx.textAlign = 'left'; ctx.fillText(val('title'), 64, 1740, 950); }
    if(val('sub')){ ctx.fillStyle = '#b8b8b8'; ctx.font = '500 42px Inter'; ctx.textAlign = 'left'; ctx.fillText(val('sub'), 64, 1820, 950); }
  },
  lime(acc){
    ctx.fillStyle = '#1b1c1c'; ctx.fillRect(0,0,W,H); radial(W/2, 700, 700, 'rgba(212,255,58,.08)');
    if(val('badge')){ const parts = val('badge').split(/\s*[·|,]\s*/).slice(0,4); let x = 64;
      parts.forEach((p,i) => { ctx.font = '900 40px Inter'; const w = ctx.measureText(p).width + 44; ctx.fillStyle = i===0 ? acc : 'rgba(255,255,255,.08)'; rr(x, 120, w, 74, 14); ctx.fill(); ctx.fillStyle = i===0 ? '#111' : '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(p, x+22, 159); x += w + 14; }); }
    rich(val('head').toUpperCase(), 400, {size:110, weight:900, acc, maxW:980, lh:1.0});
    if(drawPhoto(140, 620, 800, 760)){ ctx.lineWidth = 4; ctx.strokeStyle = acc; rr(140,620,800,760,40); ctx.stroke(); } else emoji(280, 1000);
    if(val('title')){ const t = val('title'); ctx.font = '900 150px Inter'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, W/2, 1560, 980); }
    if(val('sub')) rich(val('sub'), 1680, {size:52, weight:800, acc, maxW:960});
    footer(1830, 'rgba(255,255,255,.5)');
  },
  lavender(acc){
    lin([[0,'#ece8ff'],[1,'#f6eefc']]);
    [[120,300,90,'#c9b8ff'],[960,420,70,'#ffd29e'],[880,1500,110,'#ffc2d8'],[150,1650,80,'#b8f0d6'],[540,1880,120,'#d9ceff']].forEach(([x,y,r,c]) => { const g = ctx.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r); g.addColorStop(0,'#fff'); g.addColorStop(1,c); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill(); });
    if(val('badge')) pill(val('badge').toUpperCase(), 90, {bg:'#fff', fg:acc, font:'800 30px Inter', pad:22, h:60, spacing:'3px'});
    ctx.save(); ctx.translate(0,8); rich(val('head'), 330, {size:120, weight:900, color:'#3a2a99', acc:'#3a2a99', maxW:960, lh:1.0}); ctx.restore();
    rich(val('head'), 330, {size:120, weight:900, color:acc, acc:'#ff7a59', maxW:960, lh:1.0});
    if(drawPhoto(140, 600, 800, 860)){ ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; rr(140,600,800,860,48); ctx.stroke(); } else emoji(300, 1000);
    ctx.fillStyle = '#fff'; glow('rgba(80,60,180,.2)', 40); rr(60, 1560, W-120, 230, 36); ctx.fill(); noGlow();
    if(val('title')){ ctx.fillStyle = '#1d1730'; ctx.font = '900 64px Inter'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(val('title'), 110, 1650, W-220); }
    if(val('sub')){ ctx.fillStyle = '#5b5470'; ctx.font = '600 42px Inter'; ctx.fillText(val('sub'), 110, 1730, W-220); }
  },
  endcard(acc){
    lin([[0,'#0a1230'],[.6,'#0a1028'],[1,'#2a1a0c']]); radial(W/2, 1900, 800, 'rgba(232,160,80,.25)');
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '700 28px Inter'; ctx.letterSpacing = '6px'; ctx.textAlign = 'center'; ctx.fillText((val('badge') || 'SAVE THIS').toUpperCase(), W/2, 330); ctx.letterSpacing = '0px';
    rich(val('head') || 'Ilanti content *kosam*', 440, {size:88, weight:400, font:'Playfair Display', acc, accFont:'Playfair Display', accStyle:'italic'});
    const cx = W/2, cy = 820;
    if(photo){ ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 170, 0, 7); ctx.clip(); drawPhoto(cx-170, cy-170, 340, 340); ctx.restore(); }
    else { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 170, 0, 7); ctx.fill(); ctx.fillStyle = '#0a1230'; ctx.font = '900 130px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('DI', cx, cy+6); }
    ctx.lineWidth = 6; ctx.strokeStyle = acc; ctx.beginPath(); ctx.arc(cx, cy, 180, 0, 7); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 72px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(val('title') || 'Dev Inventor', W/2, 1110, 980);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.font = '500 40px Inter'; ctx.fillText(val('sub') || 'AI · Electronics · Telugu', W/2, 1180, 980);
    const lbl = '+ Follow @' + (val('handle') || 'devinventor'); ctx.font = '800 54px Inter'; const w = ctx.measureText(lbl).width + 100;
    glow(acc, 50); ctx.fillStyle = acc; rr(W/2-w/2, 1290, w, 120, 60); ctx.fill(); noGlow();
    ctx.fillStyle = '#1a1206'; ctx.textBaseline = 'middle'; ctx.fillText(lbl, W/2, 1352);
    footer(1760, 'rgba(255,255,255,.5)');
  }
};

let raf = 0;
function draw(){ cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
  hit = []; ctx.save(); ctx.clearRect(0,0,W,H);
  const acc = $('acc').value, light = TPLS[tpl].light;
  LOOKS[tpl](acc);
  if(tpl !== 'endcard'){ widgets(acc, light); arrow(acc, light); }
  ctx.restore();
}); }

/* inputs */
['badge','head','title','sub','handle','plabel','widgets','emoji','zoom','py','acc'].forEach(id => $(id).addEventListener('input', draw));
$('resetPos').addEventListener('click', () => { pos = POS0(); draw(); });
function loadImg(src){ return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
let photoFile = null;
$('photo').addEventListener('change', async e => {
  const f = e.target.files[0]; if(!f) return; photoFile = f;
  try { photo = await loadImg(URL.createObjectURL(f)); draw(); msg(''); } catch { msg('That file could not be opened as an image.'); }
});
$('clearPhoto').addEventListener('click', () => { photo = null; photoFile = null; $('photo').value = ''; draw(); });

/* drag on canvas */
let drag = null;
const pt = e => { const r = cv.getBoundingClientRect(); return {x:(e.clientX-r.left)*W/r.width, y:(e.clientY-r.top)*H/r.height}; };
cv.addEventListener('pointerdown', e => {
  const p = pt(e); const h = [...hit].reverse().find(b => p.x>=b.x && p.x<=b.x+b.w && p.y>=b.y && p.y<=b.y+b.h);
  if(!h) return; drag = {k:h.k, p}; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing';
});
cv.addEventListener('pointermove', e => {
  if(!drag) return; const p = pt(e), dx = p.x-drag.p.x, dy = p.y-drag.p.y; drag.p = p;
  if(drag.k==='wid'){ pos.wid.x += dx; pos.wid.y += dy; }
  if(drag.k==='head'){ pos.arrow.hx += dx; pos.arrow.hy += dy; }
  if(drag.k==='tail'){ pos.arrow.tx += dx; pos.arrow.ty += dy; }
  draw();
});
const endDrag = () => { drag = null; cv.style.cursor = 'grab'; };
cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);

function msg(t){ $('msg').textContent = t; }

/* save png */
$('dl').addEventListener('click', async () => {
  const dls = await window.claude?.use?.('downloads');
  cv.toBlob(async b => {
    const name = (val('title') || val('head') || 'thumbnail').replace(/[*]/g,'').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase().slice(0,40) || 'thumbnail';
    if(!dls){ msg('Saving is not available in this view. Open this page in claude.ai to save the PNG.'); return; }
    try { await dls.save({filename: name + '-cover.png', data: b}); msg('Saved ' + name + '-cover.png'); }
    catch(err){ msg(err?.code === 'declined' ? 'Not saved.' : 'Could not save: ' + (err?.message || 'unknown error')); }
  }, 'image/png');
});

/* ---------- recipe ---------- */
const TIME = [['Hook',0.07,'#f2513a'],['Problem',0.13,'#c4452f'],['Show it working',0.45,'#ff7a2f'],['1 tip / twist',0.2,'#e8a23a'],['Follow card',0.15,'#5b4be0']];
$('timeline').innerHTML = TIME.map(([t,w,c]) => `<div style="width:${w*100}%;background:${c}" title="${t}">${t}</div>`).join('');
const STEPS = [
  ['Hook first, greeting later','The first 0–3 s is the question or the shock line ("Edit cheyyaledu?", "Claude got him hired"). Never start with "Hi friends".'],
  ['One look per reel','Pick one of the 8 looks (see References) and keep its colours, fonts and accent the whole reel.'],
  ['Tenglish captions, word by word','Big bold captions at the bottom, one keyword in the accent colour or a highlight box.'],
  ['Show the topic picture','Whatever the topic is, show it: MCP → MCP logo or a diagram, ESP32 → the chip, Claude → its app. Official logos or your own screenshots only.'],
  ['Real proof on screen','A screen recording, a UI card ("Lead captured", "✅ Done") or a number. Not just talking.'],
  ['Two friends for "how to" topics','Friend 1 is stuck and asks, friend 2 shows step by step. Characters on each side, chat lines between them.'],
  ['Last clip: follow note','Every reel ends on the Follow end card: "Ilanti content kosam, follow @devinventor" with the gold Follow button (Thumbnail maker → Follow end card).'],
  ['Cover in the same look','Make the thumbnail in the maker with the same look and title as the reel. Keep the bottom 15% calm for Instagram buttons.'],
  ['One day, one video','Morning: topic + script. Afternoon: voice, edit, cover. Evening: post at your usual time. Log the day number (Day 15, Day 16…).']
];
$('steps').innerHTML = STEPS.map(([h,p]) => `<div class="step"><div><h3>${esc(h)}</h3><p>${esc(p)}</p></div></div>`).join('');
const SCRIPT = `TOPIC: ______  (e.g. What is MCP?)   LOOK: ______   DAY: __

[0–3s HOOK]  Friend 1 (Ravi): "Bro, ______ ante enti? Andaru matladutunnaru!"
[3–8s]       Friend 2 (Dev):  "Simple ga cheptha. Okka example tho."
             (show topic picture: ______ logo / diagram)
[8–30s SHOW] Dev:  "Step 1: ______"      (screen insert / UI card)
             Ravi: "Ohh, ante ______ aa?"
             Dev:  "Correct! Step 2: ______"  (proof: number / ✅ Done card)
[30–42s TIP] Dev:  "Okka pro tip: ______"
             Ravi: "Super bro, nenu ippude try chestha!"
[42–50s END] Dev:  "Ilanti content kosam, follow @devinventor 🔔"
             (Follow end card, gold button)

CAPTION: ______ | Comment "______" for the link 👇
#devinventor #telugutech #ai #claude`;
$('script').textContent = SCRIPT;
$('cpy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(SCRIPT); $('cpy').textContent = 'Copied'; } catch { $('cpy').textContent = 'Select and copy'; } setTimeout(() => $('cpy').textContent = 'Copy', 1500); });

/* ---------- my images (assets + db) ---------- */
let assets = null, db = null, items = [];
function renderLib(){
  if(!items.length){ $('lib').innerHTML = '<p class="note">No images saved yet.</p>'; return; }
  $('lib').innerHTML = items.map(it => `<figure><img src="/_blob/${encodeURIComponent(it.assetId)}" alt="${esc(it.name)}" loading="lazy"><figcaption><button type="button" data-useimg="${esc(it.assetId)}">Use</button><button type="button" data-del="${esc(it.id)}">Delete</button></figcaption></figure>`).join('');
}
async function uploadOne(f){
  if(!assets || !db) throw new Error('Saving images needs you to be signed in as the owner or an editor.');
  const a = await assets.upload(f);
  await db.collection('samples').doc(a.id).set({assetId:a.id, name:f.name || 'image', created:Date.now()});
}
$('libUp').addEventListener('change', async e => {
  const fs = [...e.target.files]; if(!fs.length) return; $('libMsg').textContent = 'Uploading ' + fs.length + '…';
  try { for(const f of fs) await uploadOne(f); $('libMsg').textContent = 'Saved ' + fs.length + ' image(s).'; }
  catch(err){ $('libMsg').textContent = err.message || 'Upload failed.'; }
  e.target.value = '';
});
$('saveLib').addEventListener('click', async () => {
  if(!photoFile){ msg('Upload a photo first.'); return; }
  msg('Saving to My images…'); try { await uploadOne(photoFile); msg('Saved to My images.'); } catch(err){ msg(err.message || 'Could not save.'); }
});
$('lib').addEventListener('click', async e => {
  const u = e.target.dataset.useimg, d = e.target.dataset.del;
  if(u){ try { const r = await fetch('/_blob/' + encodeURIComponent(u)); const b = await r.blob(); photoFile = null; photo = await loadImg(URL.createObjectURL(b)); location.hash = 'maker'; draw(); } catch { $('libMsg').textContent = 'Could not load that image.'; } }
  if(d){ const it = items.find(x => x.id === d); if(!it) return;
    try { await db.collection('samples').doc(d).delete(); await assets.delete(it.assetId).catch(()=>{}); } catch(err){ $('libMsg').textContent = err.message || 'Could not delete.'; } }
});
(async () => {
  [assets, db] = await Promise.all([window.claude?.use?.('assets'), window.claude?.use?.('db')]);
  if(!db){ $('lib').innerHTML = '<p class="note">Saved images are available when you open this page in claude.ai while signed in.</p>'; return; }
  const t = setTimeout(() => { if(!items.length) $('lib').innerHTML = '<p class="note">Still loading saved images…</p>'; }, 10000);
  db.collection('samples').orderBy('created','desc').onSnapshot(s => { clearTimeout(t); items = s.docs.map(d => ({id:d.id, ...d.data()})); renderLib(); }, err => { clearTimeout(t); $('libMsg').textContent = err.message || 'Could not load saved images.'; });
})();

/* ---------- start ---------- */
renderRefs();
$('tpls').querySelector('[data-t="cinematic"]').classList.add('on');
show();
document.fonts.load('900 100px "Playfair Display"').then(() => Promise.all(['italic 900 100px "Playfair Display"','400 100px "Playfair Display"','900 100px Inter','800 100px Inter','700 40px "JetBrains Mono"'].map(f => document.fonts.load(f)))).finally(draw);
}
