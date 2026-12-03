# USD 支付阻塞及后续接入 + SEO/Google 收录 + GEO 引用验证（合并说明）

## 09 USD 支付阻塞
- 当前：**USD 收款能力未验证**（无 PayPal/国际信用卡凭据），PayPal readiness `configured:false`
- 商品目录支持多币种，但 USD 渠道关闭；国际用户可免费使用全部公开工具
- 后续（获授权后）：USD 商品价、PayPal/国际卡、国际回调、退款规则、币种校验、税费结算、真实收款验证
- **不显示无法支付的美元入口；不将美元参考价认定为已支持**

## 10 SEO 及 Google 收录
- 12 个工具独立页已上线（/gifts, /navidad, /amigo-secreto, /sorteador-de-nombres, /ruleta-de-nombres, /tarjetas-navidenas, /cumpleanos, /lista-de-deseos, /christmas-advent-calendar, /new-year-wishes, /birthday-surprise, /events 等）
- 每页独立 Title/Meta/H1/说明/步骤/隐私/FAQ + canonical + hreflang（es/en/pt）+ JSON-LD（Breadcrumb + FAQPage）
- sitemap 104 条；robots 允许公开页、禁止 /gifts/s/ 与 /gifts/amigo-secreto/e/
- GSC：sitemap 已提交（Google 侧重读为外部时间）；37 页已索引、新页待爬
- **区分**：已上线 / 已允许抓取 / 已提交索引 / 已抓取 / 已索引 / 已展示 / 已点击——无真实证据不宣称成功收录

## 11 GEO 优化及引用验证
- 品牌实体：Organization/WebSite JSON-LD 全局；llms.txt；FAQPage 与可见内容一致
- 机器人：robots 未阻止 Googlebot/Bingbot/OAI-SearchBot/PerplexityBot；未授权 AI 训练爬虫
- AI 可引用内容：产品定义/价格/免费范围/步骤/FAQ 直答已内置
- **实测（2026-12-03）**：检索 7 个指定词条，CitaFuego 尚未出现在通用搜索（新页面未索引，如实记录）；AI 平台专属引用需各平台可访问入口，未伪造
