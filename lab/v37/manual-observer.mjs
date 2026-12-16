export function manualObservers(){
 const instances=[];
 function createObserver(fn){
  const o={target:null,disconnects:0,observe(t){this.target=t},disconnect(){this.disconnects++},deliver(entries){fn(entries,this)}};
  instances.push(o);return o;
 }
 return {createObserver,instances};
}
export const entry=(target,width,height)=>({target,contentRect:{width,height}});
