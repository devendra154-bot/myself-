// node render.js data.json out_video.mp4 fps
const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');const path=require('path');
(async()=>{
 const [dataPath,out,fpsArg,frames]=process.argv.slice(2);const fps=+(fpsArg||30);
 const data=JSON.parse(fs.readFileSync(dataPath,'utf8'));
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.goto('file://'+path.resolve(__dirname,'template.html'));
 await p.evaluate(d=>window.__build(d),data);await p.waitForTimeout(300);
 if(frames){const ts=frames.split(',').map(Number);const shots=[];for(const t of ts){await p.evaluate(t=>window.__seek(t),t);shots.push(await p.screenshot({type:'png'}))}
  fs.mkdirSync(path.dirname(out),{recursive:true});ts.forEach((t,i)=>fs.writeFileSync(out.replace('.png',`_${i}.png`),shots[i]));await b.close();
  const {execFileSync}=require('child_process');const ins=ts.flatMap((t,i)=>['-i',out.replace('.png',`_${i}.png`)]);execFileSync('ffmpeg',['-y','-v','error',...ins,'-filter_complex',ts.map((t,i)=>`[${i}]scale=270:-1[s${i}]`).join(';')+';'+ts.map((t,i)=>`[s${i}]`).join('')+`hstack=${ts.length}`,out]);return}
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p',out],{stdio:['pipe','inherit','inherit']});
 const N=Math.ceil(data._total*fps);
 for(let i=0;i<N;i++){await p.evaluate(t=>window.__seek(t),i/fps);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%150==0)process.stdout.write(`frame ${i}/${N}\n`)}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();
})();
