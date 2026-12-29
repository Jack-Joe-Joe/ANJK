# Workbuddy-ANJK-meihua

WorkBuddy 国内版美化插件 / WorkBuddy theme / 液态玻璃 / liquid glass / 壁纸 / 主题 / 界面美化。
本项目属于 [ANJK](../README.md) 项目集合，仅适用于国内版；国际版请使用 [`WorkbuddyAI-ANJK-meihua`](../WorkbuddyAI-ANJK-meihua)。
iOS 风格高透液态玻璃 + 4 张内置壁纸，默认「星空」，安装后与应用同步自启动。

## 内置壁纸

| 顺序 | 名称 | ID |
| --- | --- | --- |
| 1 | 奥特曼打怪 | `ultraman` |
| 2 | 街景 | `street-dusk` |
| 3 | 星空（默认） | `starry-night` |
| 4 | 霓虹少女 | `neon-girl` |

另有「＋ 自定义图片」上传本地壁纸、「原生界面」恢复默认外观。

## 功能

- **液态玻璃**：输入框、侧边栏、控制面板、账号弹层，中心高透、边缘单调折射、定向微光，无白线与角部折叠
- **画面调节**：壁纸九宫格定位、缩放、背景虚化（0–20px、0.2px 步进）、蒙层透明；透明/虚化/折射按输入框、侧边栏、面板独立调节，色散可调
- **系统**：定时任务、资料库、专家·技能·连接器、消息中心统一薄玻璃，专家/技能/连接器里的卡片做成小块玻璃；「背景」只让背面背景图泛白变淡、「虚化」只虚化背景图，两者都不影响项目框；「透明」调各个项目框透明度
- **图标交互**：右上角蜘蛛侠图标可自由拖拽、右击隐藏/显示/恢复默认位置、拖到屏幕边缘半藏、点击半露部分唤出
- **主题管理**：任意主题可隐藏/恢复/彻底删除，设置本地持久化；上次选中的主题在应用重启后自动恢复
- **与应用同步启动**：接管 WorkBuddy 快捷方式并注册当前用户登录任务；每次从快捷方式打开或开机登录，应用都会带 CDP 调试端口启动并自动注入。单次执行即退出，不常驻后台，不强制结束正在运行的应用

## 安装（Windows · 国内版）

1. 安装 [Node.js](https://nodejs.org/)（含 `node` 命令）与 WorkBuddy 国内版
2. 下载本仓库，在目录下执行：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\apply.ps1
```

一键完成：接管快捷方式 → 注册登录自启 → 以 CDP 调试模式启动/注入「星空」。之后右上角出现蜘蛛侠图标，重启应用也会自动加载。

可选参数：`-Theme neon-girl`、`-Port 9224`、`-Exe "D:\path\to\WorkBuddy.exe"`

### 常用命令

```bash
node scripts/autostart.mjs --launch             # 立即确保：启动（如未运行）+ 注入 + 恢复上次主题
node src/cli.mjs list                           # 列出内置壁纸
node src/cli.mjs apply --theme neon-girl        # 直接注入（需 CDP 已就绪），并记住该主题
node src/cli.mjs status                         # 查看注入状态
node src/cli.mjs pause                          # 移除注入，恢复原生界面
node src/cli.mjs doctor                         # 诊断应用路径 / 端口 / 注入环境
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-autostart.ps1   # 卸载自启动并还原快捷方式
```

## 自启动说明

- 快捷方式（开始菜单 / 任务栏 / 桌面）指向 `scripts\launch.vbs`（隐藏窗口），由它调用 `scripts\autostart.mjs`：
  - 应用未运行 → 通过根目录启动器带 `--remote-debugging-port=9224` 启动并注入
  - 应用已运行且端口就绪 → 缺少注入时补注入并恢复上次主题，已就绪直接退出
  - 应用运行中但未开端口 → 不打断当前窗口，只记录日志；完全退出后从快捷方式重新打开即可
- 登录任务 `Workbuddy-ANJK-meihua Autostart`：登录 15 秒后启动应用并注入
- 状态与日志：`%LOCALAPPDATA%\Workbuddy-ANJK-meihua\`（`autostart.json` / `autostart.log`）
- 应用大版本更新后若安装器重建了快捷方式，重新执行一次 `install-autostart.ps1` 即可

## 目录结构

```
.
├── AGENTS.md                     # AI 可读安装与排障指引
├── assets/plugin-icon.jpg        # 控制面板图标
├── scripts/
│   ├── autostart.mjs             # 与应用同步启动：单次确保（启动 / 补注入），不常驻
│   ├── launch.vbs                # 快捷方式与登录任务调用的隐藏启动器
│   ├── install-autostart.ps1     # 接管快捷方式 + 注册登录自启
│   ├── uninstall-autostart.ps1   # 卸载自启动并还原快捷方式
│   ├── apply.ps1                 # 一键安装入口
│   └── pause.ps1                 # 移除注入
├── src/
│   ├── cli.mjs                   # 命令行入口
│   ├── constants.mjs             # 产品标识、端口、应用进程名与安装位置
│   ├── app.mjs                   # 应用定位、启动（清理 Electron 环境）与 CDP 就绪探测
│   ├── cdp-client.mjs            # CDP 连接
│   ├── injector.mjs              # 注入 / 移除 / 状态
│   ├── liquid-glass.mjs          # 液态玻璃折射运行时
│   ├── skin-css.mjs              # 皮肤 CSS
│   ├── skin-menu.mjs             # 控制面板与交互
│   └── themes.mjs                # 主题校验、读取与列出
└── themes/                       # 4 张内置壁纸
```

## 说明

仅针对 WorkBuddy 国内版（CDP 端口 9224，主进程 `WorkBuddy-app.exe`，根目录启动器 `WorkBuddy.exe`）设计与验证；通过 CDP 注入，不修改安装目录文件，不联网、不上传任何用户数据。许可见 [LICENSE](LICENSE)。AI 助手可直接阅读 [AGENTS.md](AGENTS.md) 完成安装与排障。
