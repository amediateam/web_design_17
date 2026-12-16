import {scenes,sceneIds} from '../data/scenes';
import {useActiveScene} from '../hooks/useActiveScene';
export function SceneNav(){const active=useActiveScene(sceneIds);return <nav className="scene-nav" aria-label="Story chapters">{scenes.map((s,i)=><a key={s.id} href={'#'+s.id} aria-current={s.id===active?'location':undefined}>{String(i+1).padStart(2,'0')} · {s.label}</a>)}</nav>}