import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Compass, Menu, X } from 'lucide-react';
import { Brand, Theme } from '../Experience';
import { currentUser, workspace } from '../navigation';

const titles = {
  '/':'Career Intelligence', '/recruiters':'For recruiters', '/research':'Company research',
  '/jobs':'Job search', '/login':'Sign in', '/register':'Create account',
  '/terms':'Terms of use', '/privacy':'Privacy notice', '/onboarding':'Set your goals',
  '/access':'Hiring and access', '/admin':'Access administration', '/recruiter':'Recruiter workspace',
  '/dashboard':'Overview', '/dashboard/tracker':'Applications', '/dashboard/gaps':'Job match',
  '/dashboard/readiness':'Readiness', '/dashboard/assessments':'Assessments',
  '/dashboard/recommendations':'Practice projects', '/dashboard/settings':'Data and privacy',
};

export function Frame() {
  const { pathname } = useLocation();
  useEffect(()=>{
    const path = pathname.toLowerCase().replace(/\/+$/, '') || '/';
    const label = titles[path] || (path.startsWith('/career/') ? 'Career profile' : 'Page not found');
    document.title = path === '/' ? label : label + ' · Career Intelligence';
    window.scrollTo(0,0);
  },[pathname]);
  return <Outlet/>;
}

export function SiteHeader({landing=false}) {
  const user = currentUser();
  const [open,setOpen] = useState(false);
  const trigger = useRef(null);
  const { pathname } = useLocation();
  const sign = pathname === '/login' || pathname === '/register';
  return <header className="siteBar atlasHeader" onKeyDown={event=>{
    if(event.key==='Escape' && open){setOpen(false);trigger.current.focus()}
  }} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false)}}>
    <div className="atlasBar">
      <Brand/>
      <div className="atlasActions">
        <Theme/>
        {!sign && <Link className="enterApp" to={user?workspace(user.accessRole):'/login'}>
          {user?'Workspace':'Sign in'} <ArrowUpRight size={15}/>
        </Link>}
        <button className="navTrigger" type="button" aria-label="Navigation" aria-controls="public-nav"
          ref={trigger} aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
      </div>
      <nav id="public-nav" aria-label="Explore" className={open?'expanded':''} onClick={()=>setOpen(false)}>
        <NavLink to="/jobs">Find jobs</NavLink>
        <NavLink to="/research">Company research</NavLink>
        {landing ? <><a href="#steps">How it works</a><a href="#example">Sample report</a></> :
          <NavLink to="/recruiters">For recruiters</NavLink>}
      </nav>
    </div>
  </header>;
}

export function Recovery({failure=false}) {
  const user=currentUser();
  return <div className="lostPage"><SiteHeader/>
    <main>
      <Compass size={38}/>
      <small>{failure?'Workspace recovery':'Error 404'}</small>
      <h1>{failure?'This view couldn’t load':'Page not found'}</h1>
      <p>{failure?'Reload the page to try again. Unsaved changes may be lost.':'The link may have changed. Choose a destination to continue.'}</p>
      {failure && <button onClick={()=>window.location.reload()}>Reload page</button>}
      <nav><Link to={user?workspace(user.accessRole):'/'}>{user?'Workspace':'Home'} <ArrowRight size={16}/></Link>
        <Link to="/research">Research a company</Link></nav>
    </main>
  </div>;
}

export function Loading() {
  return <div className="opening" role="status"><img src="/career.svg" alt="" width="48" height="48"/>Loading…<progress aria-label="Loading page"/></div>;
}
