import { useEffect, useRef } from 'react';

export default function Dialog({title, close, children, drawer=false}) {
  const ref=useRef(null);
  useEffect(()=>{
    const modal=ref.current;
    modal.showModal();
    return ()=>modal.close();
  },[]);
  return <dialog ref={ref} aria-label={title} className={drawer?'appDialog drawer':'appDialog'}
    onCancel={event=>{event.preventDefault();close()}}
    onClick={event=>{if(event.target===ref.current)close()}}>
    {children}
  </dialog>;
}
