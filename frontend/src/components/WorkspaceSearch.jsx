import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, ArrowUpRight } from 'lucide-react';

export default function WorkspaceSearch({ items }) {
  const dialog = useRef(null);
  const [query, setQuery] = useState('');
  useEffect(() => {
    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' &&
          !dialog.current.closest('[inert]') && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        dialog.current.showModal();
      }
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  const matches = items.filter(item => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <button className="findPage" aria-label="Find workspace page" aria-keyshortcuts="Control+k Meta+k" title="Find workspace page (Ctrl or ⌘ + K)" onClick={()=>dialog.current.showModal()}>
      <Search size={17}/><span>Find workspace page</span>
    </button>
    <dialog ref={dialog} className="jumpMenu" aria-label="Workspace pages" onClose={()=>setQuery('')}>
      <div>
        <Search size={18}/>
        <input type="text" autoFocus aria-label="Filter pages" placeholder="Where do you want to go?"
          value={query} onChange={event=>setQuery(event.target.value)}
          onKeyDown={event=>{if(event.key==='Enter') dialog.current.querySelector('a')?.click()}}/>
        <button aria-label="Close search" onClick={()=>dialog.current.close()}><X size={18}/></button>
      </div>
      {matches.map(({path,icon:Icon,label})=><Link key={path} to={path} onClick={()=>dialog.current.close()}>
        <Icon size={17}/>{label}<ArrowUpRight size={15}/>
      </Link>)}
      {!matches.length && <p role="status">No matching pages. Try “jobs” or “readiness”.</p>}
    </dialog>
  </>;
}
