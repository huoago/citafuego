import { ImageConverter } from '@/components/local-tools/converters';
import { ToolShell } from '@/components/local-tools/tool-shell';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Convertir, comprimir y redimensionar imágenes gratis',
  description: 'Convierte JPG, PNG, WebP, SVG e ICO, ajusta el tamaño y elimina fondos uniformes sin subir tus imágenes.',
  path: '/tools/imagenes',
});

export default function Page() {
  return <ToolShell current="imagenes"><ImageConverter/></ToolShell>;
}
