import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get('title') || 'CitaFuego').slice(0, 120);
  const subtitle = (searchParams.get('subtitle') || 'Regalos digitales · Astrología · Herramientas gratis').slice(0, 180);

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
          <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 1 }}>CitaFuego</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 52, fontWeight: 800, lineHeight: 1.1, maxWidth: 1000 }}>{title}</div>
          <div style={{ fontSize: 25, opacity: 0.92, marginTop: 16, maxWidth: 1000 }}>{subtitle}</div>
        </div>
        <div style={{ fontSize: 22, opacity: 0.8 }}>citafuego.com</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
