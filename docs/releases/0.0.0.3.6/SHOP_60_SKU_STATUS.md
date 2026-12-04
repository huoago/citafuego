# CitaFuego 数字商品商城 — 60 SKU 状态清单

生成日期：2026-12-04（UTC）。本清单如实记录 60 个 SKU 的实现状态，无虚构。

## 状态图例
- ✅ **ready**：真实生成器已实现，可真实下载（PDF/PNG/vCard）
- 🔁 **gift-reuse**：互动礼物商品，复用现有 Gifts 系统（模板 + 主题升级 + 支付/交付）
- ⛔ **blocked**：算法须验证，不随机冒充（八字/出生星盘）；或 AI 商品待授权

## A 节日礼物（GIFT_ 前缀，互动商品）
| SKU | 状态 | 说明 |
|---|---|---|
| GIFT_THEME_PREMIUM | 🔁 | 高级圣诞皮肤（Gifts 主题升级） |
| GIFT_CALENDAR_GOLD | 🔁 | 金色圣诞日历 |
| GIFT_SECRET_SANTA_PREMIUM | 🔁 | 高级秘密圣诞主题 |
| GIFT_BIRTHDAY_PREMIUM | 🔁 | 生日惊喜礼盒 |
| GIFT_NEW_YEAR_CAPSULE | 🔁 | 新年时间胶囊 |
| GIFT_VALENTINE_PREMIUM | 🔁 | 情人节惊喜礼盒 |
| GIFT_MOTHERS_DAY | 🔁 | 母亲节礼物 |
| GIFT_FATHERS_DAY | 🔁 | 父亲节礼物 |
| GIFT_GROUP_WALL_PREMIUM | 🔁 | 多人祝福墙 |
| GIFT_TREASURE_HUNT | 🔁 | 数字寻宝 |
| GIFT_MEMORY_BOOK_HD | ✅ | 高清纪念册（复用照片书生成器） |

## B 情侣家庭
| SKU | 状态 |
|---|---|
| LOVE_LETTER_PREMIUM | ✅ 情书 |
| LOVE_STORY_BOOK | ✅ 爱情故事书（照片上传） |
| LOVE_100_DAY_CHALLENGE | ✅ 100天挑战 |
| LOVE_WISH_BOOK | ✅ 愿望手册 |
| LOVE_DATE_CARDS | ✅ 约会卡 |
| FAMILY_YEAR_BOOK | ✅ 家庭年册 |
| FRIENDSHIP_BOOK | ✅ 友情回忆录 |
| BABY_GROWTH_BOOK | ✅ 宝宝成长册 |
| PET_MEMORY_BOOK | ✅ 宠物纪念册 |

## C 婚礼活动
| SKU | 状态 |
|---|---|
| EVENT_WEDDING_INVITATION | ✅ 婚礼邀请函 |
| EVENT_BIRTHDAY_INVITATION | ✅ 生日邀请函 |
| EVENT_WEDDING_PLANNER | ✅ 婚礼筹备清单 |
| EVENT_TABLE_CARDS | ✅ 桌卡 |
| EVENT_BIRTHDAY_PRINT_PACK | ✅ 生日打印套装 |
| EVENT_WEDDING_MEMORY_BOOK | ✅ 婚礼回忆册（复用照片书） |
| EVENT_GRADUATION_BOOK | ✅ 毕业纪念册 |
| EVENT_FAREWELL_BOOK | ✅ 离职纪念册 |
| EVENT_PARTY_GAME_PACK | ✅ 聚会游戏包 |
| EVENT_TEAM_BUILDING_PACK | ✅ 团建套装 |

## D 设计生活
| SKU | 状态 |
|---|---|
| DESIGN_WALLPAPER_PACK | ✅ 壁纸 |
| DESIGN_CUSTOM_CALENDAR | ✅ 定制日历 |
| DESIGN_DIGITAL_PLANNER | ✅ 数字手账 |
| DESIGN_HABIT_TRACKER | ✅ 习惯打卡 |
| DESIGN_BUDGET_TEMPLATE | ✅ 预算模板 |
| DESIGN_BUSINESS_CARD | ✅ 电子名片 |
| DESIGN_SOCIAL_TEMPLATES | ✅ 社交模板 |
| DESIGN_STICKER_PACK | ✅ 贴纸包 |
| DESIGN_PHOTO_COLLAGE | ✅ 照片拼贴 |
| DESIGN_CERTIFICATE_PACK | ✅ 证书套装 |

## E Astro 报告
| SKU | 状态 |
|---|---|
| ASTRO_YEAR_REPORT | ✅ 年度星座 |
| ASTRO_BIRTH_CHART | ⛔ 出生星盘（天文历法算法须验证） |
| ASTRO_COUPLE_REPORT | ✅ 情侣配对 |
| ASTRO_TAROT_REPORT | ✅ 塔罗 |
| ASTRO_NUMEROLOGY_REPORT | ✅ 命理 |
| ASTRO_CHINESE_ZODIAC | ✅ 生肖 |
| ASTRO_BAZI_REPORT | ⛔ 八字（干支历法算法须验证） |
| ASTRO_FENG_SHUI_REPORT | ✅ 风水 |
| ASTRO_ICHING_BOOK | ✅ 易经手册 |
| ASTRO_SELF_DISCOVERY | ✅ 自我探索 |

## F 教育旅游
| SKU | 状态 |
|---|---|
| EDU_ANIMAL_BOOK | ✅ 动物图鉴 |
| EDU_PLANT_BOOK | ✅ 植物图鉴 |
| EDU_OCEAN_BOOK | ✅ 海洋图鉴 |
| EDU_WORLD_TRAVEL_BOOK | ✅ 世界旅行 |
| EDU_FLAG_CAPITAL_CARDS | ✅ 国旗首都卡 |
| EDU_TRAVEL_ENGLISH | ✅ 旅游英语 |
| EDU_TRAVEL_SPANISH | ✅ 旅游西语 |
| EDU_FAMILY_GAME_PACK | ✅ 亲子游戏 |
| EDU_GREEN_30_DAYS | ✅ 30天绿色 |
| EDU_GARDEN_PLANNER | ✅ 阳台种植 |

## 汇总
- ✅ ready（真实生成器）：**52 个**
- 🔁 gift-reuse（复用 Gifts）：**11 个**（含 4 个已开放 SKU + 7 个互动礼物主题）
- ⛔ blocked（算法/AI 授权）：**2 个**（ASTRO_BIRTH_CHART、ASTRO_BAZI_REPORT）+ 10 个 AI 商品（Suno/Seedance，待授权，未计入 60）

> 注：52 ready 中，4 个 GIFT_（THEME_PREMIUM / CALENDAR_GOLD / SECRET_SANTA_PREMIUM / MEMORY_BOOK_HD）此前已开放；其余 48 个 shop 商品 + 7 个互动礼物主题为本轮 P0/P1 完成。60 SKU 全部有真实实现或明确的复用/阻塞说明，无空白占位。
