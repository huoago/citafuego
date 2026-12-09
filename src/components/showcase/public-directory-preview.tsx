'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { homeDirectoryCopy } from '@/lib/home-feature-copy';
import { SiteText } from '@/components/site-language';
import { InterfaceIcon } from '@/components/interface/icon';
import { AgeDeclarationCard } from './age-declaration-card';

type Row = {
  id: string;
  handle: string;
  display_name: string;
  city: string | null;
  district: string | null;
  photo_url: string | null;
  verified: boolean;
  is_boosted: boolean;
  photo_count: number;
};

export function PublicDirectoryPreview() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [needsAge, setNeedsAge] = useState(true);
  const host=useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const node=host.current;if(!node)return;
    const controller=new AbortController();
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      observer.disconnect();
      void fetch('/api/access/age',{cache:'no-store',signal:controller.signal})
      .then(r=>r.ok?r.json():null)
      .then((status:{confirmed?:boolean}|null)=>{
        if(!active||!status?.confirmed)return null;
        return fetch('/api/profiles/public?limit=8', { cache: 'no-store',signal:controller.signal })
      .then((response) => (response.ok || response.status === 403 ? response.json() : null))
      })
      .then((data: { profiles?: Row[]; error?: string } | null) => {
        if (active && data?.error === 'age_confirmation_required') setNeedsAge(true);
        if (active && data && Array.isArray(data.profiles) ) {setRows(data.profiles.slice(0, 8));setNeedsAge(false);}
      })
      .catch(() => null);
    },{rootMargin:'200px'});
    observer.observe(node);
    return () => {active = false;controller.abort();observer.disconnect();};
  }, []);

  if (needsAge) return <div ref={host}><AgeDeclarationCard returnPath="/"/></div>;
  if (!rows) return null;
  if (!rows.length) return <div className="directoryEmpty" data-public-directory-empty>
    <InterfaceIcon name="people"/>
    <p><SiteText copy={homeDirectoryCopy.empty}/></p>
  </div>;

  return (
    <section className="publicDirectoryPreview" aria-label="Perfiles públicos recientes" data-public-directory-preview>
      <div className="publicDirectoryPreviewHeader">
        <h2>Perfiles públicos en Perú</h2>
        <Link href="/explorar">Ver todos</Link>
      </div>
      <div className="publicDirectoryPreviewGrid">
        {rows.map((row) => (
          <Link className="publicDirectoryPreviewCard" href={`/perfil/${row.handle}`} key={row.id}>
            {row.photo_url ? <Image src={row.photo_url} alt={`Foto de ${row.display_name}`} fill sizes="(max-width: 620px) 50vw, 25vw" unoptimized /> : <span className="publicDirectoryPreviewPlaceholder" aria-hidden="true">{row.display_name.slice(0, 1).toUpperCase()}</span>}
            <span className="publicDirectoryPreviewName">{row.display_name}{row.verified ? ' ✓' : ''}{row.is_boosted ? ' · Promocionado' : ''}</span>
            <span className="publicDirectoryPreviewMeta">{[row.district, row.city].filter(Boolean).join(', ')}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
