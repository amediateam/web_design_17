import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import ts from 'typescript';
import {hash} from './v2-analysis-lib.mjs';
const {chromium}=createRequire('/tmp/patensify-playwright/package.json')('playwright');
const origin='https://patensify.com',chunk='/assets/chunks/chunk-CoDiWo7h.js',expected='3e5dbd627b4cbcf98cf162bbb43df32ab452ace4c804634c6518f66882cac918';
const browser=await chromium.launch({headless:true}),rows=[];let stop=null;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function err(e){return {name:e.name,digest:hash(String(e.message??'')),frames:String(e.stack??'').split('\n').flatMap(l=>{const m=l.match(/https:\/\/patensify\.com(\/assets\/[A-Za-z0-9_./-]+\.js):(\d+):(\d+)/);return m?[{path:m[1],line:+m[2],column:+m[3]}]:[]}).slice(0,8)}}
const configs=[...([1000,1000,2500].flatMap((dwell,i)=>[false,true].map(instrument=>({dwell,instrument,resize:false,backDwell:100,replicate:i+1})))),...([1000,1000].flatMap((dwell,i)=>[false,true].map(instrument=>({dwell,instrument,resize:true,backDwell:0,replicate:i+1}))))];
let astProbe=null;
function inspectChunk(bytes){
 const a=ts.createSourceFile('chunk.js',bytes.toString('utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const frames=[6152,11238].map(column=>{const offset=a.getPositionOfLineAndCharacter(0,column-1);const nodes=[];function visit(n){if(n.getStart(a)<=offset&&offset<n.end){if(ts.isCallExpression(n)||ts.isFunctionLike(n))nodes.push({kind:ts.SyntaxKind[n.kind],start:n.getStart(a),end:n.end,arity:ts.isCallExpression(n)?n.arguments.length:n.parameters.length,callee:ts.isCallExpression(n)&&ts.isPropertyAccessExpression(n.expression)&&['getImageData','requestAnimationFrame','cancelAnimationFrame'].includes(n.expression.name.text)?n.expression.name.text:null});ts.forEachChild(n,visit)}}visit(a);return {column,nodes}});
 return {sha256:hash(bytes),bytes:bytes.length,frames,diagnostics:a.parseDiagnostics.length};
}
async function run(config){
 const row={config,stages:{},errors:[],chunkHashes:[],snapshots:[],network:{blocked:0,documents:0}};rows.push(row);
 const ctx=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
 let phase='load';const pending=[];
 if(config.instrument)await ctx.addInitScript(()=>{
 const trace={events:[],readbacks:[],throws:[],dropped:0,counts:{schedule:0,fire:0,cancel:0,read:0,mutation:0}};Object.defineProperty(window,'__canvasAudit',{value:trace});
 const ids=new WeakMap(),functions=new WeakMap(),active=[],pending=new Map();let next=1,nextFn=1,nextJob=1,seq=0,epoch=0,lastRoute=location.pathname;
 const id=e=>{if(!ids.has(e))ids.set(e,next++);return ids.get(e)};
 const fnId=e=>{if(!functions.has(e))functions.set(e,nextFn++);return functions.get(e)};
 const now=()=>Math.round(performance.now()*100)/100;
 const stack=()=>String(new Error().stack??'').split('\n').flatMap(l=>{const m=l.match(/https:\/\/patensify\.com(\/assets\/[A-Za-z0-9_./-]+\.js):(\d+):(\d+)/);return m?[{path:m[1],line:+m[2],column:+m[3]}]:[]}).slice(0,6);
 const route=()=>{const p=location.pathname;if(p!==lastRoute){const old=lastRoute;lastRoute=p;epoch++;push({kind:'route',from:old,to:p})}return p};
 function push(x){const e={seq:++seq,t:now(),route:location.pathname,epoch,activeJob:active.at(-1)?.job??null,...x};if(trace.events.length<12000)trace.events.push(e);else trace.dropped++;return e}
 const record=x=>{route();return push(x)};
 const state=e=>({id:id(e),w:e.width,h:e.height,connected:e instanceof HTMLCanvasElement?e.isConnected:null});
 for(const ctor of [window.HTMLCanvasElement,window.OffscreenCanvas].filter(Boolean)){
  for(const prop of ['width','height']){const d=Object.getOwnPropertyDescriptor(ctor.prototype,prop);if(!d?.set||!d.get||!d.configurable)continue;
   Object.defineProperty(ctor.prototype,prop,{...d,set:function(value){const before=state(this);const ret=Reflect.apply(d.set,this,[value]);trace.counts.mutation++;record({kind:'dimension',property:prop,before,after:state(this),stack:stack()});return ret}});
  }
 }
 // setAttribute path for canvas dimensions, including detached HTMLCanvasElement.
 const setAttr=Element.prototype.setAttribute;
 Element.prototype.setAttribute=function(name,value){if(!(this instanceof HTMLCanvasElement)||!['width','height'].includes(String(name).toLowerCase()))return Reflect.apply(setAttr,this,[name,value]);const before=state(this);const ret=Reflect.apply(setAttr,this,[name,value]);trace.counts.mutation++;record({kind:'attribute-set',property:String(name).toLowerCase(),before,after:state(this),stack:stack()});return ret};
 const obs=new MutationObserver(records=>{for(const r of records){if(r.type==='attributes'&&r.target instanceof HTMLCanvasElement)record({kind:'dom-attribute-observed',property:r.attributeName,canvas:state(r.target)});else if(r.type==='childList')for(const [kind,nodes] of [['dom-added',r.addedNodes],['dom-removed',r.removedNodes]])for(const n of nodes){if(n.nodeType!==1)continue;for(const e of (n instanceof HTMLCanvasElement?[n]:[...n.querySelectorAll('canvas')]))record({kind,canvas:state(e)})}}});
 obs.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['width','height']});
 for(const name of ['pushState','replaceState']){const old=history[name];history[name]=function(...args){const before=location.pathname;const ret=Reflect.apply(old,this,args);route();record({kind:'history',method:name,from:before,to:location.pathname});return ret}}
 window.addEventListener('popstate',()=>record({kind:'popstate'}));
 window.addEventListener('resize',()=>record({kind:'viewport-resize',w:innerWidth,h:innerHeight}),{passive:true});
 for(const ctor of [window.CanvasRenderingContext2D,window.OffscreenCanvasRenderingContext2D].filter(Boolean)){
  const d=Object.getOwnPropertyDescriptor(ctor.prototype,'getImageData');if(!d?.value)continue;const native=d.value;
  Object.defineProperty(ctor.prototype,'getImageData',{...d,value:function(...args){
   trace.counts.read++;const job=active.at(-1);const e=record({kind:'readback',canvas:state(this.canvas),args:args.slice(0,4).map(x=>typeof x==='number'?(Number.isFinite(x)?x:String(x)):null),job:job?.job??null,fn:job?.fn??null,scheduleEpoch:job?.epoch??null,stack:stack()});
   if(trace.readbacks.length<1000)trace.readbacks.push(e);else trace.dropped++;
   try{return Reflect.apply(native,this,args)}catch(err){const failure=record({kind:'throw',readSeq:e.seq,canvas:e.canvas,args:e.args,job:e.job,fn:e.fn,scheduleEpoch:e.scheduleEpoch,name:err.name,stack:e.stack});trace.throws.push(failure);throw err}
  }});
 }
 const request=window.requestAnimationFrame,cancel=window.cancelAnimationFrame;
 window.requestAnimationFrame=function(fn){if(typeof fn!=='function')return Reflect.apply(request,this,[fn]);route();const j={job:nextJob++,fn:fnId(fn),parent:active.at(-1)?.job??null,epoch,route:location.pathname};const callback=function(t){pending.delete(j.handle);trace.counts.fire++;record({kind:'fire',job:j.job,fn:j.fn,parent:j.parent,scheduleEpoch:j.epoch,scheduleRoute:j.route});active.push(j);try{return Reflect.apply(fn,this,[t])}finally{active.pop();record({kind:'exit',job:j.job})}};j.handle=Reflect.apply(request,this,[callback]);pending.set(j.handle,j);trace.counts.schedule++;record({kind:'schedule',job:j.job,fn:j.fn,parent:j.parent,handle:j.handle,stack:stack()});return j.handle};
 window.cancelAnimationFrame=function(handle){const j=pending.get(handle);pending.delete(handle);trace.counts.cancel++;record({kind:'cancel',handle,job:j?.job??null,stack:stack()});return Reflect.apply(cancel,this,[handle])};
 
 });
 const page=await ctx.newPage();
 await ctx.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(stop||u.origin!==origin||!['GET','HEAD'].includes(req.method())||/\/(?:oauth|auth|login|connect|api)(?:\/|$)/i.test(u.pathname)){row.network.blocked++;return route.abort()}return route.continue()});
 page.on('response',res=>{const type=res.request().resourceType(),path=new URL(res.url()).pathname;if(type==='document')row.network.documents++;if([401,403,429].includes(res.status())&&['document','script','stylesheet'].includes(type))stop={status:res.status(),path};if(path===chunk&&res.status()===200)pending.push(res.body().then(b=>{const matched=hash(b)===expected;row.chunkHashes.push({sha256:hash(b),bytes:b.length,baselineMatch:matched});if(matched&&!astProbe)astProbe=inspectChunk(b)}).catch(()=>{}))});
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
const chains=[];
for(const [trial,row] of rows.entries())for(const f of row.trace?.throws??[]){
 const events=row.trace.events;const schedule=events.find(e=>e.kind==='schedule'&&e.job===f.job),fire=events.find(e=>e.kind==='fire'&&e.job===f.job);
 const mutations=events.filter(e=>['dimension','attribute-set'].includes(e.kind)&&e.after.id===f.canvas.id&&e.seq<f.seq);
 const lastWidth=mutations.filter(e=>e.property==='width').at(-1)??null,lastHeight=mutations.filter(e=>e.property==='height').at(-1)??null;
 const boundary=events.filter(e=>e.kind==='route'&&e.seq<f.seq).at(-1)??null;
 const matched=row.chunkHashes.some(h=>h.baselineMatch)&&row.errors.some(e=>e.name==='IndexSizeError'&&e.digest==='33a05e5f1c272e6cf5ca65c626fd34cc171028636c535ba6f6189fef8cfb8b3b');
 chains.push({trial,matched,throw:f,schedule:schedule??null,fire:fire??null,lastWidth,lastHeight,boundary,parent:schedule?.parent?events.find(e=>e.kind==='schedule'&&e.job===schedule.parent)??null:null,complete:!!(matched&&schedule&&fire&&lastWidth&&lastHeight&&boundary&&row.trace.dropped===0)});
}
const summary={planned:configs.length,attempted:rows.length,http200:rows.filter(r=>r.http===200).length,completed:rows.filter(r=>r.stages.return?.status==='PASS').length,matchedChunks:rows.filter(r=>r.chunkHashes.some(x=>x.baselineMatch)).length,controls:rows.filter(r=>!r.config.instrument).length,instrumented:rows.filter(r=>r.config.instrument).length,controlErrors:rows.filter(r=>!r.config.instrument).flatMap(r=>r.errors).filter(e=>e.name==='IndexSizeError').length,instrumentedErrors:rows.filter(r=>r.config.instrument).flatMap(r=>r.errors).filter(e=>e.name==='IndexSizeError').length,throws:chains.length,completeChains:chains.filter(c=>c.complete).length,events:rows.reduce((n,r)=>n+(r.trace?.events.length??0),0),dropped:rows.reduce((n,r)=>n+(r.trace?.dropped??0),0),stop};
await mkdir('evidence/v35',{recursive:true});await writeFile('evidence/v35/ownership.json',JSON.stringify({summary,rows,chains,astProbe,limitations:['Observer epoch is route transition counter, not original React generation.','Callback identity is observed function/job identity, not React component ownership.','Setter observations record successful writes; DOM mutation delivery asynchronous.','Wrappers may alter timing. No original bytes retained, no exceptions suppressed.']},null,2)+'\n');console.log(JSON.stringify({summary,chains,astProbe,rows:rows.map(r=>({config:r.config,errors:r.errors,counts:r.trace?.counts,stages:r.stages}))}));
