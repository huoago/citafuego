import Link from 'next/link';
import {ChristmasCountdown} from '@/components/gifts/christmas-countdown';

// Home-page gifts promo. Family-friendly, isolated from the adult dating
// surfaces: no adult content or links to it appear here.
export function GiftsHomePromo(){
  return <section className="giftsHomePromo" aria-label="Calendario de Adviento con Amigos">
    <div className="giftsHomePromoCopy">
      <p className="eyebrow">🎁 CitaFuego Gifts · Gratis</p>
      <h2>Calendario de Adviento con Amigos</h2>
      <p>Crea tu calendario de Navidad gratis, invita a tus amigos a dejar mensajes secretos y descubre una nueva sorpresa cada día.</p>
      <p className="giftsHomePromoCountdown"><ChristmasCountdown/></p>
      <div className="marketingActions">
        <Link className="ctaButton" href="/gifts/crear?tpl=advent_christmas_24">Crear mi calendario gratis</Link>
        <Link className="ghostButton" href="/gifts">Ver todos los regalos</Link>
      </div>
      <p className="giftsHomePromoMeta">Sin registro · Una casilla por día hasta Navidad · También: Año Nuevo, cumpleaños y cápsulas del tiempo</p>
    </div>
    <div className="giftsHomePromoVisual" aria-hidden="true">
      <div className="giftDoor doorA"><span>1</span></div>
      <div className="giftDoor doorB"><span>2</span></div>
      <div className="giftDoor doorC"><span>24</span></div>
    </div>
  </section>;
}
