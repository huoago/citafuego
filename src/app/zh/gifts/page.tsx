import Link from 'next/link';
import type { Metadata } from 'next';
import { publicMetadata } from '@/lib/seo';
import { GiftsToolMatrix } from '@/components/gifts/gifts-tool-matrix';

export const metadata: Metadata = {
  ...publicMetadata({ title: '和朋友一起制作数字礼物 | CitaFuego',
    description: '免费制作惊喜日历、生日礼盒和节日贺卡。分享链接，邀请朋友留下祝福。',
    path: '/zh/gifts' }),
  alternates: { canonical: '/zh/gifts', languages: { 'es-PE': '/gifts', en: '/en/gifts', pt: '/pt/gifts', 'zh-Hans': '/zh/gifts', 'x-default': '/gifts' } },
};

export default function ChineseGifts() {
  return <main className="legalPage" lang="zh-Hans">
    <h1>和朋友一起制作数字礼物</h1>
    <p>创建惊喜日历、生日礼盒或节日贺卡。分享链接，邀请朋友留言，到约定的日期拆开祝福。</p>
    <Link className="ctaButton" href="/gifts/crear">开始制作</Link>
    <p>部分制作工具暂时使用西班牙语。</p>
    <GiftsToolMatrix/>
  </main>;
}
