// node render.js <work> stills t1,t2.. | node render.js <work> seg <k> <n>
const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process'),path=require('path');
(async()=>{const [,,W,mode,a,b]=process.argv,FPS=25,D=JSON.parse(fs.readFileSync(W+'/timing.json')),tot=D.at(-1).end;
const br=await chromium.launch(),pg=await br.newPage({viewport:{width:1920,height:1080}});pg.on('pageerror',e=>{console.log('ERR',e.stack);process.exit(1)});
await pg.goto('file://'+path.join(__dirname,'video.html'));await pg.evaluate(d=>init(d),D);
if(mode=='stills'){const q=a=='auto'?D.flatMap(s=>s.beats.slice(1).map(x=>x-.35)):a.split(',').map(Number);let i=0;for(const t of q){await pg.evaluate(t=>seek(t),t);await pg.screenshot({path:`${W}/st/${String(i++).padStart(3,'0')}.jpg`,type:'jpeg',quality:80})}console.log(i)}
else{const N=Math.round(tot*FPS),k=+a,n=+b,f0=Math.floor(N*k/n),f1=Math.floor(N*(k+1)/n),c=await pg.context().newCDPSession(pg);
const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r',''+FPS,'-i','-','-vf','scale=in_range=pc:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-threads','1',`${W}/seg${k}.mp4`],{stdio:['pipe','inherit','inherit']});
for(let f=f0;f<f1;f++){await pg.evaluate(t=>seek(t),f/FPS);const r=await c.send('Page.captureScreenshot',{format:'jpeg',quality:94,optimizeForSpeed:true});if(!ff.stdin.write(Buffer.from(r.data,'base64')))await new Promise(r=>ff.stdin.once('drain',r));if((f-f0)%500==0)console.log(k,f-f0,f1-f0)}
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log('done',k)}
await br.close()})()
