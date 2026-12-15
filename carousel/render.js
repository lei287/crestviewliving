// Renders each slide of carousel.html to 1080x1350 PNG + JPG.
const {chromium}=require('playwright');const path=require('path');const fs=require('fs');
(async()=>{
  const src=process.argv[3]||'carousel.html';const out=path.join(__dirname,process.argv[4]||'export');fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:1500},deviceScaleFactor:Number(process.argv[2]||1)});
  await p.goto('file://'+path.join(__dirname,src));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(800);
  const els=await p.$$('.slide');for(let i=1;i<=els.length;i++){const el=els[i-1];
    await el.screenshot({path:`${out}/slide-${i}.png`});await el.screenshot({path:`${out}/slide-${i}.jpg`,type:'jpeg',quality:92});}
  await b.close();
})();
