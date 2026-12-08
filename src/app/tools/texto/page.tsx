import { TextConverter } from '@/components/local-tools/converters';
import { ToolShell } from '@/components/local-tools/tool-shell';
import { publicMetadata } from '@/lib/seo';

export const metadata = publicMetadata({
  title: 'Convertir JSON, YAML, XML, CSV, Markdown y Base64',
  description: 'Convierte formatos de texto, Markdown a HTML o PDF, y codifica o decodifica Base64 en el navegador.',
  path: '/tools/texto',
});

export default function Page() {
  return <ToolShell current="texto"><TextConverter/></ToolShell>;
}
