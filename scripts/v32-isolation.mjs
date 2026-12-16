import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import ts from 'typescript';
import {hash} from './v2-analysis-lib.mjs';
const {chromium}=createRequire('/tmp/patensify-playwright/package.json')('playwright');
const origin='https://patensify.com',chunk='/assets/chunks/chunk-CoDiWo7h.js',expected='3e5dbd627b4cbcf98cf162bbb43df32ab452ace4c804634c6518f66882cac918';
const browser=await chromium.launch({headless:true});let stop=null;const trials=[],menus=[],attribution=[];let chunkProbe=null;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const pathOf=url=>{try{return new URL(url).pathname}catch{return null}};
function error(e){const s=String(e.message??'');return {name:e.name,digest:hash(s),category:/intercepts pointer events/i.test(s)?'POINTER_INTERCEPTION':/not visible/i.test(s)?'NOT_VISIBLE':/not stable/i.test(s)?'NOT_STABLE':/not enabled/i.test(s)?'NOT_ENABLED':/timeout/i.test(s)?'TIMEOUT':'OTHER',frames:String(e.stack??'').split('\n').flatMap(l=>{const m=l.match(/https:\/\/patensify\.com(\/assets\/[A-Za-z0-9_./-]+\.js):(\d+):(\d+)/);return m?[{path:m[1],line:+m[2],column:+m[3]}]:[]}).slice(0,8)}}
function analyzeChunk(bytes){
 const sha256=hash(bytes);const result={path:chunk,sha256,baselineMatch:sha256===expected,bytes:bytes.length,frames:[]};if(!result.baselineMatch)return result;
 const ast=ts.createSourceFile('chunk.js',bytes.toString('utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const allow=new Set(['arc','arcTo','ellipse','roundRect','createRadialGradient','drawImage','getImageData','putImageData','setTransform','scale','rotate','translate','requestAnimationFrame','cancelAnimationFrame','getBoundingClientRect','beginPath','fill','stroke','clearRect']);
 for(const column of [6152,11238]){let offset;try{offset=ast.getPositionOfLineAndCharacter(0,column-1)}catch{continue}const hits=[];function visit(n){if(n.getStart(ast)<=offset&&offset<n.end){if(ts.isCallExpression(n)){const e=n.expression;const name=ts.isPropertyAccessExpression(e)?e.name.text:ts.isIdentifier(e)?e.text:null;hits.push({start:n.getStart(ast),end:n.end,callee:allow.has(name)?name:null,calleeDigest:name?hash(name):null,argumentCount:n.arguments.length})}ts.forEachChild(n,visit)}}visit(ast);result.frames.push({line:1,column,callAncestors:hits})}
 return result;
}
async function context(viewport,record,instrument=false){
 const c=await browser.newContext({viewport,serviceWorkers:'block'});record.errors=[];record.network={documents:0,blocked:0};record.phase='load';
 await c.addInitScript(({instrument})=>{Object.defineProperty(window,'__v32Token',{value:Math.random().toString(36).slice(2)});window.__v32Throws=[];window.__v32Clicks=[];
 document.addEventListener('click',e=>{const t=e.target instanceof Element?e.target:null;const a=t?.closest('a');window.__v32Clicks.push({tag:t?.tagName??null,pricing:!!a&&new URL(a.href,location.href).pathname==='/en/pricing/',trusted:e.isTrusted});},true);
 if(instrument){for(const name of ['arc','arcTo','ellipse','roundRect','createRadialGradient','drawImage','getImageData','putImageData']){const proto=window.CanvasRenderingContext2D?.prototype;const d=proto&&Object.getOwnPropertyDescriptor(proto,name);if(!d||typeof d.value!=='function')continue;const original=d.value;Object.defineProperty(proto,name,{...d,value:function(...args){try{return Reflect.apply(original,this,args)}catch(e){if(window.__v32Throws.length<30){window.__v32Throws.push({operation:name,name:e.name,numericArgs:args.map(a=>typeof a==='number'?(Number.isFinite(a)?a:String(a)):null),canvas:{width:this.canvas?.width,height:this.canvas?.height},stack:String(e.stack??'').split('\n').flatMap(l=>{const m=l.match(/https:\/\/patensify\.com(\/assets\/[A-Za-z0-9_./-]+\.js):(\d+):(\d+)/);return m?[{path:m[1],line:+m[2],column:+m[3]}]:[]}).slice(0,8)})}throw e}}})}}
 },{instrument});
 await c.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(stop||u.origin!==origin||!['GET','HEAD'].includes(req.method())||/\/(?:oauth|auth|login|connect|api)(?:\/|$)/i.test(u.pathname)){record.network.blocked++;return route.abort()}return route.continue()});
 const page=await c.newPage();page.on('pageerror',e=>record.errors.push({phase:record.phase,...error(e)}));let probePromise=null;
 page.on('response',res=>{const type=res.request().resourceType();if(type==='document')record.network.documents++;if([401,403,429].includes(res.status())&&['document','script','stylesheet'].includes(type))stop={status:res.status(),path:pathOf(res.url())};if(!chunkProbe&&!probePromise&&pathOf(res.url())===chunk&&res.status()===200){probePromise=res.body().then(bytes=>{if(bytes.length<=500000)chunkProbe=analyzeChunk(bytes)}).catch(()=>{})}});
 return {c,page,finish:async()=>{try{record.instrumentation=await page.evaluate(()=>({throws:window.__v32Throws??[],clicks:window.__v32Clicks??[]}))}catch{}if(probePromise)await probePromise;await c.close()}};
}
const links=page=>page.locator('a[href="/en/pricing/"],a[href="https://patensify.com/en/pricing/"]');
async function snapshot(page){return page.evaluate(()=>({path:location.pathname,token:window.__v32Token,nav:performance.getEntriesByType('navigation').length,scrollY:Math.round(scrollY),h1Count:document.querySelectorAll('h1').length}))}
async function geometry(loc){return loc.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),x=r.x+r.width/2,y=r.y+r.height/2,inViewport=x>=0&&x<innerWidth&&y>=0&&y<innerHeight,hit=inViewport?document.elementFromPoint(x,y):null;return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},inHeader:!!e.closest('header'),inFooter:!!e.closest('footer'),inNav:!!e.closest('nav'),display:s.display,visibility:s.visibility,pointerEvents:s.pointerEvents,opacity:s.opacity,inViewport,centerHit:hit?{tag:hit.tagName,selfOrDescendant:e===hit||e.contains(hit),inHeader:!!hit.closest('header'),inFooter:!!hit.closest('footer'),pointerEvents:getComputedStyle(hit).pointerEvents}:null}})}
async function stage(record,name,fn){record.phase=name;const start=Date.now();try{const value=await fn();record.stages[name]={status:'PASS',ms:Date.now()-start,...(value===undefined?{}:{value})};return true}catch(e){record.stages[name]={status:'ERROR',ms:Date.now()-start,error:error(e)};return false}}
async function open(page,record){return stage(record,'load',async()=>{const res=await page.goto(origin+'/en/',{waitUntil:'domcontentloaded',timeout:20000});record.http=res?.status();if(record.http!==200||stop)throw Error('HTTP or access stop');await sleep(900);return snapshot(page)})}
async function navigate(page,record,loc){
 record.visible=await loc.isVisible();record.beforeGeometry=await geometry(loc);
 const ready=await stage(record,'trial',()=>loc.click({trial:true,timeout:2500}));record.afterTrialGeometry=await geometry(loc).catch(()=>null);
 if(!ready||stop)return;
 const before=await snapshot(page);
 if(!await stage(record,'click',()=>loc.click({timeout:3500})))return;
 record.immediate=await snapshot(page);
 if(!await stage(record,'url',()=>page.waitForURL(u=>u.pathname==='/en/pricing/',{timeout:6000})))return;
 await sleep(500);const after=await snapshot(page);record.forward={path:after.path,sameDocument:before.token===after.token,nav:after.nav,h1Count:after.h1Count};
 if(!await stage(record,'back',()=>page.goBack({waitUntil:'domcontentloaded',timeout:7000}).then(()=>undefined)))return;
 if(!await stage(record,'backUrl',()=>page.waitForURL(u=>u.pathname==='/en/',{timeout:6000})))return;
 await sleep(400);const back=await snapshot(page);record.returned={path:back.path,sameDocument:before.token===back.token,nav:back.nav,h1Count:back.h1Count};
}
async function linkTrial(viewport,index,instrument=false,group='link'){
 const record={group,viewport,index,instrument,stages:{}};trials.push(record);const {page,finish}=await context(viewport,record,instrument);
 try{if(!await open(page,record)||stop)return;const l=links(page);record.linkCount=await l.count();if(index>=record.linkCount){record.result='LINK_NOT_FOUND';return}await navigate(page,record,l.nth(index));}catch(e){record.unhandled=error(e)}finally{await finish()}
}
async function menuTrial(viewport){
 const record={viewport,stages:{}};menus.push(record);const {page,finish}=await context(viewport,record);
 try{if(!await open(page,record)||stop)return;const loc=page.locator('header button, header [role="button"]');const list=[];for(let i=0;i<await loc.count();i++){const l=loc.nth(i);const meta=await l.evaluate(e=>{const label=[e.getAttribute('aria-label'),e.getAttribute('title'),e.textContent].filter(Boolean).join(' ');return {menuLabel:/\b(menu|navigation)\b/i.test(label),expanded:e.getAttribute('aria-expanded'),controls:!!e.getAttribute('aria-controls'),hasPopup:e.getAttribute('aria-haspopup'),svg:!!e.querySelector('svg')}});list.push({...meta,visible:await l.isVisible()})}record.candidates=list;
 const idx=list.findIndex(x=>x.visible&&x.menuLabel);if(idx<0){record.result='HOLD_NO_LABELED_MENU';return}record.menuIndex=idx;const m=loc.nth(idx);const read=()=>m.evaluate(e=>({expanded:e.getAttribute('aria-expanded'),controls:!!e.getAttribute('aria-controls')}));const before=await read();record.before=before;record.beforeLinks=await links(page).count();
 if(!await stage(record,'menuOpen',()=>m.click({timeout:3500})))return;await sleep(350);record.after=await read().catch(()=>null);const l=links(page);record.afterLinks=await l.count();record.visibleLinks=[];for(let i=0;i<await l.count();i++)if(await l.nth(i).isVisible())record.visibleLinks.push(i);
 const header=page.locator('header').locator('a[href="/en/pricing/"],a[href="https://patensify.com/en/pricing/"]');for(let i=0;i<await header.count();i++){if(await header.nth(i).isVisible()){record.menuLinkIndex=i;await navigate(page,record,header.nth(i));break}}
 record.result='OBSERVED';
 }catch(e){record.unhandled=error(e)}finally{await finish()}
}
try{
 for(const viewport of [{width:768,height:1024},{width:390,height:844}]){for(let i=0;i<3&&!stop;i++)await linkTrial(viewport,i);if(!stop)await menuTrial(viewport)}
 for(let i=0;i<2&&!stop;i++)await linkTrial({width:1440,height:900},0,true,'exception-instrumented');
}finally{await browser.close()}
function strip(x){if(x&&typeof x==='object'){delete x.token;for(const v of Object.values(x))strip(v)}}strip(trials);strip(menus);
const result={status:'REVIEW_REQUIRED',trials,menus,chunkProbe,stop,limitations:['Fresh context per link, no force click; trial may scroll element into view.','Only explicitly labeled menu controls exercised.','Canvas wrappers observe and rethrow exceptions unchanged; instrumentation may affect timing.','AST stack match only if original chunk SHA-256 matches.','No raw source, error message or private data retained.']};
await mkdir('evidence/v32',{recursive:true});await writeFile('evidence/v32/isolation.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({trials:trials.map(r=>({group:r.group,viewport:r.viewport,index:r.index,visible:r.visible,stages:Object.fromEntries(Object.entries(r.stages).map(([k,v])=>[k,v.status==='PASS'?'PASS':v.error?.category??'ERROR'])),forward:r.forward,returned:r.returned,errors:r.errors,throws:r.instrumentation?.throws})),menus:menus.map(r=>({viewport:r.viewport,result:r.result,before:r.before,after:r.after,visibleLinks:r.visibleLinks,stages:Object.fromEntries(Object.entries(r.stages).map(([k,v])=>[k,v.status]))})),chunkProbe,stop}));
