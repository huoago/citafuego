import { PhotoComparison } from '@/components/astro/photo-comparison';
import { AstroToolPage } from '@/components/astro/tool-page';
import { FaceAtlasTool } from '@/components/astro/chinese-atlas';
import { chineseTools } from '@/lib/astro/chinese-tool-directory';
import { publicMetadata } from '@/lib/seo';

const {title,description,path} = chineseTools.face;
export const metadata = publicMetadata({title:title.es,description:description.es,path});

export default function Page() {
  return <AstroToolPage title={title} description={description}><PhotoComparison kind="face"/><FaceAtlasTool/></AstroToolPage>;
}
