# 深海靛 · 现场桌册

冷蓝灰纸底，靛蓝表示可操作或已选。暖赭只标主持人手记；危险砖红、成功深绿、狼阵营黄褐、警徽金。状态文字与颜色并用。相对上一轮青绿按钮和暖灰纸面，页面结构保持一致。

| Token | sRGB |
|---|---|
| `bg` | `#F5F7FC` |
| `bgSoft` | `#FBFCFE` |
| `surface` | `#FFFFFF` |
| `surfaceAlt` | `#EDF1F9` |
| `surfaceHigh` | `#DFE5F2` |
| `line` | `#DCE2F0` |
| `lineSoft` | `#EDF0F8` |
| `text` | `#181D2A` |
| `textSecondary` | `#4F5668` |
| `textTertiary` | `#60687C` |
| `accent` | `#3D4C8F` |
| `accentStrong` | `#2C3970` |
| `accentDim` | `#E4E8F5` |
| `onAccent` | `#FFFFFF` |
| `danger` | `#A63E36` |
| `dangerDim` | `#F9EAE7` |
| `success` | `#2C6A4F` |
| `successDim` | `#E7F1EA` |
| `wolf` | `#7C5A16` |
| `wolfDim` | `#F6EFD9` |
| `gold` | `#805E18` |
| `clay` | `#9A5B45` |
| `clayDim` | `#F6EAE4` |
| `privateBg` | `#222D5F` |
| `privateText` | `#F4F5FF` |
| `privateTextSoft` | rgba(244,245,255,0.74) |
| overlay | rgba(20,24,38,0.32) |

## 对比度（WCAG 相对亮度公式，未取整前比较）

| 前景 / 背景 | 对比度 |
|---|---:|
| text / bg | 15.70:1 |
| textSecondary / bg | 6.84:1 |
| textTertiary / surfaceAlt | 4.76:1 |
| onAccent / accent | 7.99:1 |
| clay / clayDim | 4.50:1 |
| gold / wolfDim | 5.17:1 |
| danger / dangerDim | 5.34:1 |
| success / successDim | 5.54:1 |

弱注记与警徽均有小字号用例，故分别加深至 #60687C、#805E18。

## 圆角与层次

| Token | 值 | 用途 |
|---|---:|---|
| `radius.sm` | 6 | 小徽标、座号小块 |
| `radius.md` | 10 | 输入框、小按钮、选项按钮 |
| `radius.lg` | 14 | 按钮、分段控件 |
| `radius.xl` | 20 | 卡片、分组面板、弹层 |
| `radius.full` | 999 | 圆点、胶囊 |

页面底色用 `bg`，卡片用 `surface` + 1px `line` 细边框，不再叠加粗顶线或重阴影。首页续局卡与主持私密提示使用 `privateBg` / `privateText` 深底对。夜色使用 `midnight` 同一组键位（`bg #10131E`、`surface #191E2E`、`accent #A5B4FC`、`privateBg #0B0F1C`）。
