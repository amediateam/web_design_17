import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import {hash} from './v2-analysis-lib.mjs';
const {chromium}=createRequire('/tmp/patensify-playwright/package.json')('playwright');
const origin='https://patensify.com',chunk='/assets/chunks/chunk-CoDiWo7h.js',expected='3e5dbd627b4cbcf98cf162bbb43df32ab452ace4c804634c6518f66882cac918';
const browser=await chromium.launch({headless:true}),rows=[];let stop=null;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function err(e){return {name:e.name,digest:hash(String(e.message??'')),frames:String(e.stack??'').split('\n').flatMap(l=>{const m=l.match(/https:\/\/patensify\.com(\/assets\/[A-Za-z0-9_./-]+\.js):(\d+):(\d+)/);return m?[{path:m[1],line:+m[2],column:+m[3]}]:[]}).slice(0,8)}}
const configs=[...([0,100,1000,2500].flatMap(dwell=>[false,true].map(instrument=>({dwell,instrument,resize:false,backDwell:100})))),...([100,1000].flatMap(dwell=>[false,true].map(instrument=>({dwell,instrument,resize:true,backDwell:0}))))];
async function run(config){
 const row={config,stages:{},errors:[],chunkHashes:[],snapshots:[],network:{blocked:0,documents:0}};rows.push(row);
 const ctx=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 let phase='load';const pending=[];
 if(config.instrument)await ctx.addInitScript(()=>{
 const trace={calls:0,throws:[],readbacks:[],events:[],raf:{scheduled:0,fired:0,cancelled:0,active:0,afterRoute:0},dropped:0};Object.defineProperty(window,'__canvasAudit',{value:trace});
 const ids=new WeakMap();let next=1;const id=e=>{if(!ids.has(e))ids.set(e,next++);return ids.get(e)};
 const time=()=>Math.round(performance.now()*10)/10;
 const frames=()=>String(new Error().stack??'').split('\n').flatMap(l=>{const m=l.match(/https:\/\/patensify\.com(\/assets\/[A-Za-z0-9_./-]+\.js):(\d+):(\d+)/);return m?[{path:m[1],line:+m[2],column:+m[3]}]:[]}).slice(0,5);
 const event=x=>{if(trace.events.length<800)trace.events.push({t:time(),route:location.pathname,...x});else trace.dropped++};
 const state=e=>({id:id(e),w:e.width,h:e.height,connected:e.isConnected});
 const domCanvas=e=>e instanceof HTMLCanvasElement;
 const obs=new MutationObserver(records=>{for(const r of records){if(r.type==='attributes'&&domCanvas(r.target))event({kind:'attribute',attribute:r.attributeName,...state(r.target)});else if(r.type==='childList'){for(const [kind,nodes] of [['added',r.addedNodes],['removed',r.removedNodes]])for(const n of nodes){if(n.nodeType!==1)continue;const canvases=domCanvas(n)?[n]:[...n.querySelectorAll('canvas')];for(const e of canvases)event({kind,...state(e)})}}}});
 obs.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['width','height']});
 window.addEventListener('resize',()=>event({kind:'viewport-resize',w:innerWidth,h:innerHeight}),{passive:true});
 window.addEventListener('popstate',()=>event({kind:'popstate'}));
 const proto=CanvasRenderingContext2D.prototype,d=Object.getOwnPropertyDescriptor(proto,'getImageData'),original=d.value;
 Object.defineProperty(proto,'getImageData',{...d,value:function(...args){
  trace.calls++;
  const canvas=this.canvas,numericArgs=args.slice(0,4).map(x=>typeof x==='number'?(Number.isFinite(x)?x:String(x)):null);
  const rec={t:time(),route:location.pathname,canvas:canvas instanceof HTMLCanvasElement?state(canvas):{w:canvas?.width,h:canvas?.height,connected:null},args:numericArgs};
  if(trace.readbacks.length<500)trace.readbacks.push(rec);else trace.dropped++;
  try{return Reflect.apply(original,this,args)}catch(e){trace.throws.push({...rec,name:e.name,frames:frames()});throw e}
 }});
 const request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame,live=new Map();
 window.requestAnimationFrame=function(fn){const route=location.pathname;let key;key=Reflect.apply(request,this,[function(t){live.delete(key);trace.raf.active=live.size;trace.raf.fired++;if(route!==location.pathname)trace.raf.afterRoute++;return Reflect.apply(fn,this,[t])}]);live.set(key,route);trace.raf.scheduled++;trace.raf.active=live.size;return key};
 window.cancelAnimationFrame=function(key){if(live.delete(key))trace.raf.cancelled++;trace.raf.active=live.size;return Reflect.apply(cancel,this,[key])};
 });
 const page=await ctx.newPage();
 await ctx.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(stop||u.origin!==origin||!['GET','HEAD'].includes(req.method())||/\/(?:oauth|auth|login|connect|api)(?:\/|$)/i.test(u.pathname)){row.network.blocked++;return route.abort()}return route.continue()});
 page.on('response',res=>{const type=res.request().resourceType(),path=new URL(res.url()).pathname;if(type==='document')row.network.documents++;if([401,403,429].includes(res.status())&&['document','script','stylesheet'].includes(type))stop={status:res.status(),path};if(path===chunk&&res.status()===200)pending.push(res.body().then(b=>row.chunkHashes.push({sha256:hash(b),bytes:b.length,baselineMatch:hash(b)===expected})).catch(()=>{}))});
 page.on('pageerror',e=>row.errors.push({phase,...err(e)}));
 async function snap(label){const s=await page.evaluate(()=>({t:performance.now(),route:location.pathname,viewport:[innerWidth,innerHeight],nav:performance.getEntriesByType('navigation').length,canvas:[...document.querySelectorAll('canvas')].map(e=>({w:e.width,h:e.height,connected:e.isConnected,rect:{w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height}})),react:[...document.querySelectorAll('body,body *')].slice(0,12000).filter(e=>Object.getOwnPropertyNames(e).some(k=>k.startsWith('__reactContainer$'))).length}));row.snapshots.push({label,...s});return s}
 async function step(name,fn){phase=name;const t=Date.now();try{await fn();row.stages[name]={status:'PASS',elapsedMs:Date.now()-t};return true}catch(e){row.stages[name]={status:'ERROR',elapsedMs:Date.now()-t,error:err(e)};return false}}
 try{
 if(!await step('load',async()=>{const res=await page.goto(origin+'/en/',{waitUntil:'domcontentloaded',timeout:20000});row.http=res?.status();if(row.http!==200||stop)throw Error('HTTP or access stop');await snap('domcontentloaded')}))return;
 if(stop)return;await sleep(config.dwell);await snap('before-navigation');
 if(config.resize){if(!await step('resize',async()=>{await page.setViewportSize({width:1280,height:720});await snap('after-resize')}))return}
 if(stop)return;
 const link=page.locator('header a[href="/en/pricing/"],header a[href="https://patensify.com/en/pricing/"]').first();
 if(!await step('click',()=>link.click({timeout:5000})))return;
 if(!await step('forward',()=>page.waitForURL(u=>u.pathname==='/en/pricing/',{timeout:8000})))return;
 await snap('pricing-immediate');await sleep(config.backDwell);await snap('pricing-before-back');if(stop)return;
 if(!await step('back',()=>page.goBack({waitUntil:'domcontentloaded',timeout:8000}).then(()=>undefined)))return;
 if(!await step('return',()=>page.waitForURL(u=>u.pathname==='/en/',{timeout:8000})))return;
 await snap('return-immediate');phase='return-dwell';await sleep(750);await snap('return-settled');
 }catch(e){row.unhandled=err(e)}finally{
 if(config.instrument){try{row.trace=await page.evaluate(()=>window.__canvasAudit??null)}catch{}}
 await Promise.allSettled(pending);await ctx.close();
 }
}
try{for(const config of configs){if(stop)break;await run(config)}}finally{await browser.close()}
const summary={planned:configs.length,attempted:rows.length,http200:rows.filter(r=>r.http===200).length,instrumented:rows.filter(r=>r.config.instrument).length,uninstrumented:rows.filter(r=>!r.config.instrument).length,completed:rows.filter(r=>r.stages.return?.status==='PASS').length,exceptions:rows.flatMap(r=>r.errors).filter(e=>e.name==='IndexSizeError').length,allPageErrors:rows.flatMap(r=>r.errors).length,readbacks:rows.reduce((n,r)=>n+(r.trace?.calls??0),0),capturedReadbacks:rows.reduce((n,r)=>n+(r.trace?.readbacks.length??0),0),throws:rows.reduce((n,r)=>n+(r.trace?.throws.length??0),0),chunkMatched:rows.filter(r=>r.chunkHashes.some(x=>x.baselineMatch)).length,stop};
await mkdir('evidence/v33',{recursive:true});
await writeFile('evidence/v33/canvas.json',JSON.stringify({summary,rows,limitations:['Matched public resources only, no source persisted.','Uninstrumented controls do not wrap browser methods; instrumented runs may alter timing.','MutationObserver records DOM removal, not proof of React unmount callback.','Readback observations are capped; calls counted separately.','No raw exception messages, no authentication or mutation requests.']},null,2)+'\n');
console.log(JSON.stringify({summary,rows:rows.map(r=>({config:r.config,http:r.http,stages:r.stages,errors:r.errors,calls:r.trace?.calls,throws:r.trace?.throws,raf:r.trace?.raf,events:r.trace?.events.length,snapshots:r.snapshots.map(s=>({label:s.label,canvas:s.canvas.length}))}))}));
