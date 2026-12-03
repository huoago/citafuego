# Mercado Pago / Yape 商户费率核实（2026-12-03）

> 来源：Mercado Pago Perú 官方帮助页 + 2026 公开费率对比资料（见文末链接）。非本人 MP 后台对账单，最终以商户面板为准。

## 费率结构（Checkout / 在线收款，Yape）
| 项目 | 值 |
|---|---|
| 即时到账（abono al instante） | 3.49% + S/1.00 |
| 14 天到账（abono a 14 días） | 3.29% + S/1.00 |
| **IGV（18%）** | **另加，不包含在上述百分比内** |
| 月交易量 ≤ S/25,000 | 上述费率适用 |
| 月交易量 > S/25,000 | 3.99% + S/1.00（更高档） |
| 最低交易金额 | **公开资料未注明明确最低单笔金额**；仅说明月交易量门槛 |

## 结论
1. 你提供的"3.49% + S/1.00/笔"为**即时到账档**，**不含 IGV**——实际成本为 3.49% + S/1.00 + 18% IGV（IGV 计在佣金上）。
2. **无公开的最低单笔金额**；有月交易量 S/25,000 的档位门槛。
3. 精确到账户的费率、是否已含 IGV 及任何商户专属最低金额，仍需在本人 Mercado Pago 面板（Tarifas/Costos）核对——我无法从代码或公开页 100% 确认账户专属条款。

## 示例（S/6.99 Boost）
佣金 = 6.99 × 3.49% = S/0.244 + S/1.00 = S/1.244；IGV 18% ≈ S/0.224；到账 ≈ 6.99 − 1.244 − 0.224 = S/5.52（参考，实际以 MP 对账单为准）。

## 来源
- [Mercado Pago Perú — ¿Cuánto cuesta recibir pagos con Checkout?](https://www.mercadopago.com.pe/ayuda/33399)
- [Impulsa Studio — Pasarelas de pago en Perú](https://impulsastudio.pe/blog/pasarelas-de-pago-peru-comparativa)
- [Peru Retail — Cobros digitales](https://www.peru-retail.com/cobros-digitales-en-el-retail-peruano-cuatro-plataformas-para-vender-en-tienda-por-link-y-al-extranjero/)
- [AdraTech — Pasarelas de Pago Perú 2026](https://adratechsystems.com/recursos/guia-completa-pasarelas-pago-peru-2026)
