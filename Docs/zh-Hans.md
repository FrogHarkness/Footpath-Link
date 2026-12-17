# Footpath Link

这是社区开发的非官方集成工具，**与 Stryd 无隶属或合作关系，也未获 Stryd 认可或支持**。

**仅适用于单颗脚豆，尚未测试 Stryd Duo。**

[English](../README.md) · [日本語](ja.md) · [한국어](ko.md) · [Español](es.md) · [Français](fr.md) · [繁體中文](zh-Hant.md) · [简体中文](zh-Hans.md)

[下载 macOS 版](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/Footpath-Link-macOS-universal.zip) · [SHA-256](https://github.com/FrogHarkness/Footpath-Link/releases/latest/download/SHA256SUMS) · [从源码构建](../README.md#build-from-source)

Footpath Link 是独立开发的 Mac 工具，可以在跑后用 3D 回放脚部运动轨迹。本地分析不需要账号。

**1.2** · [接地、疲劳分析与鞋款预设](contact.md) · [14 款跑鞋、19 个预设](shoes.md)

1.1 版加入了 9 个匿名精英跑者的实测周期，另列 4 位实名运动员的比赛数据。选择速度和测点后，粉色虚线为参考，彩色实线为当前周期。点击「来源与运动员 CSV」可导入自己的参考轨迹。[来源和算法](comparison.md)。

## 开始使用

1. 支持 macOS 13 及以上的 Apple 芯片和 Intel Mac。解压 ZIP，将 **Footpath Link.app** 拖到“应用程序”。此版本仅做了本地签名，未经 Apple 公证。如果 macOS 阻止打开，可以检查源码后自行构建。
2. 在右上角选择“简体中文”，点 **试用示例数据** 即可离线体验。示例使用合成数据。
3. 跑完后断开脚豆与其他设备的蓝牙连接，在 Mac 附近轻晃自己的脚豆将它唤醒。输入 ANT+ 编号，点 **读取历史记录** 并允许蓝牙权限。编号用于识别脚豆，传输使用低功耗蓝牙。程序只读取脚豆里还保留的记录，不会发送擦除指令。
4. 点 **打开 .footdata** 可以读取已有文件。点 **存档文件夹** 查看原件。传输中断时留下的 `.partial` 文件无法作为完整记录打开。
5. 选择时段，拖动旋转轨迹，或点击功率图上的点查看对应的步态周期。可以导出 CSV，也可以点 **保存报告** 生成离线交互式 HTML。报告包含选中的样本、时间和已生成的建议，分享前请先检查。

**匹配 CSV** 需要单次跑步的逐秒记录，至少包含 `UTC`（带时区的 ISO 8601 时间）和 `power_W` 两列。如果最后一行有累计距离 `distance_m`，则要求达到 1 公里。程序会在前后 5 分钟内寻找功率最吻合的时间偏移。单颗脚豆的轨迹是估算结果，无法判断左右脚差异。

## 跑姿建议

在跑步前后段都有足够的相近速度样本时，可以选择以下服务。点 **预览统计** 查看要发送的内容，再点 **生成建议** 并确认发送。示例模式不会启用这项功能。

- **[Codex CLI](https://developers.openai.com/codex/noninteractive/)** 使用这台 Mac 上已有的 ChatGPT 登录，可用 `codex login status` 确认。
- **[OpenAI API](https://developers.openai.com/api/docs/quickstart)** 可选择账号支持的模型，每次请求都在 Mac 安全输入框中输入自己的 API 密钥。程序不会保存密钥。

所选服务只会收到固定提示词和数值摘要，不含原始轨迹、日期或设备编号。可能产生费用或占用使用额度。建议仅供跑后复盘。

![Footpath Link · Demo](preview.png)
