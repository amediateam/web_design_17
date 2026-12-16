// TODO: inferred from build — persistence mechanism unknown.
import {useEffect,useState} from 'react';
type Theme='light'|'dark'|'system';
export function useTheme(){
 const [theme,setTheme]=useState<Theme>(()=>{try{const value=localStorage.getItem('recovery-theme');return value==='light'||value==='dark'?value:'system'}catch{return 'system'}});
 useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('recovery-theme',theme)}catch{/* storage unavailable */}},[theme]);
 return {theme,setTheme};
}