// Deterministic adversarial scheduler: can deliver callbacks even after cancellation.
export function manualFrame(){
 let next=1;const pending=new Map(),history=new Map(),cancelled=[];
 return {request(fn){const id=next++;pending.set(id,fn);history.set(id,fn);return id},
 cancel(id){cancelled.push(id);pending.delete(id)},
 fire(id,{late=false}={}){const fn=late?history.get(id):pending.get(id);pending.delete(id);if(fn)fn(16);return !!fn},
 handles:()=>[...pending.keys()],cancelled:()=>[...cancelled]};
}
