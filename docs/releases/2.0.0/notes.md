夜幕 2.0.0 正式版支持 Android、Windows、macOS 和 iOS。第一次主持，建议从首页的「新手练习 · 12 人模拟局」开始，跟着示范走完第一夜、警长竞选、发言和投票。练习不会写入真实对局或战绩。

**升级前请在「个性化 → 本机数据」导出备份。** 安卓独立测试版「夜幕 · 测试版」与正式版的数据分开保存；如需迁移，请先在测试版导出，再到正式版导入，核对无误后再处理旧应用。

## 下载

| 平台 | 安装包 | 说明 |
| --- | --- | --- |
| Android | [签名 APK](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.0/nightfall-host-2.0.0.apk) | 沿用正式版包名。已安装 1.1.0 正式版的用户请优先选择更新安装。 |
| Windows x64 | [安装版](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.0/nightfall-host-2.0.0-windows-x64-setup.exe) · [免安装版](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.0/nightfall-host-2.0.0-windows-x64-portable.exe) | 未做 Windows 代码签名，系统可能提示未知发布者。 |
| macOS | [Apple 芯片](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.0/nightfall-host-2.0.0-mac-arm64.dmg) · [Intel](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.0/nightfall-host-2.0.0-mac-x64.dmg) | 未签名、未公证。 |
| iOS | [未签名 IPA](https://github.com/smr520/nightfall-host-app/releases/download/v2.0.0/nightfall-host-2.0.0-ios-unsigned.ipa) | 需要自行签名后安装。 |

每个安装包都附有同名 `.sha256` 校验文件，见下方 Assets。

## 从 1.1.0 升级后可以体验什么？

- **手机发牌直达第一夜**：随机分配或按排好的座位传牌，最后用主持 PIN 或本局交接码取回手机。传牌期间请保持应用运行，进程被回收后需要重新发牌。
- **按住查看，松手遮蔽**：身份牌支持按住和点击两种方式。安卓可关闭翻牌轻震。
- **新手引导与快速开局**：查看当前步骤的操作和规则提醒；沿用上次桌规和姓名时，重新洗牌并核对座位。
- **夜间自动口播**：在支持本机中文离线语音的设备上，可选 0.8、1 或 1.2 倍速。标准夜间口播等主持人确认行动后再提示闭眼。自定义台词和白天结果由主持人手动控制。
- **全屏发言计时**：向全桌展示发言座号、倒计时和下一位座号。结束展示时先把屏幕转回主持人，再确认返回。
- **复盘与战绩**：按天回顾对局、按轮查看票型，在安卓上保存战报长图。逐局选定座位可统计个人战绩，不按同名自动合并，平局和未核实的身份不计入胜率。

![主持首页、模拟练习、身份牌和全屏发言计时](https://raw.githubusercontent.com/smr520/nightfall-host-app/v2.0.0/docs/releases/2.0.0/preview.png)

[完整变更](https://github.com/smr520/nightfall-host-app/compare/v1.1.0...v2.0.0) · [反馈问题](https://github.com/smr520/nightfall-host-app/issues)

## 许可证

本项目源代码及官方发布物采用 **GPL-3.0-only**。许可证全文及第三方说明见附件 `LICENSE` 和 `NOTICE`。分发修改后的安装包时，须按同一许可证向接收者提供对应源代码。
