# CitaFuego Gifts 产品需求文档（PRD）

> 版本：V1.0-P0 · 2026-12-03 · 状态：P0 已上线（免费核心），P1/P2 计划
> 原则：真实后端、不虚构数据、免费核心完整可用、付费在支付验证前保持关闭。

## 1. 产品定位

CitaFuego Gifts：多人互动数字礼物平台（Digital Gifts / Social Surprise / Personalized Gifts）。
核心玩法：**一个人创建 → 分享链接 → 朋友们留秘密留言 → 按日期解锁**。默认语言 es-PE，后续 es/en/pt-BR/zh-CN。
与现有 CitaFuego 个人资料业务在导航、数据权限、审核、统计上**完全隔离**；家庭友好内容与成人内容互不导流。

## 2. 核心机制（P0 已实现并线上验证 13/13）

| 能力 | 规则 |
|---|---|
| 匿名创建 | 无需注册；48 字符高强度创建者令牌（只显示一次，服务端只存 sha256）；可选 Google 绑定（后续） |
| 留言 | ≤200 字符；每人每项目 ≤3 格（commercial_config `gift_max_slots_per_author`）；匿名可选；免费表情/贴纸；会话级 5 条/分钟限流 |
| 并发保护 | `unique(slot_id)` + ON CONFLICT，同一格只接受一条 |
| 定时解锁 | 服务端 `unlock_at` 校验；**未到时间正文不出库**（公开/管理/API/HTML 全路径封存）；修改设备时间或直接调 API 均无效 |
| 管理 | 创建者令牌验证 + 10 次失败锁定 15 分钟；可删留言/归档项目 |
| 分享 | WhatsApp/Facebook/Messenger/Telegram/X/原生/复制（海报+二维码 P1） |
| 统计 | 分享渠道、链接点击、创建/留言事件（会话哈希，无个人信息） |
| 隐私 | 分享页 noindex + robots.txt 禁止 /gifts/s/；RLS 无策略，一切经 RPC |

## 3. 产品线（模板引擎共用）

- **P0 已上线**：圣诞倒数日历（24/12/7 天）、新年愿望墙、生日惊喜盒、新年倒计时 7 天、生日倒计时 7 天、时间胶囊、秘密情书、友情纪念册、情人节惊喜盒、秘鲁 Fiestas Patrias 墙（12 模板，全部免费）
- **P1**：情人节惊喜礼盒（升级）、生日倒数（升级）、周年纪念、母亲节/父亲节墙、多语言（es/en/pt/zh + hreflang）、全球节日数据库（24 个月 15+ 国）、付费 SKU（支付验证后开启）、分享海报+二维码、裂变奖励（贴纸/皮肤，不跨业务发放）
- **P2**：婚礼墙、毕业册、离职卡、团队墙、企业礼物、AI 歌曲/语音/视频（仅授权+成本明确后）、高清纪念册导出

## 4. 付费商品（测试价，支付验证前 inactive）

| SKU | USD | PEN | 状态 |
|---|---|---|---|
| GIFT_STICKERS_PREMIUM 高级贴纸 | 0.99 | 3.70 | inactive |
| GIFT_WRAP_PREMIUM 高级包装 | 1.99 | 7.40 | inactive |
| GIFT_THEME_EXCLUSIVE 专属主题 | 2.99 | 11.10 | inactive |
| GIFT_GOLD_CALENDAR 金色日历 | 4.99 | 18.50 | inactive |
| GIFT_KEEPSAKE_HD 高清纪念册 | 4.99 | 18.50 | inactive |
| GIFT_AI_SONG AI 歌曲 | 6.99 | 25.90 | inactive（未接入 AI） |
| GIFT_AI_VIDEO AI 视频 | 9.99 | 37.00 | inactive（未接入 AI） |
| GIFT_GROUP_BOX 多人礼盒 | 14.99 | 55.50 | inactive |

支付要求：后端订单、服务端价格校验、webhook 签名、金额币种校验、幂等、权益发放、退款记录——复用现有 `gift_orders/gift_entitlements` 与平台既有 PayPal 经验；**凭据未验证前不展示可支付按钮**。

## 5. 页面与 SEO

- 公开：/gifts、/gifts/crear、/gifts/christmas-advent-calendar、/gifts/new-year-wishes、/gifts/birthday-surprise、/events、/events/peru（sitemap +7）
- 私密：/gifts/s/[slug]（+ /admin）noindex + robots 禁止
- 结构化数据：FAQPage（落地页）+ BreadcrumbList + 全局 Organization/WebSite
- GEO：llms.txt（P1）、AI 可引用内容（定义/价格/免费范围/步骤/FAQ 直答，已内置）

## 6. 运营与增长

- 节日前 60/30/14/7 天分阶段推广（P1 自动化）
- 首页活动区 + 倒计时（P1 增强）
- 裂变闭环：创建→分享→留言→自建（"Crear mi propio regalo" 已内置）
- 数据报表：真实事件统计，后台 gift_admin_stats 已就绪

## 7. 非目标（本阶段明确不做）

- 不购买新域名/服务器/AI API/广告；不接入未经授权的 AI；不做真实扣款测试；不自动群发；不批量生成低质 SEO 页面；不改动现有个人资料业务。
