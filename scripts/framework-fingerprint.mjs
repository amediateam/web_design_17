import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const report=JSON.parse(await readFile('evidence/production-audit-v1.json','utf8'));
const origin='https://patensify.com';
const paths=['/en/','/assets/entries/entry-client-routing.BDF5NE9J.js','/assets/entries/src_pages_en.BJ_THZcX.js'];
const patterns={vike:/\bvike\b|__VIKE|_vike/i,vitePluginSSR:/vite-plugin-ssr/i,vitePreload:/__vitePreload|__vite__mapDeps|vite:preloadError/,pageContext:/pageContext/,pageContextScript:/vike_pageContext|vite-plugin-ssr_pageContext/i,react:/react-dom|react\.production|react\.element|react\.transitional\.element/i,hydrateRoot:/hydrateRoot/,next:/__NEXT_DATA__|\/_next\/static\//,reactRouter:/react-router/i};
const records=[];let stopped=false;
for(const path of paths){
 const original=report.records.find(x=>x.path===path&&x.status===200);
 if(!original)throw Error('unapproved target');
 const row={path,baselineSha256:original.sha256};records.push(row);
 try{
  const response=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'RecoveryEvidenceAudit/1.1'}});
  row.status=response.status;
  if(response.status!==200){await response.body?.cancel();stopped=true;break}
  const reader=response.body.getReader();let size=0;const parts=[];
  try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>2000000)throw Error('size limit');parts.push(Buffer.from(value))}}finally{await reader.cancel()}
  const bytes=Buffer.concat(parts);row.sha256=createHash('sha256').update(bytes).digest('hex');row.baselineMatch=row.sha256===original.sha256;row.bytes=bytes.length;
  const source=bytes.toString('utf8');row.markers=Object.fromEntries(Object.entries(patterns).map(([key,re])=>[key,re.test(source)]));
 }catch(e){row.error=e?.cause?.code??e.name;stopped=true;break}
}
const match=records.filter(x=>x.baselineMatch);
const vike=match.some(x=>x.markers?.pageContextScript)&&match.some(x=>x.path.endsWith('.js')&&x.markers?.vike&&x.markers?.pageContext);
const vite=match.some(x=>x.markers?.vitePreload);
const react=match.some(x=>x.markers?.react||x.markers?.hydrateRoot);
const result={records,stopped,baselineMatched:match.length,vikeEvidence:vike,viteEvidence:vite,reactEvidence:react,status:vike?'VIKE_SIGNATURES_CONFIRMED_ON_MATCHED_RESOURCES':'INFERRED_HOLD',limitations:'Marker evidence, not exact version or source recovery; no raw body stored. Changed bytes are excluded from historical attribution.'};
await writeFile('evidence/framework-v11.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result));
