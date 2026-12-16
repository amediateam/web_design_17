import test from 'node:test';
import assert from 'node:assert/strict';
import {validAsset,seeds,versions,mediaWidths,htmlFingerprint,reachability} from '../scripts/v3-lib.mjs';
test('bounded asset path policy',()=>{assert.ok(validAsset('/assets/entries/a.Bc.js'));for(const p of ['/assets/a.js.map','/assets/../a.js','https://x/assets/a.js','/assets/a.js?token=1'])assert.equal(validAsset(p),false)});
test('deduplicate only outside-inventory AST paths',()=>assert.deepEqual(seeds({edges:[{targetStatus:'OUTSIDE_INVENTORY',target:'/assets/a.js'},{targetStatus:'OUTSIDE_INVENTORY',target:'/assets/a.js'},{targetStatus:'KNOWN',target:'/assets/b.js'}]}),['/assets/a.js']));
test('version evidence does not assign arbitrary version to React',()=>{const x=versions('const a={version:"1.2.3"};b.version="19.1.0";const p="vike@0.4.1";','a.js');assert.equal(x.length,3);assert.equal(x[0].framework,null);assert.equal(x[2].framework,'vike')});
test('CSS colon and both range directions',()=>{const x=mediaWidths('@media (min-width:768px){a{color:red}} @media (40rem <= width < 64rem){b{color:blue}}');assert.equal(x[0].features[0].value,768);assert.equal(x[1].features.length,2)});
test('HTML context value change isolated by normalization',()=>{const f=x=>htmlFingerprint('<script id="vike_pageContext" type="application/json">{"x":'+x+'}</script><h1>test</h1>');assert.notEqual(f(1).sha256,f(2).sha256);assert.equal(f(1).withoutContext,f(2).withoutContext)});
test('graph reachability terminates on cycles',()=>assert.deepEqual(reachability([{from:'a',target:'b'},{from:'b',target:'a'},{from:'b',target:'c'}],['a'])[0].reachable,['b','c']));
