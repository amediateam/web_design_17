import React,{useEffect,useLayoutEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {createObserverOwner} from './observer-owner.mjs';
import {manualObservers,entry} from './manual-observer.mjs';
import {readback} from '../v34/readback.mjs';
const assert=(x,m)=>{if(!x)throw Error(m)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,timeout=3000){const start=performance.now();while(!fn()){if(performance.now()-start>timeout)throw Error('fixture timeout');await sleep(10)}}
async function sha(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')}
function target(w=48,h=32){const t=document.createElement('canvas');t.style.cssText='display:block;width:'+w+'px;height:'+h+'px';document.body.append(t);return t}
function processor(candidate,t,results){
 const bitmap=document.createElement('canvas'),ctx=bitmap.getContext('2d',{willReadFrequently:true});
 return ()=>{const rect=t.getBoundingClientRect();bitmap.width=Math.round(rect.width);bitmap.height=Math.round(rect.height);ctx.fillStyle='#345987';ctx.fillRect(0,0,bitmap.width,bitmap.height);ctx.fillStyle='#a2c4e6';ctx.fillRect(1,1,3,5);
 const args=[0,0,bitmap.width,Math.max(1,bitmap.height)];
 try{const out=candidate?readback(ctx,...args):{status:'READ',image:ctx.getImageData(...args)};results.push({status:out.status,w:bitmap.width,h:bitmap.height,offDOM:!bitmap.isConnected,data:out.image?Array.from(out.image.data):null})}catch(e){results.push({status:e.name,w:bitmap.width,h:bitmap.height,offDOM:!bitmap.isConnected,args})}
 };
}
async function compact(rows){return Promise.all(rows.map(async x=>{const {data,...r}=x;return {...r,...(data?{sha256:await sha(new Uint8Array(data)),pixels:data.length/4}:{})}}))}
function setup(candidate,t,create,results){
 const process=processor(candidate,t,results);
 if(candidate){const o=createObserverOwner({createObserver:create,onEntries:process});o.start(t);return {stop:()=>o.dispose()}}
 const observer=create(process);observer.observe(t);return {stop:()=>observer.disconnect()};
}
async function nativeNormal(candidate){
 const t=target(),results=[],deliveries=[];const create=fn=>new ResizeObserver((es,o)=>{deliveries.push(es.map(e=>({w:e.contentRect.width,h:e.contentRect.height,connected:e.target.isConnected})));fn(es,o)});
 const o=setup(candidate,t,create,results);
 try{await until(()=>results.length>=1);t.style.width='64px';t.style.height='40px';await until(()=>results.some(r=>r.w===64&&r.h===40));return {results:await compact(results),deliveries}}finally{o.stop();t.remove()}
}
async function nativeDetached(candidate){
 const t=target(),results=[],deliveries=[],timeline=[];const create=fn=>new ResizeObserver((es,o)=>{deliveries.push(es.map(e=>({w:e.contentRect.width,h:e.contentRect.height,connected:e.target.isConnected})));timeline.push({kind:'fire',t:performance.now(),connected:t.isConnected});fn(es,o)});
 const o=setup(candidate,t,create,results);
 try{await until(()=>results.length>=1);t.remove();timeline.push({kind:'remove',t:performance.now()});await until(()=>deliveries.some(es=>es.some(e=>!e.connected)));o.stop();timeline.push({kind:'disconnect',t:performance.now()});return {results:await compact(results),deliveries,timeline}}finally{o.stop();t.remove()}
}
async function manualCase(candidate,kind){
 const t=target(),results=[],f=manualObservers(),o=setup(candidate,t,f.createObserver,results);const ob=f.instances[0];
 try{ob.deliver([entry(t,48,32)]);
 if(kind==='detach'){t.remove();ob.deliver([entry(t,0,0)])}
 if(kind==='late'){o.stop();t.remove();ob.deliver([entry(t,0,0)])}
 if(kind==='zero'){t.style.width='0px';ob.deliver([entry(t,0,32)]);t.style.width='48px';ob.deliver([entry(t,48,32)])}
 return {results:await compact(results),disconnects:ob.disconnects};
 }finally{o.stop();t.remove()}
}
async function generation(candidate){
 const t=target(),f=manualObservers(),results=[];let current=null;const process=processor(candidate,t,results);
 const owner=candidate?createObserverOwner({createObserver:f.createObserver,onEntries:process}):null;
 const start=()=>{if(candidate)owner.start(t);else{current?.disconnect();current=f.createObserver(process);current.observe(t)}};
 try{start();const old=f.instances[0];start();const fresh=f.instances[1];old.deliver([entry(t,48,32)]);fresh.deliver([entry(t,48,32)]);return {results:await compact(results),oldDisconnects:old.disconnects}}finally{if(candidate)owner.dispose();else current?.disconnect();t.remove()}
}
async function reactCase(candidate,phase,late){
 const f=manualObservers(),mount=document.createElement('div');document.body.append(mount);const root=createRoot(mount),timeline=[],results=[];let observed=null;
 function Component(){
  const ref=useRef(null);const hook=phase==='layout'?useLayoutEffect:useEffect;
  useLayoutEffect(()=>{timeline.push({kind:'layout-setup',connected:ref.current.isConnected});return ()=>timeline.push({kind:'layout-cleanup',connected:!!ref.current?.isConnected})},[]);
  useEffect(()=>{timeline.push({kind:'passive-setup',connected:!!ref.current?.isConnected});return ()=>timeline.push({kind:'passive-cleanup',connected:!!ref.current?.isConnected})},[]);
  hook(()=>{const t=ref.current;observed=t;const o=setup(candidate,t,f.createObserver,results);timeline.push({kind:'observer-setup',phase,connected:t.isConnected});return ()=>{timeline.push({kind:'observer-cleanup',phase,connected:t.isConnected});o.stop()}},[]);
  return React.createElement('canvas',{ref,style:{display:'block',width:48,height:32}});
 }
 let unmounted=false;
 try{flushSync(()=>root.render(React.createElement(Component)));await until(()=>f.instances.length===1&&timeline.some(x=>x.kind==='passive-setup'));const ob=f.instances[0];ob.deliver([entry(observed,48,32)]);
 if(late==='before'){mount.remove();timeline.push({kind:'external-detach',connected:observed.isConnected});ob.deliver([entry(observed,0,0)]);flushSync(()=>root.unmount());unmounted=true}
 else{flushSync(()=>root.unmount());unmounted=true;timeline.push({kind:'after-unmount',connected:observed.isConnected});ob.deliver([entry(observed,0,0)])}
 await until(()=>timeline.some(x=>x.kind==='observer-cleanup'));return {results:await compact(results),timeline,disconnects:ob.disconnects};
 }finally{if(!unmounted)root.unmount();mount.remove()}
}
const reads=r=>r.results.filter(x=>x.status==='READ');
const errors=r=>r.results.filter(x=>x.status==='IndexSizeError');
function exact(a,b){assert(eq(reads(a),reads(b)),'normal pixel digest mismatch');assert(reads(b).every(x=>x.offDOM),'off-DOM resource lost')}
window.runLab=async()=>{
 const rows=[];async function test(name,fn,check){try{const baseline=await fn(false),candidate=await fn(true);try{check(baseline,candidate);rows.push({name,status:'PASS',baseline,candidate})}catch(e){rows.push({name,status:'FAIL',baseline,candidate,error:e.message})}}catch(e){rows.push({name,status:'FAIL',error:e.message})}}
 await test('native attached resize, exact off-DOM readbacks',nativeNormal,(a,b)=>{exact(a,b);assert(reads(b).length===2&&errors(a).length===0&&errors(b).length===0,'native resize mismatch')});
 await test('native detached delivery before disconnect',nativeDetached,(a,b)=>{exact(a,b);assert(errors(a).length===1&&errors(b).length===0&&b.results.length===1,'detached fault not prevented');assert(a.deliveries.some(es=>es.some(e=>!e.connected&&e.w===0&&e.h===0)),'no real zero-size native delivery')});
 for(const kind of ['detach','late','zero'])await test('manual observer '+kind,c=>manualCase(c,kind),(a,b)=>{exact(a,b);assert(errors(a).length===1&&errors(b).length===0,'manual fault mismatch');assert(b.results.length===(kind==='zero'?2:1),'candidate unexpectedly processed invalid entry')});
 await test('replacement generation, same DOM target',generation,(a,b)=>{assert(reads(a).length===2&&reads(b).length===1&&eq(reads(a)[1],reads(b)[0])&&b.oldDisconnects===1,'stale generation not rejected')});
 for(const phase of ['layout','passive'])for(const late of ['before','after'])await test('React '+phase+' cleanup, '+late+' disconnect',c=>reactCase(c,phase,late),(a,b)=>{exact(a,b);assert(errors(a).length===1&&errors(b).length===0&&b.results.length===1&&b.disconnects===1,'React fault mismatch');assert(b.timeline.some(x=>x.kind==='observer-cleanup'&&x.phase===phase),'cleanup absent')});
 return {reactVersion:React.version,rows,summary:{total:rows.length,passed:rows.filter(x=>x.status==='PASS').length,failed:rows.filter(x=>x.status!=='PASS').length},limitations:['Native detached delivery is local browser behavior. React manual delivery after disconnect is adversarial, not evidence of native delivery after disconnect. External ancestor detach before cleanup is deliberate fixture. Candidate guard applies to observed DOM target, not off-DOM readback resource.']};
};
