// WorkBuddy 皮肤 CSS 生成
// 基于实测：WorkBuddy renderer 的 body[data-application-name=workbuddy] 上有完整的
// --cb-* 设计变量系统（60+ 个），override 它们即可全局换色；#root 作背景图层。
// 不使用 CSS module 哈希类名（._grid_xxx），只用稳定锚点。

const DEFAULT_COLORS = {
  accent: "#24c9d7",
  secondary: "#ef8fd3",
  surface: "#f7fbff",
  text: "#17344f",
};

function color(value, fallback) {
  const result = value ?? fallback;
  if (!/^#[0-9a-f]{3,8}$/i.test(result)) throw new Error(`无效主题颜色：${result}`);
  return result;
}

function copy(value, fallback = "") {
  return JSON.stringify(typeof value === "string" ? value : fallback);
}

export function buildSkinCss({ theme, heroDataUrl }) {
  if (!/^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(heroDataUrl)) {
    throw new Error("hero 必须是本地 PNG、JPEG 或 WebP 数据");
  }
  const colors = {
    accent: color(theme.colors?.accent, DEFAULT_COLORS.accent),
    secondary: color(theme.colors?.secondary, DEFAULT_COLORS.secondary),
    surface: color(theme.colors?.surface, DEFAULT_COLORS.surface),
    text: color(theme.colors?.text, DEFAULT_COLORS.text),
  };
  const id = String(theme.id ?? "custom").replace(/[^a-z0-9_-]/gi, "");

  return `/* WORKBUDDY_SKIN:${id} */
body[data-application-name=workbuddy] {
  background-color: var(--wb-surface) !important;
  --wb-accent: ${colors.accent};
  --wb-secondary: ${colors.secondary};
  --wb-surface: ${colors.surface};
  --wb-text: ${colors.text};

  /* 背景 */
  --cb-bg-primary: var(--wb-surface) !important;
  --cb-bg-secondary: color-mix(in srgb, var(--wb-surface) 94%, transparent) !important;
  --cb-panel-bg-primary: color-mix(in srgb, var(--wb-surface) 88%, transparent) !important;
  --cb-team-member-card-background: color-mix(in srgb, var(--wb-surface) 88%, transparent) !important;

  /* 文字 */
  --cb-text-primary: var(--wb-text) !important;
  --cb-text-secondary: color-mix(in srgb, var(--wb-text) 70%, transparent) !important;
  --cb-text-disabled: color-mix(in srgb, var(--wb-text) 42%, transparent) !important;
  --cb-text-link: var(--wb-accent) !important;
  --cb-text-error-active: var(--wb-accent) !important;

  /* VS Code 主题色包装 */
  --cb-vscode-editor-background: var(--wb-surface) !important;
  --cb-vscode-sideBar-background: color-mix(in srgb, var(--wb-surface) 90%, transparent) !important;
  --cb-vscode-foreground: var(--wb-text) !important;
  --cb-vscode-editor-foreground: var(--wb-text) !important;
  --cb-vscode-descriptionForeground: color-mix(in srgb, var(--wb-text) 70%, transparent) !important;
  --cb-vscode-titleBar-activeBackground: var(--wb-accent) !important;
  --cb-vscode-titleBar-activeForeground: #ffffff !important;
  --cb-vscode-titleBar-inactiveBackground: color-mix(in srgb, var(--wb-accent) 80%, var(--wb-surface)) !important;
  --cb-vscode-titleBar-inactiveForeground: color-mix(in srgb, #ffffff 70%, transparent) !important;
  --cb-titlebar-control-hover-background: color-mix(in srgb, var(--wb-accent) 16%, transparent) !important;
  --cb-vscode-input-background: color-mix(in srgb, var(--wb-surface) 88%, transparent) !important;
  --cb-vscode-dropdown-background: color-mix(in srgb, var(--wb-surface) 94%, transparent) !important;
  --cb-vscode-list-hoverBackground: color-mix(in srgb, var(--wb-accent) 16%, transparent) !important;
  --cb-vscode-toolbar-hoverBackground: color-mix(in srgb, var(--wb-accent) 16%, transparent) !important;
  --cb-vscode-scrollbarSlider-background: color-mix(in srgb, var(--wb-accent) 30%, transparent) !important;
  --cb-vscode-scrollbarSlider-hoverBackground: color-mix(in srgb, var(--wb-accent) 50%, transparent) !important;
  --cb-vscode-textLink-foreground: var(--wb-accent) !important;
  --cb-vscode-widget-border: color-mix(in srgb, var(--wb-accent) 45%, transparent) !important;
  --cb-vscode-panel-border: color-mix(in srgb, var(--wb-accent) 30%, transparent) !important;

  /* 按钮 */
  --cb-button-dark-background: var(--wb-accent) !important;
  --cb-button-dark-foreground: #ffffff !important;
  --cb-button-dark-hover-background: color-mix(in srgb, var(--wb-accent) 85%, #000000) !important;
  --cb-vscode-button-background: var(--wb-accent) !important;
  --cb-vscode-button-foreground: #ffffff !important;
  --cb-vscode-button-hoverBackground: color-mix(in srgb, var(--wb-accent) 85%, #000000) !important;

  /* 描边 */
  --cb-stroke-secondary: color-mix(in srgb, var(--wb-accent) 45%, transparent) !important;
  --cb-markdown-hr-border-color: color-mix(in srgb, var(--wb-accent) 30%, transparent) !important;
}

#root {
  color: var(--wb-text) !important;
  background:
    linear-gradient(90deg, color-mix(in srgb, var(--wb-surface) var(--wb-overlay-left, 0%), transparent) 0 22%, transparent 46%),
    linear-gradient(180deg, transparent 0 45%, color-mix(in srgb, var(--wb-surface) var(--wb-overlay-bottom, 0%), transparent) 78% 100%) !important;
}

/* 独立壁纸层：只虚化背景图，不影响前景 UI；inset 负值让模糊边缘不露底 */
#wb-bg-layer {
  position: fixed !important;
  inset: -48px !important;
  z-index: -1 !important;
  pointer-events: none !important;
  background-image: url(${JSON.stringify(heroDataUrl)}) !important;
  background-position: var(--wb-pos, right center) !important;
  background-size: var(--wb-size, cover) !important;
  background-repeat: no-repeat !important;
  filter: blur(var(--wb-bg-blur, 0px)) !important;
  will-change: filter !important;
}

/* 关键：teams-container 是 #root 直接子层，默认有不透明灰底，会完全盖住背景图 */
.teams-container,
.teams-container.is-mac {
  background: transparent !important;
}

/* 所有 grid 项容器透明，让 #root 背景图大面积透出 */
[data-view-id] {
  background: transparent !important;
}

/* 内容区内的子层也透明（否则会盖住背景图和磨砂层） */
.conversation-list,
.main-content,
.main-content--welcome,
.sidebar-next {
  background: transparent !important;
}

/* 5.13.x 新 DOM：路由外壳与主内容容器自带不透明底色/渐变，全部放透明让 #root 底图透出 */
.layout-window-frame__body,
.layout-window-frame__content,
.layout-window-frame__main,
.layout-window-frame__row,
.layout-window-frame__outlet,
.teams-grid-scroll-content,
.conversation-shell,
.conversation-shell__main,
.conversation-page-chrome,
.conversation-page-chrome__content,
.conversation-page-chrome__shell,
.wb-home-route,
.wb-home-route__body,
.wb-home-page,
.wb-home-page__main-content,
.wb-ext-route-view,
.wb-ext-route-slots,
.wb-ext-route-slot,
.route-keep-alive-slot {
  background: transparent !important;
  background-image: none !important;
}

/* 侧边栏：iOS 液态玻璃（半透明底色 + 高饱和模糊 + 边缘高光/内发光/外投影） */
[data-view-id=sidebar] {
  /* 应用把侧边栏底色硬编码在 --wb-sidebar-bg / --cb-sidebar-bg（#1f1f1f），改为透明让玻璃生效 */
  --wb-sidebar-bg: transparent !important;
  --cb-sidebar-bg: transparent !important;
  background-color: color-mix(in srgb, var(--wb-surface) var(--wb-side-alpha, 0%), transparent) !important;
  background-image:
    var(--wb-lg-spec, none),
    radial-gradient(140% 40% at 0% 0%, rgba(255,255,255,.035) 0%, rgba(255,255,255,.008) 42%, rgba(255,255,255,0) 70%),
    linear-gradient(160deg, rgba(255,255,255,.025) 0%, rgba(255,255,255,.006) 30%, rgba(255,255,255,.002) 58%, rgba(255,255,255,.015) 100%) !important;
  background-size: 100% 100%, 100% 100%, 100% 100% !important;
  background-repeat: no-repeat !important;
  border-radius: 0 20px 20px 0 !important;
  border-right: 1px solid rgba(255,255,255,.025) !important;
  backdrop-filter: blur(var(--wb-side-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: blur(var(--wb-side-blur, 0px)) saturate(135%) contrast(1.01) !important;
  box-shadow:
    inset -1px 0 0 0 rgba(255,255,255,.015),
    inset -22px 0 28px -22px rgba(255,255,255,.05),
    inset -44px 0 50px -40px rgba(255,255,255,.02),
    inset 0 1px 0 0 rgba(255,255,255,.03),
    inset 0 -1px 0 0 rgba(255,255,255,.05),
    10px 0 26px -16px rgba(0,0,0,.32) !important;
}

/* 侧边栏内部小卡片/分组标题：同款薄玻璃，几乎无描边（只留极淡顶部过渡） */
.conversation-section-label,
.collapsible-section-header {
  background: transparent !important;
  background-color: color-mix(in srgb, var(--wb-surface) var(--wb-side-alpha, 0%), transparent) !important;
  background-image: linear-gradient(180deg, rgba(255,255,255,.05), rgba(255,255,255,.01)) !important;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.07) !important;
  border-color: transparent !important;
}
[data-view-id=sidebar] .collapsible-section-header,
[data-view-id=sidebar] .conversation-section-label {
  background-color: color-mix(in srgb, var(--wb-surface) var(--wb-side-alpha, 0%), transparent) !important;
  background-image: linear-gradient(180deg, rgba(255,255,255,.05), rgba(255,255,255,.01)) !important;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.07) !important;
  border-color: transparent !important;
}
/* 应用自带的强规则（background: var(--wb-sidebar-bg) !important，深色 #1f1f1f）压过普通选择器，这里用更高优先级盖掉 */
[data-view-id=sidebar] .conversation-section-content [class^="collapsible-section"] > [class*="header"] {
  background: transparent !important;
  background-color: color-mix(in srgb, var(--wb-surface) var(--wb-side-alpha, 0%), transparent) !important;
  background-image: linear-gradient(180deg, rgba(255,255,255,.05), rgba(255,255,255,.01)) !important;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.07) !important;
}

/* 输入框：iOS 液态玻璃（首页与对话页共用 .cr-input-container） */
.cr-input-container {
  position: relative !important;
  background-color: color-mix(in srgb, var(--wb-surface) var(--wb-input-alpha, 0%), transparent) !important;
  background-image:
    var(--wb-lg-spec, none),
    linear-gradient(180deg, rgba(255,255,255,.025) 0%, rgba(255,255,255,.006) 20%, rgba(255,255,255,0) 48%, rgba(0,0,0,.03) 100%),
    radial-gradient(120% 60% at 8% 0%, rgba(255,255,255,.025) 0%, rgba(255,255,255,.006) 36%, rgba(255,255,255,0) 66%) !important;
  background-size: 100% 100%, 100% 100%, 100% 100% !important;
  background-repeat: no-repeat !important;
  backdrop-filter: blur(var(--wb-input-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: blur(var(--wb-input-blur, 0px)) saturate(135%) contrast(1.01) !important;
  box-shadow:
    inset 0 1px 0 0 rgba(255,255,255,.045),
    inset 0 10px 20px -16px rgba(255,255,255,.06),
    inset 0 -10px 22px -14px rgba(0,0,0,.18),
    inset 0 -1px 0 0 rgba(255,255,255,.02),
    inset 1px 0 0 0 rgba(255,255,255,.02),
    0 10px 28px -14px rgba(0,0,0,.26),
    0 2px 6px rgba(0,0,0,.10) !important;
}

/* 输入框边缘：极淡的渐变描边（左上略亮 → 右下几乎隐没），用 mask 只留 1px 边 */
.cr-input-container::before {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  padding: 1px !important;
  background: linear-gradient(140deg, rgba(255,255,255,.04) 0%, rgba(255,255,255,.014) 12%, rgba(255,255,255,.004) 28%, rgba(255,255,255,0) 54%, rgba(255,255,255,.004) 76%, rgba(255,255,255,.014) 92%, rgba(255,255,255,.02) 100%) !important;
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  -webkit-mask-composite: xor !important;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0) !important;
  mask-composite: exclude !important;
  pointer-events: none !important;
  z-index: 3 !important;
}

/* 输入框玻璃质感：顶部镜面反光 + 底部回弹微光（不影响文字与点击） */
.cr-input-container::after {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  background:
    radial-gradient(90% 46% at 14% 0%, rgba(255,255,255,.025) 0%, rgba(255,255,255,.006) 38%, rgba(255,255,255,0) 70%),
    linear-gradient(180deg, rgba(255,255,255,.01) 0%, rgba(255,255,255,0) 30%, rgba(255,255,255,0) 78%, rgba(255,255,255,.01) 100%) !important;
  pointer-events: none !important;
  z-index: 1 !important;
}

/* 液态玻璃折射（Tier 2）：运行时生成位移贴图并挂到 --wb-lg-refract，先模糊再折射让边缘保持清晰 */
[data-wb-lg] .cr-input-container {
  clip-path: inset(0 round 24px) !important;
  backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-input-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-input-blur, 0px)) saturate(135%) contrast(1.01) !important;
}
[data-wb-lg] [data-view-id=sidebar] {
  clip-path: inset(0 0 round 0 20px 20px 0) !important;
  backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-side-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-side-blur, 0px)) saturate(135%) contrast(1.01) !important;
}
[data-wb-lg] #workbuddy-skin-menu > div {
  clip-path: inset(0 round 16px) !important;
  backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-panel-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-panel-blur, 0px)) saturate(135%) contrast(1.01) !important;
}
[data-wb-lg] .user-menu-popover {
  clip-path: inset(0 round 16px) !important;
  backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-panel-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-panel-blur, 0px)) saturate(135%) contrast(1.01) !important;
}

/* 系统画面：定时任务 / 资料库 / 专家·技能·连接器 / 消息中心 / 设置面板，同款薄玻璃 */
.automation-main-page,
.home-layout-page-pc,
.home-sidebar-pc.knowledge-sidebar-pc,
.expert-center-page,
.notifications-panel {
  background-color: color-mix(in srgb, var(--wb-surface) var(--wb-sys-alpha, 0%), transparent) !important;
  background-image:
    var(--wb-lg-spec, none),
    radial-gradient(120% 34% at 6% 0%, rgba(255,255,255,.025) 0%, rgba(255,255,255,.006) 42%, rgba(255,255,255,0) 72%),
    linear-gradient(160deg, rgba(255,255,255,.02) 0%, rgba(255,255,255,.005) 34%, rgba(255,255,255,0) 64%, rgba(255,255,255,.01) 100%) !important;
  background-size: 100% 100%, 100% 100%, 100% 100% !important;
  background-repeat: no-repeat !important;
  border-radius: 16px !important;
  backdrop-filter: blur(var(--wb-sys-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: blur(var(--wb-sys-blur, 0px)) saturate(135%) contrast(1.01) !important;
  box-shadow:
    inset 0 1px 0 0 rgba(255,255,255,.035),
    inset 0 -1px 0 0 rgba(255,255,255,.012),
    0 16px 40px -20px rgba(0,0,0,.30) !important;
}
[data-wb-lg] .automation-main-page,
[data-wb-lg] .home-layout-page-pc,
[data-wb-lg] .expert-center-page,
[data-wb-lg] .notifications-panel {
  clip-path: inset(0 round 16px) !important;
  backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-sys-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-sys-blur, 0px)) saturate(135%) contrast(1.01) !important;
}
/* 系统画面内的卡片：随系统画面透明度微调，保留层次又能透出壁纸 */
.automation-main-page [class*="card"],
.home-layout-page-pc [class*="card"],
.expert-center-page [class*="card"],
.notifications-panel [class*="card"] {
  background-color: color-mix(in srgb, var(--wb-surface) calc(var(--wb-sys-alpha, 0%) + 12%), transparent) !important;
  border-color: rgba(255,255,255,.035) !important;
}

/* 设置窗口（独立渲染进程，body 为 settings-window）：同款系统画面玻璃 */
html:has(body.settings-window) {
  --wb-surface: ${colors.surface};
  --wb-text: ${colors.text};
  --wb-accent: ${colors.accent};
  --wb-secondary: ${colors.secondary};
  background: transparent !important;
}
body.settings-window {
  --wb-surface: ${colors.surface};
  --wb-text: ${colors.text};
  --wb-accent: ${colors.accent};
  --wb-secondary: ${colors.secondary};
}
body.settings-window .settings-window-root,
body.settings-window .settings-modal__content,
body.settings-window .settings-modal__sidebar,
body.settings-window .settings-navigation {
  background: transparent !important;
  background-image: none !important;
}
body.settings-window .settings-modal {
  background-color: color-mix(in srgb, var(--wb-surface) var(--wb-sys-alpha, 0%), transparent) !important;
  background-image:
    var(--wb-lg-spec, none),
    radial-gradient(120% 34% at 6% 0%, rgba(255,255,255,.025) 0%, rgba(255,255,255,.006) 42%, rgba(255,255,255,0) 72%),
    linear-gradient(160deg, rgba(255,255,255,.02) 0%, rgba(255,255,255,.005) 34%, rgba(255,255,255,0) 64%, rgba(255,255,255,.01) 100%) !important;
  background-size: 100% 100%, 100% 100%, 100% 100% !important;
  background-repeat: no-repeat !important;
  border-radius: 16px !important;
  backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-sys-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: var(--wb-lg-refract, none) blur(var(--wb-sys-blur, 0px)) saturate(135%) contrast(1.01) !important;
  box-shadow: inset 0 1px 0 0 rgba(255,255,255,.035), 0 16px 40px -20px rgba(0,0,0,.30) !important;
}
[data-wb-lg] body.settings-window .settings-modal {
  clip-path: inset(0 round 16px) !important;
}
body.settings-window .general-settings-panel__group-card,
body.settings-window .wb-storage__card {
  background-color: color-mix(in srgb, var(--wb-surface) calc(var(--wb-sys-alpha, 0%) + 12%), transparent) !important;
  border-color: rgba(255,255,255,.035) !important;
}

/* 聊天内容延伸到输入框背后：从输入框上沿开始渐隐，到输入框中线前已淡到看不清；
   文字、背景都进入输入框的 backdrop，边缘由 feDisplacementMap 做 iOS 式透镜弯折 */
[data-wb-lg] .conversation-timeline {
  margin-bottom: calc(-1 * var(--wb-glass-ext, 72px)) !important;
  -webkit-mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - var(--wb-glass-ext, 72px)), rgba(0,0,0,.85) calc(100% - var(--wb-glass-ext, 72px) * .78), rgba(0,0,0,.35) calc(100% - var(--wb-glass-ext, 72px) * .42), transparent calc(100% - var(--wb-glass-ext, 72px) * .10)) !important;
  mask-image: linear-gradient(to bottom, #000 0, #000 calc(100% - var(--wb-glass-ext, 72px)), rgba(0,0,0,.85) calc(100% - var(--wb-glass-ext, 72px) * .78), rgba(0,0,0,.35) calc(100% - var(--wb-glass-ext, 72px) * .42), transparent calc(100% - var(--wb-glass-ext, 72px) * .10)) !important;
}

/* 新建任务首页：输入框外层 .cr-input-box__main 自带深灰渐变底，改成透明露出里面的液态玻璃 */
.cr-input-box__main {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
}

/* 账号/用户弹层：与面板同款液态玻璃（外层 + 内部卡片） */
.user-menu-popover {
  background-color: color-mix(in srgb, var(--wb-panel-surface, #1f1f1f) 62%, transparent) !important;
  background-image:
    var(--wb-lg-spec, none),
    radial-gradient(120% 34% at 6% 0%, rgba(255,255,255,.10) 0%, rgba(255,255,255,.025) 44%, rgba(255,255,255,0) 72%),
    linear-gradient(140deg, rgba(255,255,255,.07) 0%, rgba(255,255,255,.02) 30%, rgba(255,255,255,.008) 60%, rgba(255,255,255,.04) 100%) !important;
  background-size: 100% 100%, 100% 100%, 100% 100% !important;
  background-repeat: no-repeat !important;
  border: 1px solid rgba(255,255,255,.16) !important;
  backdrop-filter: blur(var(--wb-panel-blur, 0px)) saturate(135%) contrast(1.01) !important;
  -webkit-backdrop-filter: blur(var(--wb-panel-blur, 0px)) saturate(135%) contrast(1.01) !important;
  box-shadow: inset 0 1px 0 rgba(255,255,255,.05), inset 0 -1px 0 rgba(255,255,255,.015), 0 16px 40px rgba(0,0,0,.34), 0 2px 8px rgba(0,0,0,.16) !important;
}
.user-menu-popover .user-menu-section,
.user-menu-popover .user-menu-overseas-plan {
  background-color: color-mix(in srgb, var(--wb-panel-surface, #1f1f1f) 34%, transparent) !important;
  border-color: rgba(255,255,255,.08) !important;
}

/* 输入框右侧工具条：应用里硬编码了 #1f1f1f 深色底，改成透明露出玻璃 */
.cr-input-toolbar .cr-input-toolbar__right,
.cr-input-container .cr-input-toolbar__right {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border: 0 !important;
}

/* 消息列表底部的黑色渐隐遮罩（linear-gradient → rgb(20,20,20)）：滚动时在输入框上方形成黑带，去掉 */
.cr-message-list__bottom-mask,
.cr-message-list__top-mask,
[class*="message-list__bottom-mask"],
[class*="message-list__top-mask"] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  -webkit-mask-image: none !important;
  mask-image: none !important;
  opacity: 0 !important;
  pointer-events: none !important;
}

/* 主内容区（新旧 DOM 共用 data-view-id=main-content）：不再叠底部渐变，否则输入框上方会出现一条黑带 */
[data-view-id=main-content] {
  background: transparent !important;
  background-image: none !important;
}

/* 5.13.x 主内容区（新 DOM）：不再叠底部渐变（输入框已有磨砂底，渐变会形成一条黑带） */
.layout-window-frame__main {
  background: transparent !important;
  background-image: none !important;
}

/* 详情面板半透明磨砂 */
[data-view-id=detail-panel] {
  background: color-mix(in srgb, var(--wb-surface) 88%, transparent) !important;
  backdrop-filter: blur(18px) saturate(1.08);
}

/* brand 文案（copy 为空时不显示） */
#root::before {
  position: fixed;
  z-index: 20;
  top: 60px;
  left: max(300px, 22vw);
  content: ${copy(theme.copy?.brand)};
  color: var(--wb-accent);
  font: 800 clamp(16px, 2vw, 30px)/1.2 ui-rounded, system-ui;
  text-shadow: 0 2px 10px white;
  pointer-events: none;
}

/* headline 文案 */
#root::after {
  position: fixed;
  z-index: 20;
  top: 104px;
  left: max(300px, 22vw);
  max-width: 42vw;
  content: ${copy(theme.copy?.headline)};
  color: var(--wb-text);
  font: 750 clamp(18px, 2.7vw, 42px)/1.15 ui-rounded, system-ui;
  text-shadow: 0 2px 12px white;
  pointer-events: none;
}
`;
}
