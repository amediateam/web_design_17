// Independently authored ownership policy. request/cancel must have rAF semantics.
export function createFrameOwner({request,cancel}){
 let generation=0,disposed=false,lease=Object.freeze({generation});
 const jobs=new Map();
 const valid=t=>!disposed&&t===lease;
 function invalidate(){
  if(disposed)return null;
  lease=Object.freeze({generation:++generation});
  const pending=[...jobs.keys()];jobs.clear();
  for(const handle of pending)cancel(handle);
  return lease;
 }
 function schedule(token,fn){
  if(!valid(token))return null;
  const job={token,handle:null};
  const wrapped=t=>{
   if(jobs.get(job.handle)!==job||!valid(token))return;
   jobs.delete(job.handle);fn(t,token);
  };
  job.handle=request(wrapped);jobs.set(job.handle,job);return job.handle;
 }
 function dispose(){if(disposed)return;disposed=true;lease=null;const pending=[...jobs.keys()];jobs.clear();for(const handle of pending)cancel(handle)}
 return {lease:()=>lease,schedule,invalidate,dispose,valid,pending:()=>jobs.size};
}
