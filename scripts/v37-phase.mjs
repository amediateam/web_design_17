import ts from 'typescript';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {hash} from './v2-analysis-lib.mjs';
const history=JSON.parse(await readFile('evidence/v36/async.json','utf8'));
const baseline=JSON.parse(await readFile('evidence/production-audit-v1.json','utf8'));
const paths=['/assets/chunks/chunk-CoDiWo7h.js','/assets/chunks/chunk-DwnYu8HN.js'];
const rows=[],asts=new Map();let stop=null;
for(const path of paths){
 const expected=baseline.records.find(r=>r.path===path&&r.status===200)?.sha256;
 const row={path,expected};rows.push(row);
 try{const res=await fetch('https://patensify.com'+path,{redirect:'manual',signal:AbortSignal.timeout(15000),headers:{'User-Agent':'RecoveryEvidenceAudit/3.7'}});row.status=res.status;
 if(res.status!==200){await res.body?.cancel();if([401,403,429].includes(res.status)||res.status>=300&&res.status<400)stop={path,status:res.status};break}
 const reader=res.body.getReader(),parts=[];let size=0;try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>500000)throw Error('bounded size');parts.push(Buffer.from(value))}}finally{await reader.cancel()}
 const b=Buffer.concat(parts);row.bytes=b.length;row.sha256=hash(b);row.match=row.sha256===expected;if(!row.match)continue;
 const ast=ts.createSourceFile(path,b.toString('utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);row.diagnostics=ast.parseDiagnostics.length;if(!row.diagnostics)asts.set(path,ast);
 }catch(e){row.error=e.name;stop={path,error:e.name};break}
 await new Promise(r=>setTimeout(r,250));
}
const publicNames=new Set(['useEffect','useLayoutEffect','useInsertionEffect','disconnect','observe','ResizeObserver','destroy','create','tag','next','memoizedState','updateQueue','flags','subtreeFlags','lastEffect','return','current','alternate','child','sibling','length','call','apply']);
function structural(ast){
 const name=n=>n&&(ts.isIdentifier(n)||ts.isPropertyAccessExpression(n))?(ts.isIdentifier(n)?n.text:n.name.text):null;
 const digest=n=>n?hash(n.getText(ast)):null;
 const descriptor=n=>{if(!n)return null;const nm=name(n);return {kind:ts.SyntaxKind[n.kind],...(nm?{name:publicNames.has(nm)?nm:null,digest:hash(nm)}:{}),...(ts.isNumericLiteral(n)?{numeric:Number(n.text)}:{})}};
 function details(n){const item={kind:ts.SyntaxKind[n.kind],start:n.getStart(ast),end:n.end};
 if(ts.isCallExpression(n)||ts.isNewExpression(n)){item.callee=descriptor(n.expression);item.args=(n.arguments??[]).map(descriptor)}
 if(ts.isFunctionLike(n)){item.name=descriptor(n.name);item.parameters=n.parameters.map(p=>descriptor(p.name));item.bodyDigest=digest(n.body);item.returned=0;item.calls=[];item.bitwise=[];item.properties=[];if(n.body){const visit=x=>{if(x!==n.body&&ts.isFunctionLike(x))return;if(ts.isReturnStatement(x))item.returned++;if(ts.isCallExpression(x)&&item.calls.length<100)item.calls.push({start:x.getStart(ast),callee:descriptor(x.expression),args:x.arguments.map(descriptor)});if(ts.isBinaryExpression(x)&&[ts.SyntaxKind.AmpersandToken,ts.SyntaxKind.BarToken,ts.SyntaxKind.EqualsEqualsEqualsToken,ts.SyntaxKind.ExclamationEqualsEqualsToken].includes(x.operatorToken.kind)&&item.bitwise.length<100)item.bitwise.push({start:x.getStart(ast),operator:ts.SyntaxKind[x.operatorToken.kind],left:descriptor(x.left),right:descriptor(x.right)});if(ts.isPropertyAccessExpression(x)&&publicNames.has(x.name.text)&&!item.properties.includes(x.name.text))item.properties.push(x.name.text);ts.forEachChild(x,visit)};visit(n.body)}}
 return item}
 function at(line,column){const off=ast.getPositionOfLineAndCharacter(line-1,column-1),nodes=[];function visit(n){if(n.getStart(ast)<=off&&off<n.end){if(ts.isCallExpression(n)||ts.isFunctionLike(n)||ts.isNewExpression(n)||ts.isReturnStatement(n)||ts.isVariableDeclaration(n))nodes.push(details(n));ts.forEachChild(n,visit)}}visit(ast);return {line,column,offset:off,nodes}}
 const imports=[];for(const n of ast.statements){if(ts.isImportDeclaration(n)&&n.importClause){const clause=n.importClause,bindings=clause.namedBindings;for(const el of bindings&&ts.isNamedImports(bindings)?bindings.elements:[])imports.push({local:hash(el.name.text),exported:hash((el.propertyName??el.name).text),known:publicNames.has((el.propertyName??el.name).text)?(el.propertyName??el.name).text:null,module:ts.isStringLiteral(n.moduleSpecifier)&&/^[./a-zA-Z0-9_-]+\.js$/.test(n.moduleSpecifier.text)?n.moduleSpecifier.text:null})}}
 const hooks=[];function walk(n){if(ts.isBinaryExpression(n)&&ts.isPropertyAccessExpression(n.left)&&['useEffect','useLayoutEffect','useInsertionEffect'].includes(n.left.name.text)&&n.operatorToken.kind===ts.SyntaxKind.EqualsToken){hooks.push({name:n.left.name.text,object:descriptor(n.left.expression),right:ts.isFunctionLike(n.right)?details(n.right):descriptor(n.right)})}ts.forEachChild(n,walk)}walk(ast);
 return {at,imports,hooks}
}
const coordinates=new Map(paths.map(p=>[p,new Set()]));
for(const c of history.chains){const events=history.rows[c.trial].trace.events;for(const e of events.filter(e=>e.job===c.throw.job&&['schedule','observer-observe','observer-disconnect'].includes(e.kind)))for(const f of e.stack??[])if(coordinates.has(f.path))coordinates.get(f.path).add(f.line+':'+f.column)}
for(const [path,ast] of asts){const row=rows.find(r=>r.path===path),s=structural(ast);row.frames=[...coordinates.get(path)].map(x=>s.at(...x.split(':').map(Number)));if(path===paths[0])row.frames.push(s.at(1,3353),s.at(1,11238));row.imports=s.imports;row.hooks=s.hooks}
await mkdir('evidence/v37',{recursive:true});await writeFile('evidence/v37/phase.json',JSON.stringify({rows,stop,scope:'Historical stack correlation; no production execution or source persistence. Numeric masks are structural observations, not phase proof in isolation.'},null,2)+'\n');
console.log(JSON.stringify({rows:rows.map(r=>({path:r.path,status:r.status,match:r.match,diagnostics:r.diagnostics,frames:r.frames?.length})),stop}));
