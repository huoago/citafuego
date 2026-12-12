'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { useSiteLanguage } from '@/components/site-language';
import { board } from '@/lib/home-interaction-copy';
import styles from './interactions.module.css';

type Status='sent'|'limited'|'invalid'|'unavailable';
type Idea={id:string;body:string};

export function HomeIdeas(){
  const copy=board[useSiteLanguage()];
  const root=useRef<HTMLElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const [open,setOpen]=useState(false);
  const [pinned,setPinned]=useState(false);
  const [list,setList]=useState<Idea[]|null>(null);
  const [message,setMessage]=useState('');
  const [status,setStatus]=useState<Status|null>(null);
  const [pending,setPending]=useState(false);

  useEffect(()=>{
    if(!open||list!==null)return;
    const signal=new AbortController();
    void fetch('/api/home/ideas',{signal:signal.signal}).then(r=>r.ok?r.json():null)
      .then(data=>{if(!signal.signal.aborted)setList(Array.isArray(data?.messages)?data.messages:[]);})
      .catch(()=>{if(!signal.signal.aborted)setList([]);});
    return()=>signal.abort();
  },[open,list]);

  useEffect(()=>{
    if(!open)return;
    const escape=(event:KeyboardEvent)=>{
      if(event.key==='Escape'&&!document.querySelector('dialog[open]')){
        const wasInside=root.current?.contains(document.activeElement);
        setOpen(false);setPinned(false);
        if(wasInside)trigger.current?.focus();
      }
    };
    const outside=(event:PointerEvent)=>{
      if(event.target instanceof Node&&!root.current?.contains(event.target)){setOpen(false);setPinned(false);}
    };
    document.addEventListener('keydown',escape);
    document.addEventListener('pointerdown',outside);
    return()=>{document.removeEventListener('keydown',escape);document.removeEventListener('pointerdown',outside);};
  },[open]);

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(pending)return;
    if(message.trim().length<8){setStatus('invalid');return;}
    const website=new FormData(event.currentTarget).get('website');
    setPending(true);setStatus(null);
    try{
      const response=await fetch('/api/home/ideas',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,website})});
      const result=await response.json();
      if(result.status==='sent'){setMessage('');setStatus('sent');}
      else setStatus(result.status==='limited'||result.status==='invalid'?result.status:'unavailable');
    }catch{setStatus('unavailable');}
    finally{setPending(false);}
  }

  return <section ref={root} className={styles.ideas}
      onPointerEnter={event=>{if(event.pointerType==='mouse')setOpen(true);}}
      onPointerLeave={()=>{if(!pinned&&!root.current?.contains(document.activeElement))setOpen(false);}}>
    <button type="button" ref={trigger} aria-expanded={open} aria-controls="home-ideas-board"
      onClick={()=>{setOpen(!pinned);setPinned(!pinned);}}>
      <InterfaceIcon name="write"/><span>{copy.title}</span><span aria-hidden="true">{open?'−':'+'}</span>
    </button>
    <div className={styles.board} id="home-ideas-board" hidden={!open}>
      <div className={styles.boardTop}><p>{copy.note}</p><button type="button" aria-label={copy.close} onClick={()=>{setOpen(false);setPinned(false);trigger.current?.focus();}}>×</button></div>
      <form onSubmit={submit}>
        <label htmlFor="home-idea-message">{copy.label}</label>
        <textarea id="home-idea-message" value={message} maxLength={500} minLength={8} required rows={3} placeholder={copy.placeholder}
          onChange={event=>{setMessage(event.target.value);setStatus(null);}}/>
        <div className={styles.trap} aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off"/></div>
        <button type="submit" disabled={pending||message.trim().length<8}>{copy.send}</button>
        {status&&<p role="status">{copy[status]}</p>}
      </form>
      {list!==null&&<div className={styles.publicIdeas}><strong>{copy.public}</strong>
        {list.length?<ul>{list.map(idea=><li key={idea.id}>{idea.body}</li>)}</ul>:<p>{copy.empty}</p>}
      </div>}
    </div>
  </section>;
}
