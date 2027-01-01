夜幕 2.0.1 是一次以界面统一为主的更新：首页、开局、主持台、终局、二级页面和玩家端全部改用「留白」视觉，同时纳入本局高光、今晚战绩与计时语音提醒等此前在研的功能。规则引擎与存档格式不变。

**升级前请在「个性化 → 本机数据」导出备份。** 卸载 App 会删除本机数据，请先导出再卸载。

## 下载

| 平台 | 安装包 | 说明 |
| --- | --- | --- |
| Android | [签名 APK](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.1/nightfall-host-2.0.1.apk) | 沿用正式版包名与签名，2.0.0 可直接覆盖安装。 |
| Windows x64 | [安装版](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.1/nightfall-host-2.0.1-windows-x64-setup.exe) · [免安装版](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.1/nightfall-host-2.0.1-windows-x64-portable.exe) | 未做 Windows 代码签名，系统可能提示未知发布者。 |
| macOS | [Apple 芯片](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.1/nightfall-host-2.0.1-mac-arm64.dmg) · [Intel](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.1/nightfall-host-2.0.1-mac-x64.dmg) | 未签名、未公证，首次打开需在隐私与安全性中允许。 |
| iOS | [未签名 IPA](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.1/nightfall-host-2.0.1-ios-unsigned.ipa) | 需要自行签名后安装。 |

每个安装包都附有同名 `.sha256` 校验文件，见下方 Assets。

## 2.0.1 有什么变化？

- **首页更轻**：续局卡改为深靛色大卡，带在场座位点阵；今晚战绩收成一行，下面是最近复盘和简化的新对局入口；桌前设置（上次开局记忆、默认开局方式、新手练习）收到下方。
- **开局更顺**：三步进度条改为细线与编号；桌规首屏只保留警长竞选、胜负条件、放逐记录和女巫自救，夜间流程、出局口播、神职限制等收进「展开更多桌规」；选板的次级按钮并排收束，板子库改为卡片列表。
- **主持台更专注**：阶段横幅轻量成一行；台词卡只留「照读」与正文；主持人私密信息收成一条深靛提示条；夜间进度轨改为文字步骤；发言计时器改为 196px 圆环与 52px 大数字；底部只突出一个主操作。
- **终局更干净**：去掉外层卡片，胜负结果直接开场，主按钮改为「再来一局」在前，后接完整复盘、结束口播与身份公开。
- **新增本局高光与今晚战绩**：结算页自动摘取真实发生过的名场面（平安夜、查杀、解药/毒药、守中刀口、开枪、自爆、平票 PK 等）并写入文字复盘；近 12 小时战绩在首页一眼可见。
- **计时语音提醒**：发言计时最后 10 秒和归零时用本机离线语音提醒，全屏计时同样生效；无需联网。
- **选板可以抽签**：选板页新增「今晚玩什么 · 随机抽一板」，从已验证常规板子里随机抽一套。
- **外观与主题**：顶栏外观按钮改为「跟随系统 → 深海靛 → 午夜靛」三态循环；深色模式继续保持完整适配。
- **全站视觉统一**：身份选择页、个性化、复盘历史、备份与恢复、技能表、规则图鉴、锁屏、错误页、主持台各页签与弹层，以及玩家端（我的笔记、传牌、各记录弹层）统一为冷蓝灰底 + 1px 细边框大圆角卡片，沿用原有「深海靛 / 午夜靛」配色。

## 兼容性

- 包名、签名、存档格式与 2.0.0 保持一致，Android 正式版可直接覆盖安装。
- 规则引擎、主持流程与存档边界未变；同步更新了 Expo SDK 58 的补丁依赖，以满足 `expo-doctor` 检查。

[完整变更](https://github.com/smr520/nightfall-host-app/compare/v2.0.0...v2.0.1) · [反馈问题](https://github.com/smr520/nightfall-host-app/issues)

## 许可证

本项目源代码及官方发布物采用 **GPL-3.0-only**。许可证全文见随附的 LICENSE 文件，第三方权利说明见 NOTICE。分发修改后的安装包时，须按同一许可证向接收者提供对应源代码。
