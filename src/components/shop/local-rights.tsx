'use client';
import { SiteText } from '@/components/site-language';

export function LocalRights({onChange}:{onChange:(checked:boolean)=>void}) {
  return <label className="checkboxRow">
    <input type="checkbox" required onChange={e=>onChange(e.target.checked)}/>
    <SiteText copy={{
      es:'Tengo permiso para usar las fotos y los textos. Acepto que se procesen en mi dispositivo para crear este archivo.',
      en:'I have permission to use the photos and text and agree to processing on my device to create this file.',
      pt:'Tenho autorização para usar fotos e textos e aceito o processamento no meu dispositivo para criar o arquivo.',
      zh:'我有权使用这些照片和文字，并同意在本机处理以生成文件。'
    }}/>
  </label>;
}
