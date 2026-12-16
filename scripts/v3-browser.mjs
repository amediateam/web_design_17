import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {hash} from './v2-analysis-lib.mjs';
const require=createRequire('/tmp/patensify-playwright/package.json');
const {chromium}=require('playwright');
const summary=JSON.parse(await readFile('evidence/v3/summary.json','utf8'));
const origin='https://patensify.com', rows=[];
if(summary.stop){await writeFile('evidence/v3/browser.json',JSON.stringify({status:'SKIPPED_ACCESS_STOP',rows,stop:summary.stop},null,2)+'\n');process.exit(0)}
const browser=await chromium.launch({headless:true});
let stop=null;
async function observe(page){
 return page.evaluate(()=>{const box=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}};const root=[...document.querySelectorAll('body,body *')].slice(0,12000).filter(e=>Object.getOwnPropertyNames(e).some(k=>k.startsWith('__reactContainer$')));const context=document.getElementById('vike_pageContext')??document.getElementById('vite-plugin-ssr_pageContext');return {path:location.pathname,width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,scrollY:scrollY,h1:[...document.querySelectorAll('h1')].map(box),header:document.querySelector('header')?box(document.querySelector('header')):null,footer:document.querySelector('footer')?box(document.querySelector('footer')):null,reactContainerCount:root.length,pageContextPresent:!!context,links:document.querySelectorAll('a[href]').length,details:document.querySelectorAll('details').length,readyState:document.readyState,navEntries:performance.getEntriesByType('navigation').length,documentToken:window.__recoveryDocumentToken??null}});
}
try{
 for(const viewport of [{width:1440,height:900},{width:768,height:1024},{width:390,height:844}]){
  if(stop)break;
  const context=await browser.newContext({viewport,serviceWorkers:'block'});
  await context.addInitScript(()=>{Object.defineProperty(window,'__recoveryDocumentToken',{value:Math.random().toString(36).slice(2),configurable:false})});
  const page=await context.newPage(),errors=[],network={blocked:0,documents:0,scripts:0};
  await context.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(stop||u.origin!==origin||!['GET','HEAD'].includes(req.method())||/\/(?:oauth|auth|login|connect|api)(?:\/|$)/i.test(u.pathname)){network.blocked++;return route.abort()}return route.continue()});
  page.on('response',res=>{if(res.request().resourceType()==='document')network.documents++;if(res.request().resourceType()==='script')network.scripts++;if([401,403,429].includes(res.status())&&['document','script','stylesheet'].includes(res.request().resourceType()))stop={status:res.status(),path:new URL(res.url()).pathname}});
  page.on('pageerror',e=>errors.push({kind:e.name,digest:hash(e.message)}));
  const row={viewport,network,errors};rows.push(row);
  try{const res=await page.goto(origin+'/en/',{waitUntil:'domcontentloaded',timeout:25000});row.status=res?.status();if(stop||row.status!==200){row.result='ACCESS_OR_HTTP_STOP';continue}
  row.initial=await observe(page);await page.waitForTimeout(1000);row.settled=await observe(page);
  row.scroll=[];for(const fraction of [0.25,0.5,0.75,1]){if(stop)break;await page.evaluate(f=>window.scrollTo(0,Math.max(0,document.documentElement.scrollHeight-innerHeight)*f),fraction);await page.waitForTimeout(250);row.scroll.push({fraction,...await observe(page)})}
  if(!stop){const details=page.locator('details summary').first();if(await details.count()){const before=await details.evaluate(e=>e.parentElement.open);await details.click({timeout:3000});row.faq={before,after:await details.evaluate(e=>e.parentElement.open)};await details.click({timeout:3000})}else row.faq={status:'NO_NATIVE_DETAILS'}}
  if(!stop){const link=page.locator('a[href="/en/pricing/"],a[href="https://patensify.com/en/pricing/"]').first();if(await link.count()){const before=await observe(page);await link.click({timeout:5000});await page.waitForURL(u=>u.pathname==='/en/pricing/',{timeout:10000});await page.waitForTimeout(600);const after=await observe(page);row.navigation={from:before.path,to:after.path,sameDocument:before.documentToken===after.documentToken,after};}else row.navigation={status:'NO_MATCHING_LINK'}}
  row.result='OBSERVED';
  }catch(e){row.result='ERROR';row.error={kind:e.name,digest:hash(e.message)}}finally{await context.close()}
 }
}finally{await browser.close()}
for(const row of rows){const clean=x=>{if(x&&typeof x==='object'){delete x.documentToken;for(const v of Object.values(x))clean(v)}};clean(row)}
const report={status:'REVIEW_REQUIRED',rows,stop,limitations:['Third-party and mutation/auth/API traffic blocked; this is a restricted public observation, not unrestricted parity.','React container property is a runtime presence indicator, not exact hydrateRoot call timing.','No screenshots or private data collected.']};
await writeFile('evidence/v3/browser.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,rows:rows.map(r=>({viewport:r.viewport,result:r.result,status:r.status,react:r.settled?.reactContainerCount,faq:r.faq,navigation:r.navigation?.sameDocument,errors:r.errors.length})),stop}));
