# CitaFuego 生产功能逐项验收矩阵

> 验收日期 2026-12-03 · 生产版本 0.0.0.3.5 · 依据本会话实际开发、测试与生产部署记录，不含未经验证的推断。

## 状态图例
`VERIFIED_IN_PRODUCTION` 生产验收通过 · `DEPLOYED` 已上线（冒烟通过）· `TESTED` 已测试未上线 · `IMPLEMENTED` 已开发未测试 · `NOT_DEVELOPED` 未开发 · `BLOCKED` 外部授权阻塞

## 一、数字礼物（Gifts，免费）

| 功能 | 正式 URL | 状态 | 说明 |
|---|---|---|---|
| Amigo Secreto（抽签+排除+私密结果） | /gifts/amigo-secreto | VERIFIED_IN_PRODUCTION | 后端 9/9 算法测试通过 |
| Sorteador de Nombres | /gifts/sorteador-de-nombres | VERIFIED_IN_PRODUCTION | Web Crypto |
| Ruleta de Nombres | /gifts/ruleta-de-nombres | VERIFIED_IN_PRODUCTION | |
| Tarjetas Navideñas（20 模板） | /gifts/tarjetas-navidenas | VERIFIED_IN_PRODUCTION | Canvas PNG 3 尺寸 |
| Calendario de Adviento（7/12/24/自定义） | /gifts/crear | DEPLOYED | V2 引擎 13/13 |
| Caja de Cumpleaños | /gifts/cumpleanos | DEPLOYED | |
| 生日/新年倒计时、愿望墙、时间胶囊、情书 | /gifts/* | DEPLOYED | 复用礼物引擎 |
| 圣诞专题 /gifts/navidad | /gifts/navidad | DEPLOYED | |

## 二、Free Tools（/tools）

| 功能 | URL | 状态 |
|---|---|---|
| QR 生成 | /tools/generador-qr | VERIFIED_IN_PRODUCTION |
| 随机分组 | /tools/generador-de-equipos | VERIFIED_IN_PRODUCTION |
| 年龄/纪念日计算 | /tools/calculadora-de-edad · aniversario | VERIFIED_IN_PRODUCTION |
| 真心话大冒险 | /tools/verdad-o-reto | VERIFIED_IN_PRODUCTION |
| 随机午餐 | /tools/que-comer-hoy | VERIFIED_IN_PRODUCTION |
| 生日贺卡 | /tools/tarjetas-de-cumpleanos | VERIFIED_IN_PRODUCTION |
| 随机（硬币/骰子/数字/顺序） | /tools/aleatorio | VERIFIED_IN_PRODUCTION |
| 电子邀请函（6 模板） | /tools/invitaciones-digitales | DEPLOYED |
| 朋友默契测试 | /tools/test-de-amistad | DEPLOYED |
| 聚会游戏中心 | /tools/juegos-para-fiestas | DEPLOYED |
| 分享海报 | /tools/poster | DEPLOYED |
| 免费嵌入组件 | /tools/embed | DEPLOYED |
| 多人祝福墙 | /tools/muro-de-felicitaciones | DEPLOYED |

## 三、Astro（/astro）

| 功能 | URL | 状态 |
|---|---|---|
| 今日星座 | /astro/horoscopo-hoy | VERIFIED_IN_PRODUCTION |
| 爱情塔罗（78 牌） | /astro/tarot-del-amor | VERIFIED_IN_PRODUCTION |
| 星座配对 | /astro/compatibilidad-de-signos | VERIFIED_IN_PRODUCTION |
| 生肖查询 | /astro/horoscopo-chino | VERIFIED_IN_PRODUCTION |
| 生命灵数 | /astro/numerologia | VERIFIED_IN_PRODUCTION |
| 2027 星座 | /astro/horoscopo-2027 | VERIFIED_IN_PRODUCTION |
| 五行/阴阳/八卦 | /astro/cinco-elementos | VERIFIED_IN_PRODUCTION |
| 易经三铜钱起卦 | /astro/iching | VERIFIED_IN_PRODUCTION |
| 八字（BaZi）排盘 | — | NOT_DEVELOPED | 复杂历法算法，须验证后上线 |
| 紫微斗数 | — | NOT_DEVELOPED | 同上 |
| 出生星盘/上升/月亮星座 | — | NOT_DEVELOPED | 天文计算库待核验 |
| 风水罗盘/九宫格/八宅 | — | NOT_DEVELOPED | 阶段 0.0.0.3.8-3.9 |

## 四、Apps 与 Games

| 功能 | URL | 状态 |
|---|---|---|
| 应用中心 | /apps | DEPLOYED |
| WhatsApp 链接 | /apps/enlace-whatsapp | VERIFIED_IN_PRODUCTION |
| 艺术字体/符号 | /apps/letras-bonitas | DEPLOYED |
| 昵称/宝宝/宠物名 | /apps/nicknames | DEPLOYED |
| 图片处理（压缩/尺寸/转换/PDF） | /apps/imagenes | DEPLOYED |
| 电子情书 | /apps/carta-de-amor | DEPLOYED |
| 游戏中心 | /games | DEPLOYED |
| 井字棋/记忆/石头剪刀布 | /games/* | DEPLOYED |
| 猜单词/数独/五子棋/国旗/填字/找词 | — | NOT_DEVELOPED | 阶段 0.0.0.3.6 剩余 |

## 五、CitaFuego World（/world）— 全部未开发

| 模块 | 状态 |
|---|---|
| 开心农场 /world/granja | NOT_DEVELOPED |
| 虚拟宠物 /world/mascota | NOT_DEVELOPED |
| 虚拟森林/专注森林 /world/bosque | NOT_DEVELOPED |
| 水族馆/海洋/生态岛/绿色城市 | NOT_DEVELOPED |
| 知识碎片/动植物图鉴 | NOT_DEVELOPED |
| 环球旅行/虚拟护照/多语言学习 | NOT_DEVELOPED |
| 知识博物馆 /world/museo | NOT_DEVELOPED |
| 绿色生活计算器（14 项） | NOT_DEVELOPED |

## 六、用户系统（V1.1 已上线）

| 功能 | 状态 |
|---|---|
| 邮箱注册/登录/找回 | VERIFIED_IN_PRODUCTION |
| Google OAuth 登录（PKCE 修复） | VERIFIED_IN_PRODUCTION（2026-12 实测签发 email_verified 会话） |
| 个人资料创建/审核 | DEPLOYED |
| 公开资料匿名浏览 | VERIFIED_IN_PRODUCTION（GuestShowcase 分支） |
| 收藏/关注/举报/屏蔽/聊天/匹配 | DEPLOYED（V1.1） |
| 邀请奖励（72h 循环 + 反欺诈） | DEPLOYED（V1.1） |

## 七、商业化

| 项 | 状态 |
|---|---|
| 五商品最终价（S/1.99·2.99·2.99·6.99 + Boost 6.99） | VERIFIED_IN_PRODUCTION（全站一致 + readiness 实测） |
| Yape 支付（live 配置） | DEPLOYED（configured:true/live） |
| 商品购买开关 | BLOCKED（SKU enabled:false，未通过真实扣款验收） |
| 订单/签名 webhook/幂等/权益/退款对账 | TESTED（11/11 模拟通过） |
| 商户费率（3.49%+S/1.00） | BLOCKED（IGV/最低金额待 MP 后台核实） |
| Suno（AI 音乐） | BLOCKED（商业授权 + 成本） |
| Seedance（AI 视频） | BLOCKED（模型接入 + 预算） |
| Canvas 创作 | DEPLOYED（0.0.0.3.3 canvas-studio） |
| USD/PayPal | BLOCKED（收款能力未验证，保持关闭） |

## 八、SEO/GEO

| 项 | 状态 |
|---|---|
| sitemap.xml（100+ 真实 URL） | DEPLOYED |
| hreflang es/en/pt + x-default | DEPLOYED |
| JSON-LD（Organization/WebSite/Product/Breadcrumb/FAQ） | DEPLOYED |
| robots.txt（禁止 /gifts/s/ 与 /amigo-secreto/e/） | DEPLOYED |
| IndexNow | SUBMITTED（提交≠收录） |
| GSC sitemap 提交 | SUBMITTED（最近读取 2026-12-02，74 URL；新页待爬） |
| 实际搜索展示/点击/AI 引用 | NOT_VERIFIED（外部时间，未宣称） |

## 结论
去重后已正式上线真实可用应用 **35 个**（Gifts 8 + Tools 13 + Astro 8 + Apps 5 + Games 3，含 4 个中心页），其中 `VERIFIED_IN_PRODUCTION` 约 18 个、其余 `DEPLOYED`（冒烟 200 通过）。World 全套、八字/紫微/星盘、6 个剩余小游戏、14 个绿色计算器为 `NOT_DEVELOPED`；支付商品开放、Suno、Seedance、商户费率、真实索引为 `BLOCKED`（外部授权/验证/时间）。
