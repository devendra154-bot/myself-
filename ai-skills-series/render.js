const {chromium}=require('playwright');const fs=require('fs');const {spawn,execSync}=require('child_process');
(async()=>{
 const part=process.argv[2]; const mode=process.argv[3]||'video';
 const S=JSON.parse(fs.readFileSync('script.json'))[part];
 const times=JSON.parse(fs.readFileSync(`part${part}_times.json`));
 const dur=parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of csv=p=0 part${part}.mp3`).toString())+0.6;
 const DATA={part:+part,tag:S.tag,dur,chunks:S.chunks.map((c,i)=>({cap:c[0],v:c[2],t:times[i]}))};
 let html=fs.readFileSync('template.html','utf8').replace('<script>',`<script>window.DATA=${JSON.stringify(DATA)};</script><script>`);
 fs.writeFileSync(`/tmp/claude-0/s/344330263804/scratchpad/p${part}.html`,html);
 const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
 await pg.goto(`file:///tmp/claude-0/s/344330263804/scratchpad/p${part}.html`);await pg.waitForTimeout(500);
 if(mode!=='video'){for(const t of mode.split(',')){await pg.evaluate(x=>render(x),+t);await pg.screenshot({path:`/tmp/claude-0/s/344330263804/scratchpad/f${part}_${t}.png`});}await b.close();return;}
 const fps=30,N=Math.ceil(dur*fps);
 const ff=spawn('ffmpeg',['-y','-f','image2pipe','-framerate',''+fps,'-c:v','mjpeg','-i','-','-i',`part${part}.mp3`,'-c:v','libx264','-pix_fmt','yuv420p','-preset','medium','-crf','20','-c:a','aac','-b:a','192k','-af','apad','-t',''+dur,'-movflags','+faststart',`AI_Skills_Part${part}.mp4`],{stdio:['pipe','ignore','inherit']});
 for(let i=0;i<N;i++){await pg.evaluate(x=>render(x),i/fps);const buf=await pg.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('done',part,N);
})();
