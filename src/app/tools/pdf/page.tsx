import { PdfConverter } from '@/components/local-tools/converters';
import { ToolShell } from '@/components/local-tools/tool-shell';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Convertir, unir, dividir y comprimir PDF gratis',
  description: 'Convierte PDF a Word con OCR local en español o inglés. Crea, une, divide y comprime documentos en tu navegador.',
  path: '/tools/pdf',
});

export default function Page() {
  return <ToolShell current="pdf"><PdfConverter/></ToolShell>;
}
