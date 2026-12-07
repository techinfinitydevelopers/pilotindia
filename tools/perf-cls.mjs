import { chromium } from 'playwright-core';
const urls = (process.argv[2]||'home').split(',').map(x=>x==='home'?'/':x);
const b = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', args:['--disable-gpu'] });
for (const [w,h,t] of [[1440,900,'desktop'],[820,1100,'tablet'],[390,844,'phone']]) for (const u of urls) {
  const ctx = await b.newContext({viewport:{width:w,height:h}}); const pg = await ctx.newPage();
  await pg.addInitScript(()=>{ try{sessionStorage.setItem('pi_lead_t0', String(Date.now()+1e9));}catch(e){}
    window.__cls=0; window.__sh=[]; window.__lt=[];
    new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput){window.__cls+=e.value; window.__sh.push([+e.value.toFixed(4),(e.sources||[]).map(s=>s.node&&(s.node.nodeName+'.'+(s.node.className||'').toString().slice(0,30)+(s.node.currentSrc?'@'+s.node.currentSrc.split('/').pop():''))).join(',')]);}}).observe({type:'layout-shift',buffered:true});
    new PerformanceObserver(l=>{for(const e of l.getEntries()) window.__lt.push(Math.round(e.duration));}).observe({type:'longtask',buffered:true}); });
  await pg.goto('http://localhost:8080'+u+(u.includes('?')?'&':'?')+'nopreloader=1',{waitUntil:'commit'}); await pg.waitForTimeout(3500);
  const H = await pg.evaluate(()=>document.documentElement.scrollHeight);
  // smooth scroll through the page, sample frame deltas
  const fr = await pg.evaluate(async (H)=>{ const d=[]; let last=performance.now(); let y=0; const step=Math.max(6,Math.round(innerHeight/60));
    await new Promise(res=>{ (function f(now){ d.push(now-last); last=now; y+=step; scrollTo(0,y); if(y<H-innerHeight) requestAnimationFrame(f); else res(); })(last); }); return d; }, H);
  await pg.waitForTimeout(800);
  const s = fr.slice(2).sort((a,b)=>a-b); const p=q=>s[Math.floor(s.length*q)]|0;
  const info = await pg.evaluate(()=>{ const imgs=[...document.images]; return {imgs:imgs.length, noDims:imgs.filter(i=>!i.getAttribute('width')||!i.getAttribute('height')).length, lazy:imgs.filter(i=>i.loading==='lazy').length, eager:imgs.filter(i=>i.loading!=='lazy').length, broken:imgs.filter(i=>i.complete&&!i.naturalWidth).length, cls:+window.__cls.toFixed(4), sh:window.__sh.slice(0,8), lt:window.__lt.length, ltMax:Math.max(0,...window.__lt)}; });
  console.log(t,u,'frames',fr.length,'p50',p(.5),'p95',p(.95),'max',p(.999), JSON.stringify(info));
  await ctx.close();
}
await b.close();
