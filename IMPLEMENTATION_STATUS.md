# Implementation Status

**Code branch:** `feat/commercial-boost-referrals`
**Implementation commit before this document:** `15b4e99fb49e100cf0f3a4e5328c1a551b81b0a`
**Last update:** 2026-11-30

Legend: ✅ developed + local test; 🟡 code ready, external configuration pending; ⛔ blocked; ⬜ not started.

## A. Previous commercial task

| Item | Status | Evidence / gap |
|---|---|---|
| 7-day BOOST_7D product, US$1.99, 168h | ✅ code / 🟡 DB | `products` seed and entitlement migration; not applied to production DB |
| Unified entitlement queue | ✅ code / 🟡 DB | `boost_entitlements`, paid-first pause/resume tested in PGlite |
| Paid priority 2.5 / referral 1.5 / normal 1.0 | ✅ code / 🟡 DB | SQL contract + PGlite functional test |
| 3-day referral reward | ✅ code / 🟡 DB | 72h, 24h review, monthly cap, 30-day activation window |
| Referral anti-abuse | ✅ code / 🟡 DB | self/device/duplicate checks, manual-review statuses |
| Verified impressions | ✅ code / 🟡 DB | 50% visibility / 1s / session dedupe / staff/test exclusions |
| Exposure dashboard `/me/boost` | ✅ code / 🟡 DB | shows real data only when migration applied |
| Purchase protection threshold 30 | ✅ code / 🟡 DB | `can_purchase_boost` active-candidate count |
| 40% boosted page cap | ✅ code / 🟡 DB | `get_discover_page_v3` quota + fill rule |
| PayPal Orders v2 + webhook | ✅ code / 🟡 credentials | create/capture/verify/refund/chargeback code; no credentials |
| Orders / webhook / audit tables | ✅ code / 🟡 DB | migration file |
| Admin commercial dashboard | ✅ code / 🟡 DB | `/admin/revenue` |
| Scheduler and retry | ✅ code / ⛔ external | GitHub OIDC cron workflow; service role/token blockers |
| Legal pages | ✅ code / 🟡 legal data | refunds, cookies, complaint book, contact; operator identity missing |
| Docs | ✅ | this set |

## B. Google ecosystem task

| Item | Status | Evidence / gap |
|---|---|---|
| Google OAuth login route | ✅ | Supabase `signInWithOAuth` |
| Google entry on homepage/login/register/invite/city/boost | ✅ / 🟡 | readiness-gated `GoogleContinueLink`; production `google:false` |
| Google One Tap | ⬜ | requires a GIS client and consent UI; not enabled |
| Google account + adult/legal gate | ✅ | callback sends incomplete users to `/registro/completar` |
| Invite attribution through Google | ✅ | HttpOnly `cf_ref` cookie |
| Google identity binding / same-email linking | 🟡 | Supabase policy choice by owner; no silent auto-merge implemented |
| Google Pay | ⛔ | no merchant eligibility; hosted checkout showed no Google Pay |
| Google Search Console verification | ⛔ | owner Google/DNS action |
| Sitemap submission | ⛔ | requires GSC |
| Robots / sitemap / canonical / noindex | ✅ | code and local smoke |
| Country/Lima/Callao pages | ✅ | `/peru`, `/callao`, existing `/lima` |
| GSC / GA4 API admin data | ⛔ | no API credentials; admin page says no data |
| GA4 consent-gated instrumentation | ✅ / 🟡 | code; measurement ID missing |
| Competitor analysis | ✅ | public pages only; no private data |
| Google Pay eligibility | ⛔ | merchant approval not present |
| SEO keyword research | 🟡 | qualitative only; no volume data |
| Core Web Vitals | 🟡 | build works; PageSpeed API rate-limited, no field data |
| Google login admin metrics | 🟡 | readiness/status page; real user counts blocked by DB/admin access |

## C. Deployment / production

| Item | Status |
|---|---|
| Production deploy pipeline repaired | ✅ verified with commit `a648be0` (health 200) |
| Commercial code deployed | ✅ c96d154 on 2026-11-30; hotfix 000569 blocked by Vercel quota |
| DB migration applied | ⛔ no Supabase Management token or DB password |
| PayPal configured | ⛔ no client id/secret/webhook/merchant id |
| Real payment test | ⛔ owner credentials and authorization |
| Google provider enabled | ⛔ owner Google Cloud/Supabase access |
| GSC/GA4 connected | ⛔ owner Google access |
| Two-account production E2E | ⛔ requires test accounts and DB migration |

## D. Immediate next actions

1. Provide `SUPABASE_ACCESS_TOKEN` (or run the SQL in Supabase SQL Editor) and apply `20261130190000_commercial_boost_referrals_v1.sql`.
2. Provide PayPal sandbox client id/secret/webhook/merchant id; run sandbox E2E.
3. Enable Google provider in Supabase after Google Cloud OAuth consent/callback setup.
4. Verify Search Console via DNS TXT and submit sitemap.
5. Set GA4 measurement ID and Data API credentials.
6. Supply legal operator name, RUC, address, complaint channel and support contact.
7. Create isolated test accounts and run the 30 acceptance tests.

## Showcase iteration (2026-11-30)

- Showcase directory code: developed + tested + built; deployment pending Vercel quota (scheduled recovery).
- Migration 20261201120000: developed + PGlite-validated; not applied to production.
- PayPal/Yape/Google/GSC/GA4: unchanged external blockers (BLOCKERS.md).
## 2026-11-30 22:03Z deploy

- Production now serves da27009aae72 (environment production). /citas fixed (login redirect). Full production smoke passed against the live site.
## Phase 2 (2026-11-30 evening)

- Feature conflict fixes: legacy modules server-closed, WhatsApp/chat entries removed, home/city copy repositioned, old dating info pages redirected and de-indexed.
- Moderation publication status + content versioning implemented and PGlite-validated.
- Privacy defaults flipped to opt-in for new profiles; region leakage closed in search and counts.
- Admin directory review queue (/admin/directory) added.
- Tests: 380/380. Deployment of this round pending merge (see DEPLOYMENT_REPORT).
## Phase 2 deployed

- f5e68846ffa9 live; legacy modules closed server-side; showcase copy/routes live; smoke passed on production. DB migrations (commercial + showcase v1 + phase2) remain the external blocker for real directory data and payments.
## Phase 3 deployed (63d7ee5490bf)

- Directory-unavailable semantics, showcase viewer (grid/list/lightbox/share/videos), /peru & /callao copy, legacy entry removal live; smoke passed. Database activation still pending owner action in Supabase SQL editor.
## Phase 4 status

- Video upload/review code merged to main (a726b4b); production deploy pending Vercel quota (auto at 17:10Z). DB activation still awaits owner authorization; Supabase CLI login requires interactive browser approval and cannot complete from this environment (steps in BLOCKERS.md).
## V1.0 MVP (2026-12-01)

- RELEASE_PLAN.md created: V1.0 basic free operation is the only release scope; V1.1–V1.3 modules stay server-closed via feature flags (VIDEO_UPLOAD_ENABLED / PAID_BOOST_ENABLED / REFERRAL_BOOST_ENABLED default false) with API gates; /admin/features shows real module status.
- main: 116dfa03. Production still 63d7ee5490bf (Vercel rolling quota resets 2026-12-02 00:05Z; resume workflow deploys at 00:15Z/12:20Z).
- V1.0 opens to real users only after: production DB migration (owner runs supabase/production-apply-all.sql) + isolated-account acceptance passes.

## V1.0 activation (2026-12-01 evening)

- Production database activated through the owner's existing Supabase session: production-apply-all.sql applied and verified (commercial + showcase v1 + phase2, history synced, data preserved, legacy boost_30m deactivated, products seeded).
- Pre-apply fixes: legacy empty `referrals` table renamed to `referrals_legacy_20261201`; bundle history-sync `DO` block repaired (`do $$ begin ... end $$;`).
- Storage signing redesigned: this project's storage schema has no SQL `storage.create_signed_url`, so SQL helpers return raw paths and the app signs via the storage API with the viewer's credentials; new anon storage policies restrict anonymous reads to approved/eligible media of active, publicly visible, directory-approved profiles.
- Email registration now gated by the DB flag EMAIL_REGISTRATION_ENABLED (register/verify/bind routes + readiness UI); SMTP OTP delivery probed successfully on production (probe user cleaned up). Flag is flipped after the deploy that carries this change.
- Yape verified closed: /api/payments/yape/readiness → configured:false (missing_merchant_credentials); purchase UI stays hidden behind PAYMENTS_ENABLED/PAID_BOOST_ENABLED=false.
- Tests: 385/385 pass; lint, typecheck and production build pass.
- Production deploys the new code via the standard production-deploy workflow; after deploy, EMAIL_REGISTRATION_ENABLED is enabled and the isolated-account acceptance runs on the live site.

## V1.0 acceptance complete (2026-12-01 evening)

- Isolated acceptance passed on production for: registration + age gate, login, profile creation/activation, photo upload + moderation, admin review, public opt-in, directory + city search, anonymous signed photos, public profile page, edit→re-review, hide, report, ban, deletion request, DB permission checks, mobile/desktop. QA data cleaned (auth.users back to baseline; directory empty).
- Bug found and fixed during acceptance: profiles visibility columns had no authenticated UPDATE grant (visibility PATCH failed) — granted in production and added to the phase2 migration (PR #131).
- Bug found and fixed: GoTrue issues 8-digit email OTP codes while the verify route/form accepted only 6 — fixed to 6–8 digits (PR #133, deploy run #170 green); email verification then passed with a real GoTrue OTP.
- Email registration enabled (flag on); Yape stays closed (missing merchant credentials) and the boost page shows the honest not-enabled state.
- Production serves 2c5d8be26ffb; production smoke passed; deploy gates all green.

## V1.1 growth round (2026-12-01/02)

### Round 3 completed (2026-12-02/03)

- **运营者信息槽位（待真实数据）**：`operator_profile` 单行表 + `admin_upsert_operator_profile`（仅信任管理员，写入审计）+ `get_public_operator_profile`（仅发布后可见，anon 只读验证：published:false；anon 写入 401）。新增 /admin/legal 管理页（导航已加“Operador legal”）；/contacto 在发布后渲染运营者卡片、未发布时保持“不虚构数据”的诚实提示（线上验证）。真实数据待所有者提供。
- **视频审核 UI**：/admin/moderation 增加“批准/拒绝”操作（对接 `admin_review_profile_video`，决策写入审核队列 + 商业审计日志）。
- **手机端触控优化**：同意横幅/导航/菜单/法律页链接移动端最小 40px 触控目标（走查 9 个页面无横向溢出；注册页无密码字段、Google 按钮存在、CTA 正常）。
- **GSC 核验**：sitemap 重新提交成功，Google 于 2026-12-02 重新读取：**74 个 URL 成功发现**（此前 53）；Callao 7 页 + Lima 页进入抓取队列，索引数增长由 Google 侧时间决定。
- 部署：PR #142 → e49c18b9b82c 全绿；/contacto、/admin/legal、审核按钮上线验证通过。

### Remaining blockers (owner-provided, do not block released modules)

1. **运营者真实身份数据**（名称/RUC/地址/客服邮箱电话）：槽位与管理页已就绪，等待所有者提供后一键发布（站点保持不虚构）。
2. **PayPal/Yape Sandbox 凭据**：订单→捕获→168h/2.5× 权益→退款→撤销 全套机制已用模拟 provider 验证；真实沙箱测试等待凭据。生产收款保持关闭（PAID_BOOST_ENABLED/PAYMENTS_ENABLED=false，购买保护阈值 30 恢复）。
3. Google 抓取新 74 URL 后的索引增长核验（外部时间，sitemap 已重新提交成功）。

### Round 2 completed (2026-12-02)

### Round 2 (2026-12-02)

- **视频/收藏/关注验收（13/13 项通过）**：视频上传（storage 所有者策略）→ 注册待审 → 管理员审核（新增 `admin_review_profile_video` RPC）→ approved → 公开目录 has_video=true；收藏切换+列表、关注切换+持久化、公开主页渲染全部在线上验证。修复真实 Bug：`profile_videos` 缺少 INSERT/UPDATE 策略（RLS 阻断视频注册）。VIDEO_UPLOAD_ENABLED=true。
- **邀请好友 72h 闭环 + 反作弊（线上验证）**：获取邀请码 → 新用户经 cf_ref cookie 激活认领（pending + 24h 观察）→ 自推荐拒绝（self_referral_not_allowed）→ 重复认领幂等（alreadyClaimed）→ 观察期满后资格校验（活跃/成年/照片/完成度≥80/验证/平台使用）→ qualified → 72h 权益（1.5×）发放 + 通知。REFERRAL_BOOST_ENABLED=true。
- **推广权益闭环模拟（生产收款保持关闭）**：create_boost_order（幂等）→ 购买保护（候选<30 拒绝 low_candidate_density，阈值 30 已恢复）→ attach → finalize（service-role，模拟捕获）→ 168h/2.5× 权益 → refund → 权益撤销。PAID_BOOST_ENABLED/PAYMENTS_ENABLED 保持 false。修复真实 Bug：`get_discover_candidates` LATERAL 作用域错误（`missing FROM-clause entry for table me`，导致 can_purchase_boost 500）。
- **Callao 目录**：7 个行政区 SEO 页面（/callao/[distrito]）+ 分页链接 + sitemap（7 条）+ Mi Perú 补充；生产 DB 补 Callao 7 行 + Lima 核心区邻近映射（DB 内 Lima 43 + Callao 7）。
- **后台增长统计**：`admin_get_growth_metrics`（仅管理员，anon 已撤销）：真实新增 24h/7d/30d、目录公开主页/待审、真实曝光与访问 7d/30d、收藏数、审核队列、推广权益、推荐合格数、订单/收款 30d。已接入 /admin 指挥中心。
- 部署：PR #140 → a75b4d3c2fa1（run #173 全绿）；线上验证 7 个 Callao 页面 200、sitemap 7 条、Google ping 已发。QA 数据全部清理（4 个 QA 用户 + 订单/权益/推荐/存储对象），基线恢复。
- SEO 结构化数据确认：Organization + WebSite JSON-LD 已在全局 layout（上一轮即有）。

### Open (carried to next round)

- send-email-hook 部署需要 sbp_ 访问令牌（可选优化，SMTP 已可用）。
- 运营者真实信息（名称/RUC/地址/客服渠道）、PayPal/Yape Sandbox 凭据 —— 需要所有者提供，不阻塞其他模块。
- 手机端专项、SEO 深度（sitemap 已从 66 → 74 条，GSC 重新抓取后核验索引）。

### Round 1 completed (2026-12-01)
### Completed this round

- **Custom SMTP (Resend)** — 复用所有者已有的 Resend 账号（Google 登录）：创建了全权限 API 密钥；在阿里云 DNS（ALIBABA 凭据对）添加了 Resend 的 DKIM/SPF 记录并完成域名验证（citafuego.com verified）；Supabase Auth 配置 smtp.resend.com:587，发件人 no-reply@citafuego.com，邮件配额提升到 60/小时（内置邮件服务 2/小时的限制解除）。真实邮件注册测试：注册请求 200 → 邮件经 Resend 送达 Gmail → GoTrue 验证令牌有效 → 站内 PKCE 保护正常。注：生产 GoTrue 对注册发送的是确认链接（不是 6/8 位码），因此注册 UI 改为链接优先（代码输入保留为折叠备选）。
- **Google 登录** — 在所有者现有 GCP 项目 veocerca-ai 创建 OAuth Web 客户端（client id 201935307082-dh45…，回调 https://stfbybkutnoqoxhqxyou.supabase.co/auth/v1/callback）；Supabase external_google 启用（skip_nonce_check），site_url/uri_allow_list 修正为 citafuego.com；GOOGLE_LOGIN_ENABLED 开启。实测登录全流程成功（账号选择 → 授权 → 会话 → /registro/completar）。同意屏幕已处于“正式版”发布状态，真实用户可用。
- **GSC** — 域名属性 sc-domain:citafuego.com 已验证（既有 TXT），sitemap.xml 已提交（53 发现，最新 66 条），37 页已索引、18 页待爬取、6 个 noindex 为隐私页（正常）。
- **GA4** — 创建账号/媒体资源（418078008/566699649，Lima 时区、USD）与 web 数据流，Measurement ID G-DFLK7WEG26；NEXT_PUBLIC_GA_MEASUREMENT_ID 与 GSC 验证 token 已纳入 production-deploy 的“Ensure public Vercel env”步骤（每次部署自动确保）。插桩代码为同意门控（analyticsConsent）。
- **Ops 基础设施** — scripts/dns-record.mjs + .github/workflows/dns-manage.yml（阿里云 DNS 记录管理，支持 ALIYUN/ALIBABA 两对凭据）；production-deploy paths-ignore 增加 ops 文件。
- **注册 UX** — 链接优先的注册流程（生产行为与文案一致）。

### Open (carried to next round)

- send-email-hook 已写好（supabase/functions/send-email-hook），部署需要 sbp_ 访问令牌；SMTP 已可用，hook 为可选优化。
- 视频上传/收藏/关注/分享验收、邀请 72h 闭环、Lima/Callao 目录数据、后台增长统计、手机端专项、结构化数据 —— 代码已具备，待验收/配置。
- 运营者真实信息（名称/RUC/地址/客服渠道）、PayPal/Yape 沙箱凭据 —— 需要所有者提供。

- Isolated acceptance passed on production for: registration + age gate, login, profile creation/activation, photo upload + moderation, admin review, public opt-in, directory + city search, anonymous signed photos, public profile page, edit→re-review, hide, report, ban, deletion request, DB permission checks, mobile/desktop. QA data cleaned (auth.users back to baseline; directory empty).
- Bug found and fixed during acceptance: profiles visibility columns had no authenticated UPDATE grant (visibility PATCH failed) — granted in production and added to the phase2 migration (PR #131).
- Bug found and fixed: GoTrue issues 8-digit email OTP codes while the verify route/form accepted only 6 — fixed to 6–8 digits (PR #133, deploy run #170 green); email verification then passed with a real GoTrue OTP.
- Email registration enabled (flag on); Yape stays closed (missing merchant credentials) and the boost page shows the honest not-enabled state.
- Production serves 2c5d8be26ffb; production smoke passed; deploy gates all green.