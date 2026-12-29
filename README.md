# ANJK

ANJK 实用插件集合 / ANJK tools / WorkBuddy 插件 / 液态玻璃 / liquid glass / 主题 / 壁纸 / 美化。
这里收纳自己常用、好用的小插件，持续更新；每个项目独立成目录，README 与 AGENTS.md 均可直接被人和 AI 读取使用。

## 项目列表

| 项目 | 适用对象 | CDP 端口 | 说明 |
| --- | --- | --- | --- |
| [`WorkbuddyAI-ANJK-meihua`](WorkbuddyAI-ANJK-meihua/README.md) | WorkBuddy 国际版（WorkBuddyAI） | `9223` | iOS 风格高透液态玻璃 + 4 张内置壁纸，默认「星空」 |
| [`Workbuddy-ANJK-meihua`](Workbuddy-ANJK-meihua/README.md) | WorkBuddy 国内版 | `9224` | 同套视觉与交互，适配国内版进程名、启动器与调试端口 |

两个插件代码与功能完全同步，仅应用标识、端口、进程名和安装路径不同，可同时安装、互不干扰。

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

`apply.ps1` 会一次完成：接管应用快捷方式（开始菜单 / 任务栏 / 桌面）→ 注册当前用户登录自启任务 → 以 CDP 调试模式启动并注入默认主题「星空」。
之后每次从快捷方式打开或登录系统，应用都会带调试端口启动并自动恢复上次选中的主题。

卸载自启动并还原快捷方式（在各项目目录下执行）：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-autostart.ps1
```

## 功能亮点

- **内置壁纸**：奥特曼打怪（`ultraman`）、街景（`street-dusk`）、星空（`starry-night`，默认）、霓虹少女（`neon-girl`），并支持上传自定义图片
- **液态玻璃**：输入框 / 侧边栏 / 控制面板 / 账号弹层独立调节透明、虚化、折射与色散，卡片默认不虚化
- **系统画面**：定时任务、资料库、专家·技能·连接器、消息中心统一薄玻璃，专家卡片成块玻璃
- **画面调节**：壁纸九宫格定位、缩放、背景虚化、蒙层透明
- **主题管理**：隐藏 / 恢复 / 删除主题，选中主题本地持久化，重启自动恢复
- **同步自启动**：单次执行即退出，不常驻后台，不打断正在运行的应用

## 说明

- 通过 CDP 注入，不修改 WorkBuddy 安装目录，不联网、不上传用户数据
- 仅 Windows 端设计验证，需要 Node.js
- 状态与日志：`%LOCALAPPDATA%\WorkbuddyAI-ANJK-meihua\`（国际版）、`%LOCALAPPDATA%\Workbuddy-ANJK-meihua\`（国内版）
- 许可见各项目内的 `LICENSE`
