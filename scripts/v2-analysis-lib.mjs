import ts from 'typescript';
import postcss from 'postcss';
import {createHash} from 'node:crypto';
export const hash=s=>createHash('sha256').update(s).digest('hex');
const origin='https://patensify.com';
const knownNames=new Set(['hydrateRoot','createRoot','createElement','jsx','jsxs','useState','useEffect','useRef','useMemo','useCallback','useLayoutEffect','useContext','pageContext','onRenderClient','onRenderHtml','clientRouting','navigate','prefetch','React','react','react-dom','vike','vite','version','__vitePreload','__vite__mapDeps']);
export function resolveTarget(spec,path){
 try{const url=new URL(spec,origin+path);return url.origin===origin&&!url.search&&!url.hash&&!url.username&&!url.password&&/^\/assets\/[a-zA-Z0-9_./-]+\.(js|css)$/.test(url.pathname)?url.pathname:null}catch{return null}
}
export function analyzeJS(source,path){
 const ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const edges=[],markers={},stats={functions:0,classes:0,jsxNodes:0,callExpressions:0,exportDeclarations:0,exportAssignments:0,exportSpecifiers:0,importDeclarations:0,dynamicLiteral:0,dynamicComputed:0,topLevelStatements:ast.statements.length};
 const exportBindings=[];
 const mark=k=>{markers[k]=(markers[k]??0)+1};
 const literal=n=>n&&ts.isStringLiteralLike(n)?n.text:null;
 const add=(kind,spec,n)=>{const target=spec===null?null:resolveTarget(spec,path);edges.push({kind,target,classification:spec===null?'COMPUTED':target?'SAME_ORIGIN_ASSET':'OTHER',offset:n.getStart(ast)})};
 const idName=n=>ts.isIdentifier(n)?n.text:ts.isPropertyAccessExpression(n)?n.name.text:ts.isElementAccessExpression(n)?literal(n.argumentExpression):null;
 function visit(n){
  if(ts.isImportDeclaration(n)){stats.importDeclarations++;add('static-import',literal(n.moduleSpecifier),n)}
  if(ts.isExportDeclaration(n)){stats.exportDeclarations++;if(n.moduleSpecifier)add('re-export',literal(n.moduleSpecifier),n);if(n.exportClause&&ts.isNamedExports(n.exportClause)){stats.exportSpecifiers+=n.exportClause.elements.length;for(const e of n.exportClause.elements)exportBindings.push({publicNameDigest:hash(e.name.text),localNameDigest:hash((e.propertyName??e.name).text),knownName:knownNames.has(e.name.text)?e.name.text:null})}}
  if(ts.isExportAssignment(n))stats.exportAssignments++;
  if(ts.isFunctionLike(n))stats.functions++;
  if(ts.isClassDeclaration(n)||ts.isClassExpression(n))stats.classes++;
  if(ts.isJsxElement(n)||ts.isJsxSelfClosingElement(n)||ts.isJsxFragment(n))stats.jsxNodes++;
  if(ts.isCallExpression(n)){
   stats.callExpressions++;
   if(n.expression.kind===ts.SyntaxKind.ImportKeyword){const s=literal(n.arguments[0]);stats[s===null?'dynamicComputed':'dynamicLiteral']++;add('dynamic-import',s,n)}
   const name=idName(n.expression);if(knownNames.has(name))mark('call:'+name);
  }
  if(ts.isIdentifier(n)&&knownNames.has(n.text))mark('identifier:'+n.text);
  if(ts.isStringLiteralLike(n)){
   const s=n.text;
   if(/^(react\.element|react\.transitional\.element|react\.fragment|react\.portal)$/.test(s))mark('react-symbol:'+s);
   if(/^(vike|vite|react|react-dom)(?:[/@]|$)/i.test(s))mark('framework-string:'+s.split(/[/@]/)[0].toLowerCase());
   if(/^(?:vike_pageContext|vite-plugin-ssr_pageContext)$/.test(s))mark('page-context-id');
   if(s==='vite:preloadError')mark('vite-preload-event');
  }
  ts.forEachChild(n,visit);
 }
 visit(ast);
 return {parseDiagnostics:ast.parseDiagnostics.map(d=>({code:d.code,start:d.start??null,length:d.length??null})),stats,markers,edges,exportBindings};
}
export function analyzeCSS(source){
 const root=postcss.parse(source),properties=new Map(),custom=new Map(),media=new Map(),families=new Set();let rules=0,decls=0,fonts=0,keyframes=0;
 root.walkRules(()=>rules++);
 root.walkDecls(d=>{decls++;const key=d.prop.toLowerCase();properties.set(key,(properties.get(key)??0)+1);if(d.prop.startsWith('--')){const nameDigest=hash(d.prop);const item=custom.get(nameDigest)??{nameDigest,declarations:0,valueDigests:new Set(),valueTypes:new Set()};item.declarations++;item.valueDigests.add(hash(d.value.trim()));item.valueTypes.add(/^#(?:[0-9a-f]{3,8})$/i.test(d.value.trim())?'hex-color':/^-?\d*\.?\d+(px|rem|em|vh|vw|%)$/.test(d.value.trim())?'dimension':/^(rgb|hsl|oklch|color)\(/i.test(d.value.trim())?'color-function':/^var\(/.test(d.value.trim())?'reference':'other');custom.set(nameDigest,item)}if(key==='font-family')families.add(hash(d.value.trim()))});
 root.walkAtRules(a=>{if(a.name==='media'){const key=hash(a.params);const item=media.get(key)??{digest:key,count:0,widths:[]};item.count++;item.widths=[...new Set([...item.widths,...[...a.params.matchAll(/(?:min-width|max-width|width)\s*:\s*(\d+(?:\.\d+)?(?:px|em|rem))/gi)].map(m=>m[1])])];media.set(key,item)}if(a.name==='font-face')fonts++;if(a.name.endsWith('keyframes'))keyframes++});
 return {rules,decls,fontFaces:fonts,keyframes,properties:[...properties].sort((a,b)=>b[1]-a[1]),customProperties:[...custom.values()].map(x=>({...x,valueDigests:[...x.valueDigests],valueTypes:[...x.valueTypes]})),media:[...media.values()],fontFamilyDigests:[...families]};
}
export function historicalContexts(report){
 return report.records.filter(r=>r.kind==='html'&&r.status===200).map(r=>{const links=report.edges.filter(e=>e.from===r.path&&e.via==='html asset');return {route:r.path,router:links.find(e=>e.to.includes('/entry-client-routing.'))?.to??null,pageEntry:links.find(e=>e.to.includes('/src_pages_'))?.to??null,css:links.filter(e=>e.kind==='css').map(e=>e.to),chunks:links.filter(e=>e.to.includes('/chunks/')).map(e=>e.to)}});
}
export function compareGraph(report,rows){
 const historical=report.edges.filter(e=>e.via==='static string import heuristic'||e.via==='js import'||e.via==='relative import'||e.via==='static import'||(e.kind==='js'&&e.from.endsWith('.js')));
 const accepted=rows.filter(r=>r.baselineMatch&&r.ast&&r.ast.parseDiagnostics.length===0);
 const known=new Set(report.records.filter(r=>r.status===200).map(r=>r.path));
 const key=(a,b)=>a+' -> '+b;
 const old=new Set(historical.map(e=>key(e.from,e.to)));
 const edges=accepted.flatMap(r=>r.ast.edges.map(e=>({from:r.path,...e,targetStatus:e.target===null?'UNRESOLVED':known.has(e.target)?'KNOWN':'OUTSIDE_INVENTORY'})));
 const actual=new Set(edges.filter(e=>e.target).map(e=>key(e.from,e.target)));
 const eligible=new Set(accepted.map(r=>r.path));
 const oldEligible=historical.filter(e=>eligible.has(e.from));
 return {historicalHintCount:historical.length,eligibleHistoricalHints:oldEligible.length,confirmed:oldEligible.filter(e=>actual.has(key(e.from,e.to))).length,unconfirmed:oldEligible.filter(e=>!actual.has(key(e.from,e.to))),newPairs:[...actual].filter(e=>!old.has(e)),edges,uniquePairs:actual.size};
}
