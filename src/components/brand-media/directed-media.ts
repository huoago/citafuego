type Control = {seek:(progress:number)=>void;dispose:()=>void};
type SourceOptions = {assemblyEnd?:number};
export type DirectedMedia = SourceOptions & (
  {kind:'video';src:string;poster?:string} |
  {kind:'frames';directory:string;count:number;start?:number;padding?:number;extension?:'webp'|'avif'|'jpg'}
);

const clamp=(value:number)=>Math.min(1,Math.max(0,value));

export function directedProgress(source:DirectedMedia,progress:number,unfold=0) {
  const assembly=clamp(source.assemblyEnd??1);
  return clamp(progress)*assembly+clamp(unfold)*(1-assembly);
}

export function mountDirectedMedia(host:HTMLElement,source:DirectedMedia,show:(ready:boolean)=>void):Control {
  let live=true;
  if(source.kind==='video'){
    const video=document.createElement('video');
    video.muted=true;video.playsInline=true;video.preload='auto';
    if(source.poster)video.poster=source.poster;
    let request=0;
    const seek=()=>{
      if(!live||video.seeking||!Number.isFinite(video.duration))return;
      const time=clamp(request)*Math.max(0,video.duration-.045);
      if(Math.abs(video.currentTime-time)>.035)video.currentTime=time;
      else if(video.readyState>=2)show(true);
    };
    const onFrame=()=>{if(live){show(true);seek();}};
    const onError=()=>{if(live)show(false);};
    video.addEventListener('loadedmetadata',seek);
    video.addEventListener('loadeddata',onFrame);
    video.addEventListener('seeked',onFrame);
    video.addEventListener('error',onError);
    video.src=source.src;host.appendChild(video);
    return {
      seek(progress){request=progress;seek();},
      dispose(){
        live=false;
        video.removeEventListener('loadedmetadata',seek);
        video.removeEventListener('loadeddata',onFrame);
        video.removeEventListener('seeked',onFrame);
        video.removeEventListener('error',onError);
        video.removeAttribute('src');video.load();video.remove();
      },
    };
  }

  const canvas=document.createElement('canvas');
  const context=canvas.getContext('2d');
  if(!context||source.count<1)return {seek(){},dispose(){}};
  host.appendChild(canvas);
  const frames=source;
  const cache=new Map<number,HTMLImageElement>();
  let active=-1,painted=-1;
  function draw(image:HTMLImageElement,index:number){
    if(!live||index!==active||index===painted||!context)return;
    painted=index;
    if(canvas.width!==image.naturalWidth||canvas.height!==image.naturalHeight){
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    }
    context.drawImage(image,0,0);
    show(true);
  }
  function get(index:number){
    const entry=cache.get(index);
    if(entry){
      if(entry.complete&&entry.naturalWidth)draw(entry,index);
      return;
    }
    const image=new Image();
    image.decoding='async';
    image.onload=()=>draw(image,index);
    image.onerror=()=>{if(live&&index===active)show(false);};
    cache.set(index,image);
    const number=String(index+(frames.start??0));
    image.src=frames.directory.replace(/\/$/,'')+'/'+number.padStart(frames.padding??4,'0')+'.'+(frames.extension??'webp');
  }
  return {
    seek(progress){
      const index=Math.round(clamp(progress)*(source.count-1));
      if(index===active)return;
      active=index;
      get(index);
      for(const adjacent of [index+1,index-1]){
        if(adjacent>=0&&adjacent<source.count)get(adjacent);
      }
      for(const [key,old] of cache){
        if(Math.abs(key-index)>4){
          old.onload=null;old.onerror=null;cache.delete(key);
        }
      }
    },
    dispose(){
      live=false;
      for(const image of cache.values()){image.onload=null;image.onerror=null;}
      cache.clear();canvas.remove();
    },
  };
}
