# AGENTS.md — WorkbuddyAI-ANJK-meihua

本文件给 AI 助手阅读：当用户要求「美化 WorkBuddy 国际版」「装液态玻璃主题」「换壁纸」「让美化随应用自启动」时，按下面步骤操作即可。若用户使用的是国内版，请改用仓库中的 `Workbuddy-ANJK-meihua`。

## 项目定位

- 名称：WorkbuddyAI-ANJK-meihua
- 适用：WorkBuddy 国际版（Windows，CDP 端口 9223，主进程 `WorkBuddyAI-app.exe`，根目录启动器 `WorkBuddyAI.exe`）
- 方式：通过 Chrome DevTools Protocol 向渲染进程注入 CSS/JS，**不修改 WorkBuddy 安装目录**，不联网、不收集凭据
- 前置：本机已安装 Node.js（终端能运行 `node -v`）与 WorkBuddy 国际版

## 一键安装（推荐）

在仓库根目录执行（PowerShell）：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\apply.ps1
```

它会：

1. 把 WorkBuddy 国际版快捷方式（开始菜单 / 任务栏 / 桌面）指向 `scripts\launch.vbs` 隐藏启动器（保留原图标，首次接管前备份原始属性）
2. 注册当前用户登录任务 `WorkbuddyAI-ANJK-meihua Autostart`（登录 15 秒后启动应用并注入）
3. 立即执行一次 `scripts/autostart.mjs --launch`：应用未运行则带 `--remote-debugging-port=9223` 启动，随后注入主题

之后每次从快捷方式打开或开机登录都会自动带端口启动并注入，并恢复上次选中的主题。

探测不到国际版时，显式指定路径：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\apply.ps1 -Exe "D:\path\to\WorkBuddyAI.exe"
```

等价 Node 命令：

```bash
node scripts/autostart.mjs --launch
```

## 验证与常用命令

```bash
node src/cli.mjs status                              # 应返回 installed:true, menu:true, themeId:"<主题>"
node src/cli.mjs list                                # 列出 4 张内置壁纸
node src/cli.mjs apply --theme neon-girl --port 9223 # 直接切换主题（需 CDP 已就绪），并记住该主题
node src/cli.mjs pause                               # 移除注入，恢复原生界面
node src/cli.mjs doctor                              # 诊断应用路径、运行状态、CDP 是否就绪
```

## 内置壁纸

| ID | 名称 |
| --- | --- |
| `ultraman` | 奥特曼打怪 |
| `street-dusk` | 街景 |
| `starry-night` | 星空（默认） |
| `neon-girl` | 霓虹少女 |

注入后右上角出现蜘蛛侠图标，点击打开控制面板，三组：主题（4 张壁纸 / 自定义图片 / 原生界面 / 已隐藏）、画面调节（背景定位·缩放·虚化·蒙层，输入框 / 侧边栏 / 面板各自的透明·虚化·折射，玻璃通用色散）、系统（背景 / 虚化 / 透明）。

## 默认视觉参数

- 壁纸定位 `right center`，缩放 `100%`，背景虚化 `0px`，蒙层 `0%`
- 输入框 / 侧边栏 / 面板透明与虚化均为 `0`，中心高透、仅靠边缘折射形成玻璃质感
- 液态玻璃折射：输入框 / 侧边栏 / 面板 / 系统画面 `12px`，项目卡片 `10px`；色散 `13%`
- 系统画面容器与项目卡片背景透明，透明滑杆统一控制 `--wb-item-alpha`

## 自启动机制与排障

- **流程**：快捷方式 / 登录任务 → `wscript.exe //B //Nologo scripts\launch.vbs` → 隐藏运行 `node scripts\autostart.mjs --launch --quiet`（单次执行即退出，无常驻进程）
- **应用运行中但未开调试端口**：`autostart.mjs` 不会强杀应用，只写日志并退出（退出码 2）。让用户完全退出应用后从快捷方式重新打开；或用户明确同意后用 `node scripts/autostart.mjs --relaunch`
- **提示找不到 WorkBuddy 国际版**：用 `-Exe` / `--exe` 指定 `WorkBuddyAI.exe` 完整路径
- **注入后无图标**：执行 `node src/cli.mjs status`；若 `installed:false` 执行 `node scripts/autostart.mjs --launch`。图标可能被拖到屏幕边缘半藏，点击半露部分或右击选「显示图标」
- **从 WorkBuddy 终端 / Agent 里启动应用失败（bad option）**：环境里有 `ELECTRON_RUN_AS_NODE=1`，`src/app.mjs` 启动时已自动剔除该变量
- **日志**：`%LOCALAPPDATA%\WorkbuddyAI-ANJK-meihua\autostart.log`；状态：同目录 `autostart.json`（含快捷方式原始属性备份）
- **卸载自启动**：`powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-autostart.ps1`（还原快捷方式并移除登录任务，不影响当前注入）
- **恢复原生界面**：`node src/cli.mjs pause` 或控制面板中点击「原生界面」

## 目录

```
assets/plugin-icon.jpg          控制面板图标
scripts/autostart.mjs           与应用同步启动：单次确保（启动 / 补注入），不常驻
scripts/launch.vbs              快捷方式与登录任务调用的隐藏启动器
scripts/install-autostart.ps1   接管快捷方式 + 注册登录自启
scripts/uninstall-autostart.ps1 卸载自启动并还原快捷方式
scripts/apply.ps1               Windows 一键入口
scripts/pause.ps1               移除注入
src/                            CDP 注入器、液态玻璃运行时、CSS、控制面板与主题管理
themes/                         4 张内置壁纸（hero.webp + theme.json）
```
