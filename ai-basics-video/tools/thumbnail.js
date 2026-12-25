// node thumbnail.js <photo.jpg> <out.png>  (photo is only scaled, never retouched)
const {chromium}=require('playwright'),fs=require('fs');(async()=>{const [,,ph,out]=process.argv,b=await chromium.launch(),p=await b.newPage({viewport:{width:1280,height:720}});
await p.goto('file://'+__dirname+'/video.html');await p.evaluate(async src=>{document.body.innerHTML=`<div style="position:absolute;width:1280px;height:720px;background:#fff;font-family:Bow;font-weight:900;color:#141a26;letter-spacing:-.035em;overflow:hidden">
<img src="${src}" style="position:absolute;right:0;bottom:0;height:720px;mix-blend-mode:multiply">
<div style="position:absolute;left:48px;top:30px;font-size:64px;font-weight:800;letter-spacing:-.02em">Zero nunchi</div>
<div style="position:absolute;left:40px;top:90px;font-size:218px;line-height:1;color:#1557e6">AI</div>
<div style="position:absolute;left:44px;top:274px;font-size:190px;line-height:1">BASICS</div>
<div style="position:absolute;left:48px;top:462px;font-size:58px;font-weight:800;letter-spacing:-.02em">9 minutes lo, Telugu lo</div>
<div style="position:absolute;left:0;top:556px;width:850px;height:164px;background:#1557e6;color:#fff;display:flex;align-items:center;padding-left:48px;gap:44px;font-size:66px;letter-spacing:-.01em"><span>LLM</span><span>RAG</span><span>Agents</span><span>MCP</span></div></div>`;
await document.fonts.load('900 40px Bow');await document.querySelector('img').decode()},'data:image/jpeg;base64,'+fs.readFileSync(ph).toString('base64'));await p.screenshot({path:out});await b.close()})()
