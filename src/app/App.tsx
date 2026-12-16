// TODO: inferred from build — original build not yet available; route implementation is independent.
import {lazy,Suspense} from 'react';
import {Navigate,Route,Routes} from 'react-router-dom';
import {Layout} from '../components/Layout';
const Landing=lazy(()=>import('../pages/Landing'));
const Pricing=lazy(()=>import('../pages/Pricing'));
const Blog=lazy(()=>import('../pages/Blog'));
const Reference=lazy(()=>import('../pages/Reference'));
const Missing=lazy(()=>import('../pages/Missing'));
export function App(){return <Suspense fallback={<p role="status">Loading local preview…</p>}><Routes>
<Route path="/" element={<Navigate to="/en/" replace/>}/>
<Route element={<Layout/>}>
<Route path="/:locale/" element={<Landing/>}/>
<Route path="/en/pricing/" element={<Pricing/>}/>
<Route path="/en/blog/" element={<Blog/>}/>
<Route path="/en/blog/:slug/" element={<Reference/>}/>
<Route path="/en/privacy/" element={<Reference/>}/>
<Route path="/en/terms/" element={<Reference/>}/>
<Route path="/en/data-deletion/" element={<Reference/>}/>
<Route path="/en/instagram-vs-patensify/" element={<Reference/>}/>
<Route path="*" element={<Missing/>}/>
</Route></Routes></Suspense>}