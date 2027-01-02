import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Monitor, Sun, Moon } from 'lucide-react';

const modes = ['system','light','dark'];
const media = matchMedia('(prefers-color-scheme: dark)');
function apply() {
  const mode = localStorage.getItem('ci-theme') || 'system';
  document.documentElement.dataset.theme = mode === 'system' ? (media.matches ? 'dark' : 'light') : mode;
  return mode;
}
apply();
media.addEventListener('change', apply);
window.addEventListener('storage', apply);
export function Theme() {
  const [mode,set] = useState(apply);
  const Icon = [Monitor, Sun, Moon][modes.indexOf(mode)] || Monitor;
  const label = 'Theme: '+mode+'. Switch to '+modes[(modes.indexOf(mode)+1)%3];
  return <button type="button" className="theme-switch" title={label} aria-label={label} onClick={() => {
    localStorage.setItem('ci-theme',modes[(modes.indexOf(mode)+1)%3]);
    set(apply());
  }}><Icon size={18}/></button>;
}
export function Brand() {
  return <Link className="ci-brand" aria-label="Career Intelligence" to="/"><img src="/career.svg" width="35" height="35" alt=""/>Career Intelligence</Link>;
}
// Anonymous milestones are available to a local, opt-in measurement adapter.
// Never attach URLs, user identifiers, form contents or project metadata.
export function milestone(name) {
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') return;
  window.dispatchEvent(new CustomEvent('ci:milestone',{ detail:name }));
}
