import React,{useLayoutEffect,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {readback} from './readback.mjs';
import {createFrameOwner} from './scheduler.mjs';
import {manualFrame} from './manual-frame.mjs';
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function sha(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')}
function fixture(w,h,connected=false){const c=document.createElement('canvas');c.width=w;c.height=h;if(connected)document.body.append(c);const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#385a81';x.fillRect(0,0,w,h);x.fillStyle='#e6aa52';x.fillRect(3,4,Math.floor(w/2),Math.floor(h/2));return {c,x}}
async function observed(ctx,args,candidate){try{const out=candidate?readback(ctx,...args):{status:'READ',image:ctx.getImageData(...args)};return {status:out.status,...(out.image?{w:out.image.width,h:out.image.height,sha256:await sha(out.image.data)}:{})}}catch(e){return {status:'THROW',name:e.name}}}
const normal=[
 {name:'historical desktop valid off-DOM',bitmap:[1440,900],args:[0,555,1440,298]},
 {name:'historical resized valid off-DOM',bitmap:[1280,720],args:[0,465,1280,192]},
 {name:'connected positive readback',bitmap:[32,24],args:[1,2,12,10],connected:true},
 {name:'one pixel',bitmap:[16,16],args:[3,4,1,1]},
 {name:'negative width',bitmap:[16,16],args:[8,6,-5,4]},
 {name:'negative height',bitmap:[16,16],args:[8,6,5,-4]},
 {name:'negative both',bitmap:[16,16],args:[8,6,-5,-4]},
 {name:'outside bitmap',bitmap:[16,16],args:[-2,-1,20,18]},
 {name:'zero bitmap nonzero extent',bitmap:[0,0],args:[0,0,1,1]},
 {name:'fractional coordinates',bitmap:[16,16],args:[1.5,2.5,3.5,4.5]},
 {name:'fractional zero conversion stays native',bitmap:[16,16],args:[0,0,.5,1]},
 {name:'string zero stays native',bitmap:[16,16],args:[0,0,'0',1]}
];
const faults=[
 {name:'historical zero-width detached',bitmap:[0,0],args:[0,0,0,1]},
 {name:'zero-width valid bitmap',bitmap:[16,16],args:[0,0,0,1]},
 {name:'zero-height valid bitmap',bitmap:[16,16],args:[0,0,1,0]},
 {name:'zero both',bitmap:[0,0],args:[0,0,0,0]},
 {name:'negative zero',bitmap:[16,16],args:[0,0,-0,1]},
 {name:'connected zero-width',bitmap:[16,16],args:[0,0,0,1],connected:true}
];
async function compare(s,fault){
 const a=fixture(...s.bitmap,s.connected),b=fixture(...s.bitmap,s.connected);
 try{const baseline=await observed(a.x,s.args,false),candidate=await observed(b.x,s.args,true);
 if(fault){assert(baseline.status==='THROW'&&baseline.name==='IndexSizeError','native did not reproduce expected IndexSizeError');assert(candidate.status==='SKIPPED_ZERO_EXTENT','candidate did not skip zero rectangle')}
 else assert(eq(baseline,candidate),'native result/exception changed');
 return {name:s.name,bitmap:s.bitmap,args:s.args,baseline,candidate,kind:fault?'FAULT':'NORMAL',connected:!!s.connected};
 }finally{a.c.remove();b.c.remove()}
}
async function race(kind,candidate){
 const f=manualFrame(),owner=candidate?createFrameOwner(f):null,{c,x}=fixture(16,16),results=[];let executed=0;
 const schedule=()=>{const fn=()=>{executed++;try{const a=[0,0,c.width,1];const out=candidate?readback(x,...a):{status:'READ',image:x.getImageData(...a)};results.push(out.status)}catch(e){results.push(e.name)}};return candidate?owner.schedule(owner.lease(),fn):f.request(fn)};
 const old=schedule();
 if(kind==='resize'){if(candidate)owner.invalidate();c.width=0;f.fire(old,{late:true});c.width=16;f.fire(schedule())}
 if(kind==='unmount'){if(candidate)owner.dispose();c.width=0;f.fire(old,{late:true})}
 if(kind==='normal')f.fire(old);
 return {executed,results,cancelled:f.cancelled().length,pending:f.handles().length};
}
async function actualReact(candidate,offDOM=false){
 const f=manualFrame(),mount=document.createElement('div');document.body.append(mount);const root=createRoot(mount),records=[],lifecycle=[];let last,serial=0;
 function Component({width}){
  const c=useRef(null);
  useLayoutEffect(()=>{const canvas=offDOM?document.createElement('canvas'):c.current,resource=++serial;
    // Layout effect owns allocation, including after the previous effect's cleanup.
    canvas.width=width;canvas.height=8;const x=canvas.getContext('2d'),owner=candidate?createFrameOwner(f):null;
    lifecycle.push({phase:'setup',resource,width:canvas.width,connected:canvas.isConnected});
    const fn=()=>{const before=canvas.width;try{const a=[0,0,before,1];records.push({resource,width:before,result:candidate?readback(x,...a).status:(x.getImageData(...a),'READ')})}catch(e){records.push({resource,width:before,result:e.name})}};
    last=candidate?owner.schedule(owner.lease(),fn):f.request(fn);
    return ()=>{if(candidate)owner.dispose();canvas.width=0;lifecycle.push({phase:'cleanup',resource,width:canvas.width,connected:canvas.isConnected})};
  },[width]);
  return React.createElement('canvas',{ref:c,width,height:8});
 }
 try{flushSync(()=>root.render(React.createElement(Component,{width:8})));const first=last;
 flushSync(()=>root.render(React.createElement(Component,{width:12})));const second=last;
 f.fire(first,{late:true});f.fire(second);flushSync(()=>root.render(React.createElement(Component,{width:20})));const third=last;
 flushSync(()=>root.unmount());f.fire(third,{late:true});
 return {records,lifecycle,cancelled:f.cancelled().length,pending:f.handles().length};
 }finally{mount.remove()}
}
async function nativeRAF(candidate){
 const request=requestAnimationFrame.bind(window),cancel=cancelAnimationFrame.bind(window),owner=candidate?createFrameOwner({request,cancel}):null;let calls=0;
 await new Promise(resolve=>{const fn=()=>{calls++;resolve()};if(candidate)owner.schedule(owner.lease(),fn);else request(fn)});
 let late=0;const fn=()=>late++;
 if(candidate){owner.schedule(owner.lease(),fn);owner.dispose()}else request(fn);
 await new Promise(resolve=>request(()=>request(resolve)));
 return {calls,late};
}
window.runLab=async()=>{
 const rows=[];
 async function test(name,fn){try{rows.push({name,status:'PASS',...await fn()})}catch(e){rows.push({name,status:'FAIL',error:e.message})}}
 for(const s of normal)await test(s.name,()=>compare(s,false));
 for(const s of faults)await test(s.name,()=>compare(s,true));
 for(const kind of ['normal','resize','unmount'])await test('manual scheduler '+kind,async()=>{const baseline=await race(kind,false),candidate=await race(kind,true);
 if(kind==='normal')assert(eq(baseline,candidate)&&candidate.executed===1,'normal lifecycle changed');
 if(kind==='resize')assert(eq(baseline.results,['IndexSizeError','READ'])&&eq(candidate.results,['READ'])&&candidate.cancelled===1,'resize race not isolated');
 if(kind==='unmount')assert(eq(baseline.results,['IndexSizeError'])&&candidate.executed===0&&candidate.cancelled===1,'unmount race not isolated');
 return {kind:'SCHEDULER',baseline,candidate}});
 for(const offDOM of [false,true])await test('actual React '+(offDOM?'off-DOM resource':'reused DOM resource')+' resize/unmount',async()=>{const baseline=await actualReact(false,offDOM),candidate=await actualReact(true,offDOM);const expected=offDOM?['IndexSizeError','READ','IndexSizeError']:['READ','READ','IndexSizeError'];assert(eq(baseline.records.map(r=>r.result),expected),'baseline lifecycle mismatch: '+JSON.stringify(baseline));assert(eq(candidate.records,[{resource:2,width:12,result:'READ'}])&&candidate.pending===0&&candidate.cancelled===2,'React cleanup candidate failed: '+JSON.stringify(candidate));assert(candidate.lifecycle.filter(e=>e.phase==='setup').map(e=>e.width).join(',')==='8,12,20','setup width restoration missing');assert(candidate.lifecycle.filter(e=>e.phase==='cleanup').every(e=>e.width===0),'cleanup not observed');return {kind:'REACT',offDOM,baseline,candidate}});
 await test('native rAF ownership and cancellation',async()=>{const baseline=await nativeRAF(false),candidate=await nativeRAF(true);assert(baseline.calls===1&&candidate.calls===1&&baseline.late===1&&candidate.late===0,'native rAF behavior mismatch');return {kind:'RAF',baseline,candidate}});
 return {reactVersion:React.version,rows,summary:{total:rows.length,passed:rows.filter(r=>r.status==='PASS').length,failed:rows.filter(r=>r.status!=='PASS').length}};
};
