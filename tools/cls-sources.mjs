import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', args:['--disable-gpu'] });
const pg = await (await b.newContext({viewport:{width:+(process.argv[2]||1440),height:+(process.argv[3]||900)}})).newPage();
await pg.addInitScript(()=>{ try{sessionStorage.setItem('pi_lead_t0', String(Date.now()+1e9));}catch(e){} window.__sh=[];
 new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__sh.push([+e.value.toFixed(4),Math.round(e.startTime),(e.sources||[]).map(s=>s.node&&(s.node.nodeName+'.'+(s.node.className||'').toString().slice(0,24))+' '+JSON.stringify(s.previousRect)+'>'+JSON.stringify(s.currentRect)).join(' | ')]);}).observe({type:'layout-shift',buffered:true}); });
await pg.goto('http://localhost:8080/?nopreloader=1',{waitUntil:'commit'}); await pg.waitForTimeout(3000);
const H = await pg.evaluate(()=>document.documentElement.scrollHeight);
for(let y=0;y<H;y+=300){ await pg.evaluate(y=>scrollTo(0,y),y); await pg.waitForTimeout(120); }
await pg.waitForTimeout(800);
const sh = await pg.evaluate(()=>window.__sh); const agg={}; sh.forEach(s=>{const k=s[2].split(" | ").map(x=>x.split(" {")[0]).join(","); agg[k]=(agg[k]||0)+s[0];});
console.log(Object.entries(agg).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,v])=>v.toFixed(4)+" "+k).join(String.fromCharCode(10)));
await b.close();
await b.close();
