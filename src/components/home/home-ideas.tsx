'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { InterfaceIcon } from '@/components/interface/icon';
import { useSiteLanguage } from '@/components/site-language';
import styles from './interactions.module.css';

const board={
  es:{title:'¿Qué función gratis te gustaría encontrar aquí?', label:'Tu idea', placeholder:'Por ejemplo, una herramienta para…', send:'Enviar idea',close:'Cerrar tablón',public:'Ideas de la comunidad',note:'Puedes escribir sin crear una cuenta. Las ideas públicas pasan por revisión.',empty:'Las ideas aprobadas aparecerán aquí.',sent:'Recibimos tu idea. ¡Gracias por compartirla!',limited:'Has enviado varias ideas. Vuelve a intentarlo más tarde.',invalid:'Escribe entre 8 y 500 caracteres.',unavailable:'No pudimos enviar la idea. Inténtalo de nuevo.'},
  en:{title:'What free feature would you like to see here?',label:'Your idea',placeholder:'For example, a tool that…',send:'Send idea',close:'Close board',public:'Community ideas',note:'Post as a guest. Public ideas are reviewed before publication.',empty:'Approved ideas will appear here.',sent:'We received your idea. Thanks for sharing!',limited:'You have sent several ideas. Try again later.',invalid:'Write between 8 and 500 characters.',unavailable:'We could not send your idea. Try again.'},
  pt:{title:'Qual recurso gratuito você gostaria de encontrar aqui?',label:'Sua ideia',placeholder:'Por exemplo, uma ferramenta para…',send:'Enviar ideia',close:'Fechar mural',public:'Ideias da comunidade',note:'Publique como visitante. As ideias públicas passam por revisão.',empty:'As ideias aprovadas aparecerão aqui.',sent:'Recebemos sua ideia. Obrigado por compartilhar!',limited:'Você enviou várias ideias. Tente novamente mais tarde.',invalid:'Escreva entre 8 e 500 caracteres.',unavailable:'Não foi possível enviar a ideia. Tente novamente.'},
  zh:{title:'你需要我的网站提供什么免费功能',label:'你的建议',placeholder:'例如，我想要一个可以……的工具',send:'提交留言',close:'关闭留言板',public:'大家的建议',note:'无需注册即可留言，审核通过后显示在留言板。',empty:'通过审核的留言将显示在这里。',sent:'已收到你的留言，谢谢分享！',limited:'你已提交多条留言，请稍后再试。',invalid:'请输入 8 至 500 个字符。',unavailable:'留言提交失败，请重试。'},
} as const;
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
