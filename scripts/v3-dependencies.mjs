import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {hash} from './v2-analysis-lib.mjs';
import {validAsset,seeds,inspectJS,mediaWidths,htmlFingerprint,reachability} from './v3-lib.mjs';
const base=JSON.parse(await readFile('evidence/production-audit-v1.json','utf8'));
const graph=JSON.parse(await readFile('evidence/v2/graph.json','utf8'));
const contexts=JSON.parse(await readFile('evidence/v2/contexts.json','utf8'));
const origin='https://patensify.com',initial=seeds(graph),known=new Set(base.records.filter(r=>r.status===200).map(r=>r.path)),q=initial.map(path=>({path,depth:1})),queued=new Set(initial),rows=[],probes=[],edges=[...graph.edges];
let stop=null;
async function get(path,max=4000000){
 const res=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'RecoveryEvidenceAudit/3.0'}});
 if([401,403,429].includes(res.status)||(res.status>=300&&res.status<400)){stop={path,status:res.status};await res.body?.cancel();return {status:res.status}}
 if(res.status!==200){await res.body?.cancel();return {status:res.status}}
 const reader=res.body.getReader(),chunks=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>max)throw Error('size limit');chunks.push(Buffer.from(value))}}finally{await reader.cancel()}
 const bytes=Buffer.concat(chunks);return {status:res.status,bytes,contentType:res.headers.get('content-type')??''};
}
async function pause(){await new Promise(r=>setTimeout(r,250))}
while(q.length&&rows.length<220&&!stop){
 const item=q.shift();const row={...item};rows.push(row);
 try{const x=await get(item.path);row.status=x.status;if(x.bytes){row.sha256=hash(x.bytes);row.bytes=x.bytes.length;
 if(/text\/html/i.test(x.contentType)){row.result='HTML_FALLBACK'}
 else if(item.path.endsWith('.js')){const result=inspectJS(x.bytes.toString('utf8'),item.path);row.analysis=result;row.result=result.ast.parseDiagnostics.length?'PARSE_ERROR':'PARSED';
 if(row.result==='PARSED')for(const e of result.ast.edges){edges.push({from:item.path,...e});if(validAsset(e.target)&&!known.has(e.target)&&!queued.has(e.target)){queued.add(e.target);q.push({path:e.target,depth:item.depth+1})}}
 }else{row.media=mediaWidths(x.bytes.toString('utf8'));row.result='PARSED_CSS'}
 }}catch(e){row.error=e?.cause?.code??e.name;stop={path:item.path,error:row.error}}
 await pause();
}
const targeted=base.records.filter(r=>r.status===200&&(r.kind==='css'||r.path.endsWith('/chunk-DwnYu8HN.js')||r.path.endsWith('/chunk-BqROzT7W.js')||r.path.endsWith('/chunk-IZKR54zF.js')));
for(const target of targeted){if(stop)break;const row={path:target.path,baselineSha256:target.sha256};probes.push(row);try{const x=await get(row.path);row.status=x.status;if(x.bytes){row.sha256=hash(x.bytes);row.baselineMatch=row.sha256===target.sha256;if(row.baselineMatch){if(target.kind==='css')row.media=mediaWidths(x.bytes.toString('utf8'));else row.versions=inspectJS(x.bytes.toString('utf8'),row.path).versions}}}catch(e){row.error=e?.cause?.code??e.name;stop={path:row.path,error:row.error}}await pause()}
const html=[];for(let i=0;i<3&&!stop;i++){const row={sample:i+1,path:'/en/'};html.push(row);try{const x=await get(row.path);row.status=x.status;if(x.bytes)row.fingerprint=htmlFingerprint(x.bytes.toString('utf8'))}catch(e){row.error=e?.cause?.code??e.name;stop={path:row.path,error:row.error}}await pause()}
const roots=[...new Set(contexts.map(x=>x.router).filter(Boolean))];
const summary={status:'REVIEW_REQUIRED',initialTargets:initial.length,attempted:rows.length,initialAttempted:rows.filter(x=>x.depth===1).length,remaining:q.length,discoveredTransitive:queued.size-initial.length,httpStatus:Object.fromEntries([...new Set(rows.map(x=>String(x.status??'error')))].map(k=>[k,rows.filter(x=>String(x.status??'error')===k).length])),parsedJS:rows.filter(x=>x.result==='PARSED').length,parseErrors:rows.filter(x=>x.result==='PARSE_ERROR').length,htmlFallbacks:rows.filter(x=>x.result==='HTML_FALLBACK').length,newHashes:rows.filter(x=>x.sha256).length,edgeRecords:edges.length,uniquePairs:new Set(edges.filter(e=>e.target).map(e=>e.from+' -> '+e.target)).size,stop,probeCount:probes.length,htmlSamples:html.length,limitations:['Only AST-discovered same-origin JS/CSS targets; no new SourceMap probes.','Version properties are unattributed unless explicit package-version strings.','HTML drift normalization is prospective only, not proof of historical cause.','No original source bytes or context values exported.']};
await mkdir('evidence/v3',{recursive:true});for(const [name,value] of Object.entries({dependencies:rows,graph:{edges,reachability:reachability(edges,roots)},probes,html,summary}))await writeFile('evidence/v3/'+name+'.json',JSON.stringify(value,null,2)+'\n');
console.log(JSON.stringify(summary));
