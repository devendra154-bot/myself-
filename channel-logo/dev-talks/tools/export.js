const {chromium}=require('playwright'),fs=require('fs');(async()=>{const b=await chromium.launch(),r=f=>fs.readFileSync('../'+f+'.svg'),u=f=>'data:image/svg+xml;base64,'+r(f).toString('base64');
const s=async(w,h,x,o,t)=>{const p=await b.newPage({viewport:{width:w,height:h}});await p.setContent('<body style="margin:0">'+x);await p.waitForTimeout(150);await p.screenshot({path:o,omitBackground:!!t});await p.close()};
for(const f of ['icon','full-dark-text','full-white-text'])await s(+r(f).toString().match(/width="(\d+)"/)[1],+r(f).toString().match(/height="(\d+)"/)[1],`<img style="display:block" src="${u(f)}">`,`../${f}.png`,1);
const i=[230,98,48,32,16].map(z=>`<img src="${u('icon')}" style="width:${z}px;border-radius:50%;margin:14px">`).join('');
await s(1300,520,['dark','white'].map((k,n)=>`<div style="height:260px;background:${n?'#0f0f0f':'#fff'}">${i}<img src="${u(`full-${k}-text`)}" style="height:230px"></div>`).join(''),process.argv[2]);await b.close()})()
