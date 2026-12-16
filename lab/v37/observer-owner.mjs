// Independent, single observed DOM target. The render resource may be off-DOM.
// Do not suppress native observer or processing exceptions.
export function createObserverOwner({createObserver,onEntries}){
 let current=null,disposed=false,generation=0;
 function stop(){
  const old=current;current=null;
  if(old)old.observer.disconnect();
 }
 function start(target){
  if(disposed)throw Error('owner disposed');
  stop();
  const state={generation:++generation,target,observer:null};
  state.observer=createObserver((entries,observer)=>{
   if(current!==state||disposed||!target.isConnected)return;
   const selected=entries.filter(e=>e.target===target&&e.contentRect.width>0&&e.contentRect.height>0);
   if(selected.length)onEntries(selected,observer,state.generation);
  });
  current=state;
  try{state.observer.observe(target)}catch(e){current=null;state.observer.disconnect();throw e}
  return state.generation;
 }
 return {start,stop,dispose(){if(disposed)return;disposed=true;stop()},generation:()=>current?.generation??null};
}
