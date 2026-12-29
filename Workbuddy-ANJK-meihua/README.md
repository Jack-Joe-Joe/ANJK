# Workbuddy-ANJK-meihua

WorkBuddy 国内版美化插件 / WorkBuddy theme / 液态玻璃 / liquid glass / 壁纸 / 主题 / 界面美化。
本项目属于 [ANJK](../README.md) 项目集合，仅适用于国内版；国际版请使用 [`WorkbuddyAI-ANJK-meihua`](../WorkbuddyAI-ANJK-meihua)。
iOS 风格高透液态玻璃 + 4 张内置壁纸，默认「星空」，一键安装即用。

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
- **图标交互**：右上角蜘蛛侠图标可自由拖拽、右击隐藏/显示/恢复默认位置、拖到屏幕边缘半藏、点击半露部分唤出
- **主题管理**：任意主题可隐藏/恢复/彻底删除，设置本地持久化
- **系统画面**：定时任务、资料库、专家·技能·连接器、消息中心与设置面板统一薄玻璃，透明/虚化/折射在「系统画面」分组独立可调

## 安装（Windows · 国内版）

1. 安装 [Node.js](https://nodejs.org/)（含 `node` 命令）与 WorkBuddy 国内版
2. 下载本仓库，在目录下执行：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\apply.ps1
```

脚本会以 CDP 调试模式（端口 9224）重启国内版并注入「星空」主题，之后右上角出现蜘蛛侠图标。

也可以直接用 Node 运行：

```bash
node scripts/apply.mjs
node scripts/apply.mjs --theme neon-girl --port 9224
```

### 常用命令

```bash
node src/cli.mjs list                          # 列出内置壁纸
node src/cli.mjs apply --theme starry-night --port 9224  # 直接注入（需 CDP 已就绪）
node src/cli.mjs status                        # 查看注入状态
node src/cli.mjs pause                         # 移除注入，恢复原生界面
node src/cli.mjs create --image <图片> --name <名称>  # 预置自定义壁纸
```

## 目录结构

```
.
├── AGENTS.md                   # AI 可读安装与排障指引
├── assets/plugin-icon.jpg      # 控制面板图标
├── scripts/
│   ├── apply.mjs               # 国内版一键安装 + 保活
│   ├── apply.ps1               # Windows 一键入口
│   └── pause.ps1               # 移除注入
├── src/
│   ├── cli.mjs                 # 命令行入口
│   ├── cdp-client.mjs          # CDP 连接
│   ├── constants.mjs           # 常量与路径
│   ├── injector.mjs            # 注入/移除/状态
│   ├── liquid-glass.mjs        # 液态玻璃折射运行时
│   ├── skin-css.mjs            # 皮肤 CSS
│   ├── skin-menu.mjs           # 控制面板与交互
│   ├── theme-schema.mjs        # 主题清单校验
│   └── theme-store.mjs         # 主题读取与自定义图片
└── themes/                     # 4 张内置壁纸
```

## 说明

仅针对 WorkBuddy 国内版（CDP 端口 9224）设计与验证；通过 CDP 注入，不修改安装目录文件，不联网、不上传任何用户数据。许可见 [LICENSE](LICENSE)。AI 助手可直接阅读 [AGENTS.md](AGENTS.md) 完成安装与排障。
