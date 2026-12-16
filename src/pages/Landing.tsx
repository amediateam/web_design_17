import {useParams,Link} from 'react-router-dom';
import {isLocale,referenceOrigin} from '../config/routes';
import {scenes} from '../data/scenes';
import {SceneNav} from '../components/SceneNav';
import {ScenePreview} from '../components/ScenePreview';
import {Faq} from '../components/Faq';
import Missing from './Missing';
export default function Landing(){const {locale}=useParams();if(!isLocale(locale))return <Missing/>;if(locale!=='en')return <section><h1>Localization pending</h1><p>Original translation not recovered.</p><a href={referenceOrigin+'/'+locale+'/'}>Original {locale.toUpperCase()} reference</a> · <Link to="/en/">Local English prototype</Link></section>;return <div className="story"><SceneNav/><div>{scenes.map((scene,i)=><section className="scene" id={scene.id} key={scene.id}><div><p className="eyebrow">{String(i+1).padStart(2,'0')} / 09 · {scene.label}</p>{i===0?<h1>{scene.title}</h1>:<h2>{scene.title}</h2>}<p>{scene.body}</p></div><ScenePreview id={scene.id}/></section>)}<Faq/></div></div>}