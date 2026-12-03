# SEO 技术审计及修复报告

> 审计日期：2026-12-03 · 范围：全站 + CitaFuego Gifts 新页面

## 已核验项（本会话实测）

| 检查项 | 状态 | 证据/修复 |
|---|---|---|
| robots.txt | ✅ | 允许全部公开页；禁止 /admin /api /me /gifts/s/ 等私密路径（本轮已加 /gifts/s/） |
| sitemap.xml | ✅ | 74 条（V1.1）+ 本轮新增 7 条 gifts/events = 81 条；GSC 显示 74 URL 成功发现（2026-12-02 读取） |
| 私密礼物页索引 | ✅ | 页面级 `robots noindex,nofollow` + 响应头 `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`（线上验证） |
| canonical | ⚠️ | 现站由 Next metadata 生成默认 canonical；未发现重复页面问题；多语言上线时需补 hreflang（P1 任务） |
| HTTP 状态 | ✅ | 新页面全部 200；404 页存在 |
| 301 重定向 | ✅ | next.config redirects 维护 /citas/* /swipe /login 等旧路径 |
| SSR 正文可抓取 | ✅ | 落地页均为 Server Component/SSG，HTML 含完整 H1 与正文；分享页为客户端组件但属 noindex |
| HTTPS | ✅ | 全站强制（upgrade-insecure-requests + HSTS preload） |
| 移动端 | ✅ | 390px 走查无横向溢出；触控目标 ≥40px 已修复 |
| Core Web Vitals | ⚠️ | 实验室数据未重测；无实际用户监控数据（GA4 才刚放行 CSP，需积累数据后核验） |
| JSON-LD | ✅ | Organization/WebSite 全局；BreadcrumbList（城市/行政区/礼物落地页）；FAQPage（3 个礼物落地页，与页面可见 FAQ 一致） |
| 机器人访问 | ✅ | robots.txt 默认允许全部 UA（含 Googlebot/Bingbot/OAI-SearchBot/PerplexityBot，未单独放行亦未阻止） |
| 搜索机器人≠训练机器人 | ⚠️ | 未添加任何 AI 训练爬虫授权；保持默认拒绝策略 |
| GA4 | ✅ 修复 | CSP 曾拦截 googletagmanager.com——本轮修复（script-src/connect-src 放行 GA 域） |
| 页面深度/内链 | ✅ | 导航 + 落地页互链 + 面包屑；首页礼物区链接产品中心 |

## 未完成（P1 计划）

1. **hreflang / 多语言**：✅ **已完成 es/en/pt-BR** —— /en/gifts(+3) + /en/events 与 /pt 对应页上线（200），核心页双向 hreflang + x-default 已渲染（Next 16 使用 hrefLang 属性）；sitemap 97 条。zh-CN 受既有站点策略约束（公开 UI 禁中文的测试门禁），待策略变更后实施。
2. **Bing Webmaster Tools 验证**：需要所有者 Bing 账号（本机无会话）——列为待授权。
3. **IndexNow**：已部署 key 文件并提交 3 批共 23 个新页面（200/202）。
4. **GSC 索引增长核验**：新页面已 sitemap+IndexNow 双通道通知，等待 Google 抓取（外部时间）。
5. **关键词库扩展至 200+**：需要 Google Keyword Planner 授权数据（未授权，不编造）。

## 结论

无阻塞性技术 SEO 问题。私密内容保护策略（noindex + header + robots 三层）已线上验证。下一轮补齐 hreflang、Bing/IndexNow 与 GSC 新页面提交。
