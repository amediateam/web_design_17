// TODO: inferred from build — viewport algorithm is a local candidate.
import {useEffect,useState} from 'react';
export function useActiveScene(ids:readonly string[]){
 const [active,setActive]=useState(ids[0]);
 useEffect(()=>{const update=()=>{const target=window.innerHeight*.4;let nearest=ids[0],distance=Infinity;for(const id of ids){const el=document.getElementById(id);if(!el)continue;const rect=el.getBoundingClientRect();const d=Math.abs(rect.top+rect.height/2-target);if(d<distance){nearest=id;distance=d}}setActive(nearest)};update();window.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update)}},[ids]);
 return active;
}