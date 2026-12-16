import {mkdir,writeFile} from 'node:fs/promises';
import {htmlAssets,jsImports,mapRefs,mapSummary,sameOriginUrl,sha256} from './audit-lib.mjs';
const origin='https://patensify.com';
const entries=['/en/','/pt/','/es/','/en/pricing/','/en/blog/','/en/privacy/','/en/terms/','/en/data-deletion/','/en/instagram-vs-patensify/','/en/blog/who-engages-with-your-stories/','/robots.txt','/sitemap.xml'];
const queue=entries.map(path=>({url:origin+path,kind:path.endsWith('/')?'html':'metadata',via:'public route'}));
const seen=new Set(),records=[],edges=[];let halted=false;
const safePath=url=>new URL(url).pathname;
function enqueue(raw,base,kind,via){
 const u=sameOriginUrl(raw,base,origin);
 if(!u)return;
 edges.push({from:safePath(base),to:safePath(u),kind,via});
 if(!seen.has(u)&&!queue.some(q=>q.url===u))queue.push({url:u,kind,via});
}
async function readLimited(response,max=8_000_000){
 if(Number(response.headers.get('content-length'))>max)throw Error('size limit');
 if(!response.body)return Buffer.alloc(0);
 const reader=response.body.getReader();const parts=[];let size=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('size limit');parts.push(Buffer.from(value))}}finally{await reader.cancel()}
 return Buffer.concat(parts);
}
async function request(url){
 let current=url;
 for(let i=0;i<4;i++){
  const response=await fetch(current,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'RecoveryEvidenceAudit/1.0'}});
  if(response.status>=300&&response.status<400&&response.headers.has('location')){
   await response.body?.cancel();
   const next=sameOriginUrl(response.headers.get('location'),current,origin);if(!next)throw Error('redirect outside approved origin');current=next;continue;
  }
  return {response,current};
 }
 throw Error('redirect limit');
}
while(queue.length&&seen.size<100&&!halted){
 const item=queue.shift();if(seen.has(item.url))continue;seen.add(item.url);
 const rec={path:safePath(item.url),kind:item.kind,via:item.via};records.push(rec);
 try{
 const {response,current}=await request(item.url);rec.status=response.status;rec.finalPath=safePath(current);rec.contentType=response.headers.get('content-type');
 if([401,403,429].includes(response.status)){halted=true;rec.result='ACCESS_STOP';await response.body?.cancel();break}
 if(!response.ok){rec.result='HTTP_ERROR';await response.body?.cancel();continue}
 const bytes=await readLimited(response);const source=bytes.toString('utf8');rec.bytes=bytes.length;rec.sha256=sha256(bytes);
 if(item.kind==='map'){try{rec.map=mapSummary(source);rec.result='VALID_MAP'}catch{rec.result='NOT_VALID_MAP'}continue}
 rec.result='FETCHED';
 if(item.kind==='html'){
  for(const raw of htmlAssets(source)){const u=sameOriginUrl(raw,current,origin);if(!u)continue;enqueue(raw,current,/\.css$/i.test(safePath(u))?'css':'js','html asset')}
 }
 if(item.kind==='js'||item.kind==='css'){
  if(/text\/html/i.test(rec.contentType??'')){rec.result='HTML_FALLBACK';continue}
  if(item.kind==='js')for(const raw of jsImports(source))enqueue(raw,current,'js','static string import heuristic');
  for(const raw of mapRefs(source))if(raw.startsWith('data:')){try{const comma=raw.indexOf(',');const head=raw.slice(0,comma);const payload=raw.slice(comma+1);rec.inlineMap=mapSummary(head.includes(';base64')?Buffer.from(payload,'base64').toString():decodeURIComponent(payload))}catch{rec.inlineMap='INVALID'}}else enqueue(raw,current,'map','sourceMappingURL');
  for(const header of ['sourcemap','x-sourcemap']){const value=response.headers.get(header);if(value)enqueue(value,current,'map',header)}
  const sibling=new URL(current);sibling.pathname+='.map';enqueue(sibling.href,current,'map','standard sibling');
 }
 }catch(e){rec.result='FETCH_ERROR';rec.errorType=e?.cause?.code??e?.name??'Error';if(item.url===origin+'/en/')halted=true}
 await new Promise(resolve=>setTimeout(resolve,200));
}
const report={source:origin,generatedAt:new Date().toISOString(),method:'bounded public GET; static regex hints, not AST; same-origin only; stop on auth/rate-limit or initial network failure',status:'REVIEW_REQUIRED',halted,remaining:queue.length,records,edges,validMaps:records.filter(r=>r.result==='VALID_MAP'||typeof r.inlineMap==='object').length,limitations:['No raw bytes, source contents, URL queries or credentials are exported.','Map validation is structural, not proof of mapping accuracy.','No runtime imports or framework identity are established by regex alone.','A failed lookup does not prove absence.']};
await mkdir('evidence/generated',{recursive:true});await writeFile('evidence/generated/production-audit.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,records:records.length,validMaps:report.validMaps,halted}));
