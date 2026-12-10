import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'CitaFuego';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #7f1d1d 0%, #ea580c 55%, #f59e0b 100%)',
          color: '#fff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 64, height: 64, borderRadius: 32, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>🔥</div>
          <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: 1 }}>CitaFuego</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 56, fontWeight: 800, lineHeight: 1.1, maxWidth: 1000 }}>Personas reales. Citas reales.</div>
          <div style={{ fontSize: 26, opacity: 0.9, marginTop: 16 }}>Regalos digitales · Astrología · Herramientas gratis</div>
        </div>
        <div style={{ fontSize: 22, opacity: 0.8 }}>citafuego.com</div>
      </div>
    ),
    { ...size },
  );
}
