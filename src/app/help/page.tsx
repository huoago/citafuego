import Link from 'next/link';
import { InteriorIntro } from '@/components/public/interior-intro';
export default function HelpPage(){return <main className="legalPage publicShowcase"><InteriorIntro theme="studio" title="¿Necesitas ayuda?"/><p>Desde cualquier perfil o chat puedes usar <b>Reportar</b> o <b>Bloquear</b>. El bloqueo es silencioso: la otra persona no recibe una notificación indicando quién la bloqueó.</p><p>Para problemas de seguridad consulta el <Link href="/safety">Centro de seguridad</Link>. Para privacidad y datos revisa <Link href="/privacy">Privacidad</Link>.</p></main>}
