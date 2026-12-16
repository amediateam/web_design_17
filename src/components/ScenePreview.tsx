// TODO: inferred from build — preview components are not recovered modules.
import {useState} from 'react';
import type {SceneId} from '../data/scenes';
import {AudienceChart} from './AudienceChart';
import {ConversationDemo} from './ConversationDemo';
import {demoHandle} from '../utils/demo';
export function ScenePreview({id}:{id:SceneId}){const [revealed,setRevealed]=useState(false);switch(id){
case 'start':return <div className="demo"><p>Sample account</p><strong className="number">80k</strong><p>Illustrative followers</p></div>;
case 'connection':return <div className="demo"><p>Authorization unavailable in the laboratory.</p><button disabled>Connect account (disabled)</button></div>;
case 'stage':return <div className="demo"><div className="tiles" aria-hidden="true">{Array.from({length:12},(_,i)=><span key={i}/>)}</div><a href="#insight">Explore sample insight</a></div>;
case 'insight':return <div className="demo"><p>{revealed?demoHandle:'Hidden sample participant'}</p><button onClick={()=>setRevealed(v=>!v)} aria-expanded={revealed}>{revealed?'Hide sample':'Reveal sample'}</button>{revealed&&<p>Example attention score: 92 / 100</p>}</div>;
case 'action':return <ConversationDemo/>;
case 'result':return <div className="demo"><p>Sample follow-up</p><strong>Returning participant</strong><p>No real activity was collected.</p></div>;
case 'next-post':return <div className="demo"><p>Example publication</p><time>Tuesday · 19:00</time></div>;
case 'audience':return <AudienceChart/>;
case 'invite':return <div className="demo"><a href="https://patensify.com/en/">Visit the original reference</a></div>;
}}