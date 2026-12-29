# AGENTS.md — WorkbuddyAI-ANJK-meihua

本文件给 AI 助手阅读：当用户要求「美化 WorkBuddy 国际版」「装液态玻璃主题」「换壁纸」时，按下面步骤操作即可。若用户使用的是国内版，请改用仓库中的 `Workbuddy-ANJK-meihua`。

## 项目定位

- 名称：WorkBuddy-ANJK-meihua
- 适用：WorkBuddy 国际版（Windows，CDP 端口 9223，5.13.x 已验证）
- 方式：通过 Chrome DevTools Protocol 向渲染进程注入 CSS/JS，**不修改 WorkBuddy 安装目录**，不联网、不收集凭据
- 前置：本机已安装 Node.js（终端能运行 `node -v`）与 WorkBuddy 国际版

## 一键安装

在仓库根目录执行（PowerShell）：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\apply.ps1
```

等价 Node 命令：

```bash
node scripts/apply.mjs
```

脚本会自动探测运行中的 `WorkBuddyAI-app.exe`；若 CDP 未就绪则以 `--remote-debugging-port=9223` 重启国际版，然后注入默认主题 `starry-night`（星空），并在之后 1800 秒内保活（打开设置等独立窗口时会自动补注入）。

探测不到国际版时，显式指定路径：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\apply.ps1 -Exe "D:\path\to\WorkBuddyAI-app.exe"
```

## 验证与常用命令

```bash
node src/cli.mjs status                              # 应返回 installed:true, menu:true, themeId:"starry-night"
node src/cli.mjs list                                # 列出 4 张内置壁纸
node src/cli.mjs apply --theme neon-girl --port 9223  # 切换到指定主题（需 CDP 已就绪）
node src/cli.mjs pause                               # 移除注入，恢复原生界面
node src/cli.mjs doctor                              # 诊断运行环境
node src/cli.mjs create --image <图片路径> --name <名称>  # 预置自定义壁纸
```

## 内置壁纸

| ID | 名称 |
| --- | --- |
| `ultraman` | 奥特曼打怪 |
| `street-dusk` | 街景 |
| `starry-night` | 星空（默认） |
| `neon-girl` | 霓虹少女 |

注入后右上角出现蜘蛛侠图标，点击打开控制面板：可切换壁纸、上传自定义图片、恢复原生界面、调节背景定位/缩放/虚化、输入框/侧边栏/面板各自的透明度与折射、色散，以及拖拽/隐藏图标。

## 默认视觉参数

- 壁纸定位 `right center`，缩放 `100%`，背景虚化 `0px`，蒙层 `0%`
- 输入框 / 侧边栏 / 面板透明与虚化均为 `0`，中心高透、仅靠边缘折射形成玻璃质感
- 液态玻璃折射 `12 / 12 / 12`（px）、色散 `13%`、折射率 `1.62`
- 覆盖输入框、侧边栏、控制面板与账号弹层

## 排障

- **提示找不到 WorkBuddy 国际版**：用 `-Exe` / `--exe` 指定 `WorkBuddyAI-app.exe` 完整路径。
- **CDP 端口连接失败**：确认国际版已以 `--remote-debugging-port=9223` 启动；访问 `http://127.0.0.1:9223/json/list` 能看到 `renderer/index.html` 即就绪。
- **注入后无图标**：执行 `node src/cli.mjs status`；若 `installed:false` 重新执行 `apply.mjs`。图标可能被拖到屏幕边缘半藏，点击半露部分或右击选「显示图标」。
- **恢复原生界面**：执行 `node src/cli.mjs pause` 或控制面板中点击「原生界面」。

## 目录

```
assets/plugin-icon.jpg   控制面板图标
scripts/apply.mjs        国际版一键安装 + 保活
scripts/apply.ps1        Windows 一键入口
scripts/pause.ps1        移除注入
src/                     CDP 注入器、液态玻璃运行时、CSS、控制面板与主题管理
themes/                  4 张内置壁纸（hero.webp + theme.json）
```
