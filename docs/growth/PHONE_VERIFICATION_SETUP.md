# 手机短信验证打通清单（Twilio）

> 现状已实测：Supabase auth 里 `sms_provider="twilio"`（名字已填）但 **Twilio 三个凭证全空**，`external_phone_enabled=false`。所以短信 OTP 现在发不出去。按下面步骤补齐即可打通。

## 一、你要做的（3 步）

### 1. Twilio 建号拿凭证
去 [twilio.com](https://www.twilio.com) 注册（免费试用即可），拿到 3 个值：
- `Account SID`（形如 `ACxxxxxxxx`）
- `Auth Token`
- `Message Service SID`（在 Messaging → Services 建一个，形如 `MGxxxxxxxx`；或用 `Verify Service SID` 走 Verify 通道）

### 2. 填进 Supabase（二选一）
- **A. 你自己填**：Supabase Dashboard → Authentication → Providers → Phone → 选 Twilio，填 Account SID / Auth Token / Message Service SID
- **B. 我帮你填**：把 3 个值给我，我通过 Supabase 管理接口写入 auth config（字段名：`sms_twilio_account_sid`、`sms_twilio_auth_token`、`sms_twilio_message_service_sid`，`sms_provider` 保持 `twilio`）

### 3. 打开两个开关
- **Supabase**：`external_phone_enabled` 从 `false` → `true`（电话登录通道）
- **Vercel**：环境变量 `PHONE_AUTH_PRODUCTION_READY=true`（我读不到 Vercel 环境变量，需你设）

## 二、填完后我验证什么（5 项）

1. `sms_provider=twilio` 且 3 个凭证非空（读 auth config 确认）
2. `/api/auth/phone/request` 能发出 OTP（不再返回 provider 错误）
3. `/api/auth/phone/verify` 能校验 OTP
4. `/perfil/verificacion-telefono` 页面显示"已配置"而非 disabled
5. `auth.users.phone_confirmed_at` 出现真实时间戳

## 三、当前相关代码（已就绪，无需改）

- `/api/auth/phone/request`：发送短信 OTP（`signInWithOtp`）
- `/api/auth/phone/verify`：校验 OTP（`verifyOtp` type=sms）
- `/api/security/phone/status`：读/写手机验证状态（同步 `user_private.phone_verified_at`）
- `/perfil/verificacion-telefono`：手机验证页面
- `provider-readiness.ts`：门控逻辑 `PHONE_AUTH_PRODUCTION_READY && sms_provider 真实`

> 结论：代码全通，只差 Twilio 凭证 + 两个开关。补齐后手机验证立即可用，且会触发积分「注册验证 +2 分」奖励。
