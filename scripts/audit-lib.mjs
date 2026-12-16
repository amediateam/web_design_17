import {createHash} from 'node:crypto';
export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
export function attribute(tag,key){
 const m=tag.match(new RegExp('\\b'+key+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'));
 return m?.[1]??m?.[2]??m?.[3]??null;
}
export function htmlAssets(html){
 const out=[];
 for(const match of html.matchAll(/<(script|link)\b[^>]*>/gi)){
  const tag=match[0];const kind=match[1].toLowerCase();
  const value=kind==='script'?attribute(tag,'src'):attribute(tag,'href');
  const rel=attribute(tag,'rel')??'';
  if(value&&(kind==='script'||/\b(modulepreload|stylesheet)\b/i.test(rel)))out.push(value);
 }
 return [...new Set(out)];
}
export function jsImports(source){
 return [...new Set([...source.matchAll(/(?:\bimport\s*\(\s*|\bfrom\s*|\bimport\s*)(['"])([^'"\r\n]+)\1/g)].map(m=>m[2]).filter(s=>/^(?:\.{1,2}\/|\/|https?:\/\/)/.test(s)))];
}
export function mapRefs(source){
 return [...new Set([...source.matchAll(/(?:\/\/[#@]|\/\*[#@])\s*sourceMappingURL\s*=\s*([^\s*]+)/g)].map(m=>m[1]))];
}
export function sameOriginUrl(value,base,origin){
 try{const u=new URL(value,base);if(u.origin!==origin||u.username||u.password||u.protocol!=='https:')return null;u.hash='';return u.href}catch{return null}
}
export function mapSummary(value){
 const m=JSON.parse(value);if(m.version!==3)throw Error('not a v3 source map');
 if(Array.isArray(m.sections))return {format:'indexed',sections:m.sections.length};
 if(!Array.isArray(m.sources)||typeof m.mappings!=='string')throw Error('invalid source map');
 return {format:'flat',sources:m.sources.length,embeddedSources:Array.isArray(m.sourcesContent)?m.sourcesContent.filter(s=>typeof s==='string').length:0};
}
