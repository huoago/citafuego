import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';

export const metadata: Metadata = publicMetadata({
  title: 'Crear perfil personal gratis en Perú',
  description: 'Crea tu página personal gratis en CitaFuego: fotos, intereses y estilo de vida. Registro para mayores de 18 años.',
  path: '/crear-perfil',
});

export default function CrearPerfilPage() {
  redirect('/registro');
}
