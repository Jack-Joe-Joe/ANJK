# ANJK

ANJK 实用插件集合 / ANJK tools / WorkBuddy 插件 / 液态玻璃 / liquid glass / 主题 / 壁纸 / 美化。
这里收纳自己常用、好用的小插件，持续更新；每个项目独立成目录，README 与 AGENTS.md 均可直接被人和 AI 读取使用。

## 项目列表

| 项目 | 适用对象 | CDP 端口 | 说明 |
| --- | --- | --- | --- |
| [`WorkbuddyAI-ANJK-meihua`](WorkbuddyAI-ANJK-meihua/README.md) | WorkBuddy 国际版（WorkBuddyAI） | `9223` | iOS 风格高透液态玻璃 + 4 张内置壁纸，默认「星空」 |
| [`Workbuddy-ANJK-meihua`](Workbuddy-ANJK-meihua/README.md) | WorkBuddy 国内版 | `9224` | 同套视觉与交互，适配国内版进程名与调试端口 |

## 快速开始

进入对应项目目录，按其中 README 或 AGENTS.md 一键安装：

```powershell
# WorkBuddy 国际版
cd WorkbuddyAI-ANJK-meihua
powershell -ExecutionPolicy Bypass -File .\scripts\apply.ps1

# WorkBuddy 国内版
cd ..\Workbuddy-ANJK-meihua
powershell -ExecutionPolicy Bypass -File .\scripts\apply.ps1
```

两个美化插件都内置 4 张壁纸：奥特曼打怪（`ultraman`）、街景（`street-dusk`）、星空（`starry-night`，默认）、霓虹少女（`neon-girl`），并支持自定义图片、原生界面、背景虚化与液态玻璃细调。

## 说明

- 通过 CDP 注入，不修改 WorkBuddy 安装目录，不联网、不上传用户数据
- 仅 Windows 端设计验证，需要 Node.js
- 许可见各项目内的 `LICENSE`
