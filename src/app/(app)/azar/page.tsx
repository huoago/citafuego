import { RandomLobby } from '@/components/random/random-lobby';
import { isModuleEnabled } from '@/lib/features/modules';
import { redirect } from 'next/navigation';
export default async function Page(){ if(!(await isModuleEnabled('SWIPE_ENABLED')))redirect('/explorar');return <section><div className="pageHeader"><p className="eyebrow">Conoce a alguien ahora</p><h1>Azar</h1><p className="muted">Elige texto, voz o video. Te conectamos con otro adulto con perfil activo disponible, sin exigir fotos ni verificación y sin mostrar ubicación exacta.</p></div><RandomLobby/></section>}
