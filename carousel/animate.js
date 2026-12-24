// Turns each .slide of a carousel HTML file into a 6-second MP4 clip.
// Usage: node animate.js <html> <outdir> [seconds]
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');const {spawn}=require('child_process');
const FPS=30;
const CSS=`body{padding:0!important;gap:0!important;margin:0!important;background:#000!important;display:block!important}
@keyframes cvZoom{from{scale:1}to{scale:1.08}}
@keyframes cvIn{from{opacity:0;translate:0 28px}to{opacity:1;translate:0 0}}
.cv-zoom{animation:cvZoom var(--dur) linear both}
.cv-in{animation:cvIn .8s cubic-bezier(.2,.7,.2,1) both}`;
(async()=>{
  const [src,outRel,secArg]=process.argv.slice(2);const SEC=Number(secArg||6);
  const out=path.join(__dirname,outRel);fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
  await p.goto('file://'+path.join(__dirname,src));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(800);
  await p.addStyleTag({content:CSS.replace('var(--dur)',SEC+'s')});
  const n=await p.$$eval('.slide',e=>e.length);
  for(let i=0;i<n;i++){
    const box=await p.evaluate(i=>{
      const all=[...document.querySelectorAll('.slide')];all.forEach((s,j)=>s.style.display=j===i?'':'none');
      const s=all[i];
      s.querySelectorAll('.photo').forEach(ph=>ph.classList.add('cv-zoom'));
      // collect items to reveal, in reading order
      const items=[];
      const hasText=el=>[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
      const isGroup=el=>{if(el.tagName==='LI'||hasText(el)||el.classList.contains('num'))return false;
        const d=getComputedStyle(el).display;return /^(UL|OL)$/.test(el.tagName)||((d==='grid'||d==='flex')&&el.children.length>1&&el.children.length<=12&&!/^(P|H1|H2|H3)$/.test(el.tagName))};
      const leaves=el=>[...el.children].filter(c=>getComputedStyle(c).display!=='none');
      const walk=(el,depth)=>{for(const c of leaves(el)){
        if(/^(TABLE|TBODY|THEAD)$/.test(c.tagName)){walk(c,depth);continue}
        if(depth===0&&isGroup(c))leaves(c).forEach(x=>items.push(x));else items.push(c)}};
      if(i>0)s.querySelectorAll(':scope > .content').forEach(c=>walk(c,0));
      if(i>0)s.querySelectorAll(':scope > .cta, :scope > .ph-tag, :scope > .tag, :scope > .or, :scope > .pic').forEach(e=>items.push(e));
      const k=items.length,step=Math.min(.16,2.8/Math.max(k,1));
      items.forEach((e,j)=>{e.classList.add('cv-in');e.style.animationDelay=(.3+j*step).toFixed(2)+'s'});
      document.getAnimations().forEach(a=>a.pause());
      const r=s.getBoundingClientRect();return {x:r.x,y:r.y,w:Math.round(r.width),h:Math.round(r.height)};
    },i);
    await p.setViewportSize({width:box.w,height:box.h});
    const file=`${out}/slide-${i+1}.mp4`;
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(FPS),'-i','-',
      '-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-shortest',
      '-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',file]);
    const done=new Promise(r=>ff.on('close',r));
    for(let f=0;f<SEC*FPS;f++){
      await p.evaluate(t=>document.getAnimations().forEach(a=>{a.currentTime=t}),f*1000/FPS);
      const buf=await p.screenshot({type:'jpeg',quality:95,clip:{x:0,y:0,width:box.w,height:box.h}});
      if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));
    }
    ff.stdin.end();await done;
    await p.evaluate(i=>{const s=document.querySelectorAll('.slide')[i];s.querySelectorAll('.cv-zoom,.cv-in').forEach(e=>{e.classList.remove('cv-zoom','cv-in');e.style.animationDelay=''})},i);
    console.log(file);
  }
  await b.close();
})();
