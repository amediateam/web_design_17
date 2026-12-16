import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {hash,analyzeJS,analyzeCSS,historicalContexts,compareGraph} from './v2-analysis-lib.mjs';
const baseline=JSON.parse(await readFile('evidence/production-audit-v1.json','utf8'));
const origin='https://patensify.com';
const targets=baseline.records.filter(r=>r.status===200&&['js','css','html'].includes(r.kind));
const rows=[];let stop=null;
for(const target of targets){
 const row={path:target.path,kind:target.kind,baselineSha256:target.sha256};rows.push(row);
 if(!/^\/(?:[a-zA-Z0-9_.-]+\/)*(?:[a-zA-Z0-9_.-]+)?$/.test(target.path)||target.path.includes('..'))throw Error('unexpected path');
 try{
  const res=await fetch(origin+target.path,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'RecoveryEvidenceAudit/2.0'}});
  row.status=res.status;
  if(res.status!==200){await res.body?.cancel();if([401,403,429].includes(res.status)||res.status>=300&&res.status<400){stop={path:row.path,status:res.status};break}continue}
  const reader=res.body.getReader(),parts=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>4000000)throw Error('size limit');parts.push(Buffer.from(value))}}finally{await reader.cancel()}
  const bytes=Buffer.concat(parts),source=bytes.toString('utf8');
  row.bytes=bytes.length;row.sha256=hash(bytes);row.baselineMatch=row.sha256===target.sha256;
  if(row.kind==='html'){
   row.html={pageContextId:/\bid\s*=\s*["'](?:vike_pageContext|vite-plugin-ssr_pageContext)["']/i.test(source),moduleScript:/<script\b[^>]*\btype\s*=\s*["']module["']/i.test(source),nextMarker:/__NEXT_DATA__|\/_next\/static\//.test(source),rootId:/\bid\s*=\s*["'](?:root|app|page-view)["']/.test(source),h1Count:[...source.matchAll(/<h1(?:\s|>)/gi)].length};
  }else if(row.kind==='js'){if(/text\/html/i.test(res.headers.get('content-type')??'')){row.error='HTML_FALLBACK';continue}row.ast=analyzeJS(source,row.path)}
  else {row.css=analyzeCSS(source)}
 }catch(e){row.error=e?.cause?.code??e.name; if(row.status===undefined){stop={path:row.path,error:row.error};break}}
 await new Promise(r=>setTimeout(r,250));
}
const graph=compareGraph(baseline,rows);
const contexts=historicalContexts(baseline);
const js=rows.filter(r=>r.kind==='js'&&r.baselineMatch&&r.ast&&r.ast.parseDiagnostics.length===0);
const css=rows.filter(r=>r.kind==='css'&&r.baselineMatch&&r.css);
const markers=js.flatMap(r=>Object.entries(r.ast.markers).map(([marker,count])=>({path:r.path,marker,count})));
const coverage={planned:targets.length,attempted:rows.length,matched:rows.filter(r=>r.baselineMatch).length,matchedJS:js.length,matchedCSS:css.length,changed:rows.filter(r=>r.baselineMatch===false).map(r=>r.path),parseFailures:rows.filter(r=>r.ast?.parseDiagnostics.length||r.error).map(r=>r.path)};
const summary={status:'REVIEW_REQUIRED',coverage,stop,graph:{historicalHintCount:graph.historicalHintCount,eligibleHistoricalHints:graph.eligibleHistoricalHints,confirmed:graph.confirmed,unconfirmed:graph.unconfirmed.length,newPairs:graph.newPairs.length,edgeRecords:graph.edges.length,uniquePairs:graph.uniquePairs},contexts:{routes:contexts.length,distinctRouters:[...new Set(contexts.map(c=>c.router))].length},framework:{vite:markers.filter(x=>/vite-preload-event|identifier:__vite/.test(x.marker)),vike:markers.filter(x=>/framework-string:vike|page-context-id|identifier:pageContext|identifier:onRenderClient/.test(x.marker)),react:markers.filter(x=>/react-symbol:|framework-string:react|call:hydrateRoot|identifier:hydrateRoot/.test(x.marker)),htmlContext:rows.filter(r=>r.html?.pageContextId).map(r=>({path:r.path,baselineMatch:r.baselineMatch}))},css:css.map(r=>({path:r.path,rules:r.css.rules,decls:r.css.decls,customProperties:r.css.customProperties.length,media:r.css.media.length,fontFaces:r.css.fontFaces,keyframes:r.css.keyframes})),limitations:['No raw production code, CSS values, source strings, or original assets exported.','Matched hashes required for historical AST attribution; changed HTML is separate.','Export identifier digests are not original source-module identities. Component behavior and hydration execution require runtime testing.','CSS token names and values are hashed; type/count only, no design copying.']};
await mkdir('evidence/v2',{recursive:true});for(const [name,value] of Object.entries({resources:rows,graph,contexts,summary}))await writeFile('evidence/v2/'+name+'.json',JSON.stringify(value,null,2)+'\n');
console.log(JSON.stringify({...summary,framework:Object.fromEntries(Object.entries(summary.framework).map(([k,v])=>[k,v.length]))}));
