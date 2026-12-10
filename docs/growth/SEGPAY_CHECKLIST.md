# Segpay 商户接入清单（所有者操作，接线由我完成）

> Segpay 是真实支付商户，需要**企业主体 + 银行账户 + KYC 证件 + 签约**。这只能由所有者本人办理，我负责在你拿到凭证后完成接线。
> 说明：CitaFuego 含交友功能，Segpay 对交友/成人相关业务会额外审核，如实申报即可。

## 一、你要准备的材料（提交给 Segpay）

1. **企业主体**：营业执照 / 统一社会信用代码（后台 /admin/legal 已支持填写统一社会信用代码）
2. **法人/负责人证件**：护照或身份证（KYC）
3. **对公银行账户**（用于结算/收款）
4. **网站**：`https://citafuego.com`（需可访问、有隐私政策 + 退款政策 + 联系页——都已具备）
5. **业务描述**：如实申报「数字商品 + 交友功能」，避免后期因类目不符被封

## 二、审核通过后你会拿到 5 个值（给我）

| 变量 | 说明 |
|---|---|
| `SEGPAY_MERCHANT_ID` | 商户号 |
| `SEGPAY_SRS_USER_ID` | SRS 接口用户 ID |
| `SEGPAY_SRS_ACCESS_KEY` | SRS 接口访问密钥 |
| `SEGPAY_BASE_URL` | 环境地址（如 `https://secure.segpay.com`） |
| `SEGPAY_POSTBACK_SECRET` | 回调签名密钥 |

> 也可放入 Vault（`SEGPAY_*` 键），代码 `getSegpayConfiguration()` 会优先读环境变量、其次 Vault。

## 三、我拿到凭证后做什么（接线，5 步）

1. 填入 Vercel 项目 `citafuego-prod` 的环境变量（或 Vault）
2. 验证 `/api/advertisers/segpay-checkout` 返回跳转 URL（不再提示"Segpay 暂不可用"）
3. 验证 Segpay postback 回调签名（`cf_secret`）正确落账
4. 后台 /admin/commercialization 能看到广告主 `billing_status=ready`
5. 跑一笔 **1 美元测试充值**（需你确认授权），确认广告主账户余额到账

## 四、当前状态（如实）

- Segpay 代码：✅ 已就绪（`src/lib/providers/segpay.ts` + `/api/advertisers/segpay-checkout` + postback）
- Segpay 凭证：❌ 未配置（前端显示"Segpay 暂不可用"）
- 广告主账户：0 家（等待第一个广告主）

## 五、不依赖 Segpay 的临时替代（可立即用）

在 Segpay 审核期间，广告可走**直投 + 线下对账**：
- 运营在后台「广告位」直接填入广告主素材 → 广告立即上线
- 线下发票/银行转账收款（不需要 Segpay）

> 结论：Segpay 只影响「广告主自助在线充值」，不影响「直投广告」先跑起来。
