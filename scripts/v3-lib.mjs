import ts from 'typescript';
import postcss from 'postcss';
import {hash,analyzeJS} from './v2-analysis-lib.mjs';
export const validAsset=p=>typeof p==='string'&&/^\/assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_.-]+\.(?:js|css)$/.test(p)&&!p.includes('..');
export function seeds(graph){return [...new Set(graph.edges.filter(e=>e.targetStatus==='OUTSIDE_INVENTORY'&&validAsset(e.target)).map(e=>e.target))]}
export function versions(source,path){
 const ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS),out=[];
 const semver=/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;
 const lit=n=>n&&ts.isStringLiteralLike(n)?n.text:null;
 const name=n=>n&&(ts.isIdentifier(n)||ts.isStringLiteralLike(n))?n.text:null;
 function add(kind,value,node,framework=null){out.push({kind,value,framework,offset:node.getStart(ast)})}
 function visit(n){
  if(ts.isStringLiteralLike(n)){const m=n.text.match(/^(react(?:-dom)?|vike|vite)@(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/i);if(m)add('explicit-package-version',m[2],n,m[1].toLowerCase())}
  if(ts.isPropertyAssignment(n)&&name(n.name)==='version'&&semver.test(lit(n.initializer)??''))add('version-property-unattributed',lit(n.initializer),n);
  if(ts.isBinaryExpression(n)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken&&ts.isPropertyAccessExpression(n.left)&&n.left.name.text==='version'&&semver.test(lit(n.right)??''))add('version-assignment-unattributed',lit(n.right),n);
  ts.forEachChild(n,visit);
 }visit(ast);return out;
}
export function mediaWidths(source){
 const root=postcss.parse(source),rows=[];
 root.walkAtRules('media',a=>{const s=a.params,features=[];for(const m of s.matchAll(/\b(min-width|max-width|width)\s*:\s*(\d+(?:\.\d+)?)(px|rem|em)\b/gi))features.push({syntax:'colon',feature:m[1],value:Number(m[2]),unit:m[3]});
 for(const m of s.matchAll(/\bwidth\s*(<=|>=|<|>|=)\s*(\d+(?:\.\d+)?)(px|rem|em)\b/gi))features.push({syntax:'range',feature:'width',op:m[1],value:Number(m[2]),unit:m[3]});
 for(const m of s.matchAll(/(\d+(?:\.\d+)?)(px|rem|em)\s*(<=|>=|<|>|=)\s*width\b/gi))features.push({syntax:'range-reverse',feature:'width',op:m[3],value:Number(m[1]),unit:m[2]});
 rows.push({digest:hash(s),features,hasWidthWord:/\bwidth\b/i.test(s)});
 });return rows;
}
export function htmlFingerprint(source){
 const scripts=[...source.matchAll(/<script\b[^>]*\bid\s*=\s*["'](?:vike_pageContext|vite-plugin-ssr_pageContext)["'][^>]*>([\s\S]*?)<\/script>/gi)];
 const context=scripts.map(m=>{try{const obj=JSON.parse(m[1]);return {parse:'JSON',keyDigests:Object.keys(obj).map(hash).sort(),valueDigest:hash(m[1])}}catch{return {parse:'OTHER',valueDigest:hash(m[1])}}});
 const withoutContext=source.replace(/(<script\b[^>]*\bid\s*=\s*["'](?:vike_pageContext|vite-plugin-ssr_pageContext)["'][^>]*>)[\s\S]*?(<\/script>)/gi,'$1[context]$2');
 return {sha256:hash(source),withoutContext:hash(withoutContext),withoutContextOrNonce:hash(withoutContext.replace(/\bnonce\s*=\s*["'][^"']*["']/gi,'nonce="[redacted]"')),context};
}
export function reachability(edges,roots){const map=new Map();for(const e of edges){if(!e.target)continue;if(!map.has(e.from))map.set(e.from,new Set());map.get(e.from).add(e.target)}return roots.map(root=>{const seen=new Set([root]),q=[root];while(q.length){for(const x of map.get(q.shift())??[]){if(!seen.has(x)){seen.add(x);q.push(x)}}}return {root,reachable:[...seen].filter(x=>x!==root).sort()}})}
export function inspectJS(source,path){return {ast:analyzeJS(source,path),versions:versions(source,path)}}
