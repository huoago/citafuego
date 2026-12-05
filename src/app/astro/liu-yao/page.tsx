import { AstroToolPage } from '@/components/astro/tool-page';
import { LiuYaoTool } from '@/components/astro/chinese-oracle';
import { chineseTools } from '@/lib/astro/chinese-tool-directory';
import { publicMetadata } from '@/lib/seo';

const {title,description,path} = chineseTools.liuYao;
export const metadata = publicMetadata({title:title.es,description:description.es,path});

export default function Page() {
  return <AstroToolPage title={title} description={description}><LiuYaoTool/></AstroToolPage>;
}
