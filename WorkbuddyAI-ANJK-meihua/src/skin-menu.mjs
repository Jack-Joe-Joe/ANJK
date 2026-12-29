import { readFileSync } from "node:fs";
import { buildLiquidGlassScript } from "./liquid-glass.mjs";

// 插件图标：嵌入 assets/plugin-icon.jpg，面板注入时无需外部文件依赖
const ICON_DATA_URL = "data:image/jpeg;base64," + readFileSync(new URL("../assets/plugin-icon.jpg", import.meta.url)).toString("base64");

const HEX_COLOR = /^#[0-9a-f]{3,8}$/i;
const DEFAULT_ACCENT = "#24c9d7";

// 客户端 CSS 由 Node 端模板加哨兵生成，替换后与内置主题同源，避免两套模板漂移
export const CSS_SENTINELS = {
  id: "workbuddy-custom-sentinel-id",
  hero: "data:image/png;base64,WORKBUDDYHEROSENTINEL",
  accent: "#010203",
  secondary: "#040506",
  surface: "#070809",
  text: "#0a0b0c",
};

export function buildSkinMenuScript({ entries, activeId, preferSaved = false, styleId, menuId, cssTemplate = "" }) {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error("皮肤菜单至少需要一个主题");
  }
  const themes = entries.map((entry) => {
    if (!entry?.id || typeof entry.css !== "string") throw new Error("主题条目缺少 id 或 css");
    return {
      id: String(entry.id),
      name: typeof entry.name === "string" && entry.name.trim() ? entry.name : String(entry.id),
      accent: HEX_COLOR.test(entry.accent ?? "") ? entry.accent : DEFAULT_ACCENT,
      surface: typeof entry.surface === "string" ? entry.surface : "#ffffff",
      text: typeof entry.text === "string" ? entry.text : "#17344f",
      css: entry.css,
    };
  });
  if (activeId !== null && !themes.some((theme) => theme.id === activeId)) {
    throw new Error(`当前主题不在菜单列表中：${activeId}`);
  }
  const payload = JSON.stringify({
    styleId,
    menuId,
    activeId,
    preferSaved,
    themes,
    cssTemplate,
    sentinels: CSS_SENTINELS,
    customId: "custom-upload",
    storageKey: "workbuddyCustomTheme",
    hiddenKey: "workbuddyHiddenThemes",
    adjustKey: "workbuddySkinAdjust",
    activeKey: "workbuddySkinActive",
  });

  return `(() => {
  const data = ${payload};

  let style = document.getElementById(data.styleId);
  if (!style) {
    style = document.createElement("style");
    style.id = data.styleId;
    document.head.appendChild(style);
  }

  document.getElementById(data.menuId)?.remove();
  document.getElementById("wb-bg-layer")?.remove();
  const bgLayer = document.createElement("div");
  bgLayer.id = "wb-bg-layer";
  document.body.insertBefore(bgLayer, document.body.firstChild);
  const root = document.createElement("div");
  root.id = data.menuId;
  root.style.cssText = "position:fixed;top:48px;right:16px;width:38px;z-index:2147483000;font:500 13px/1.4 system-ui;user-select:none;";

  const button = document.createElement("button");
  button.type = "button";
  button.textContent = "";
  button.title = "WorkBuddy ANJK 美化";
  button.style.cssText = "display:block;width:38px;height:38px;border-radius:50%;border:1.5px solid rgba(255,255,255,.36);background-color:#111;background-image:url(${ICON_DATA_URL});background-size:cover;background-position:center;background-repeat:no-repeat;box-shadow:0 3px 12px rgba(0,0,0,.34),inset 0 0 0 1px rgba(0,0,0,.20);cursor:grab;touch-action:none;padding:0;transition:transform .25s cubic-bezier(.22,1,.36,1),box-shadow .25s;";
  button.addEventListener("mouseenter", () => { button.style.transform = "scale(1.08)"; button.style.boxShadow = "0 6px 18px rgba(0,0,0,.40),0 0 0 2px rgba(255,255,255,.18)"; });
  button.addEventListener("mouseleave", () => { button.style.transform = "scale(1)"; button.style.boxShadow = "0 3px 12px rgba(0,0,0,.34),inset 0 0 0 1px rgba(0,0,0,.20)"; });

  const panel = document.createElement("div");
  panel.style.cssText = "display:none;position:absolute;top:46px;right:0;opacity:0;transform:translateY(-8px) scale(.96);transform-origin:top right;transition:opacity .5s cubic-bezier(.4,0,.2,1),transform .5s cubic-bezier(.4,0,.2,1);will-change:opacity,transform;width:240px;max-height:calc(100vh - 110px);overflow-y:auto;padding:8px;border-radius:16px;border:1px solid rgba(255,255,255,.035);background-color:color-mix(in srgb, var(--wb-panel-surface, #ffffff) var(--wb-panel-alpha, 0%), transparent);background-image:var(--wb-lg-spec, none),radial-gradient(120% 34% at 6% 0%, rgba(255,255,255,.04) 0%, rgba(255,255,255,.01) 44%, rgba(255,255,255,0) 72%),linear-gradient(140deg, rgba(255,255,255,.025) 0%, rgba(255,255,255,.006) 30%, rgba(255,255,255,.002) 60%, rgba(255,255,255,.012) 100%);background-size:100% 100%,100% 100%,100% 100%;background-repeat:no-repeat;backdrop-filter:blur(var(--wb-panel-blur, 0px)) saturate(138%) contrast(1.01);-webkit-backdrop-filter:blur(var(--wb-panel-blur, 0px)) saturate(138%) contrast(1.01);box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 0 -1px 0 rgba(255,255,255,.015),inset 1px 0 0 rgba(255,255,255,.02),inset -1px 0 0 rgba(255,255,255,.01),inset 2px 2px 10px -6px rgba(255,255,255,.08),0 16px 40px rgba(0,0,0,.34),0 2px 8px rgba(0,0,0,.16);color:var(--wb-panel-text, #17344f);";

  // 面板开关：0.5s 过渡（透明度 + 轻微上移/缩放），收起后再 display:none；展开时立即刷新液态玻璃贴图
  let panelOpen = false, panelHideTimer = 0;
  const openPanel = () => {
    if (hiddenEdge) unhide(false);
    clearTimeout(panelHideTimer);
    panelOpen = true;
    panel.style.display = "block";
    void panel.offsetWidth;
    panel.style.opacity = "1";
    panel.style.transform = "translateY(0) scale(1)";
    try { window.__workbuddyLiquidGlass && window.__workbuddyLiquidGlass.refresh && window.__workbuddyLiquidGlass.refresh(); } catch (e) {}
  };
  const closePanel = () => {
    clearTimeout(panelHideTimer);
    if (!panelOpen) { panel.style.display = "none"; return; }
    panelOpen = false;
    panel.style.opacity = "0";
    panel.style.transform = "translateY(-8px) scale(.96)";
    panelHideTimer = setTimeout(() => { if (!panelOpen) panel.style.display = "none"; }, 520);
  };
  const togglePanel = () => { if (panelOpen) closePanel(); else openPanel(); };

  const rows = new Map();
  const paint = (id) => {
    for (const [rowId, row] of rows) {
      row.style.background = rowId === id ? "color-mix(in srgb, #24c9d7 22%, transparent)" : "transparent";
      row.style.fontWeight = rowId === id ? "700" : "500";
    }
  };
  const row = (label, dotColor, onPick, before) => {
    const item = document.createElement("div");
    item.style.cssText = "display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:8px;cursor:pointer;";
    const dot = document.createElement("span");
    dot.style.cssText = "width:10px;height:10px;border-radius:50%;flex:none;background:" + dotColor + ";";
    const text = document.createElement("span");
    text.textContent = label;
    item.append(dot, text);
    item.addEventListener("mouseenter", () => { if (item.style.fontWeight !== "700") item.style.background = "color-mix(in srgb, currentColor 9%, transparent)"; });
    item.addEventListener("mouseleave", () => paint(document.documentElement.dataset.workbuddySkin ?? null));
    item.addEventListener("click", () => onPick(item));
    if (before) panel.insertBefore(item, before); else panel.appendChild(item);
    return item;
  };

  // ---- 两个可折叠分组：主题 / 画面调节 ----
  const makeGroup = (title, open = true) => {
    const wrap = document.createElement("div");
    wrap.style.cssText = "margin-bottom:2px;";
    const head = document.createElement("button");
    head.type = "button";
    head.style.cssText = "display:flex;align-items:center;justify-content:space-between;width:100%;padding:6px 8px;border:0;outline:none;border-radius:8px;background:transparent;color:inherit;font:700 13px/1.4 system-ui;cursor:pointer;text-align:left;";
    const label = document.createElement("span"); label.textContent = title;
    const arrow = document.createElement("span"); arrow.textContent = "\\u25be"; arrow.style.cssText = "font-size:11px;opacity:.6;transition:transform .15s;";
    head.append(label, arrow);
    const body = document.createElement("div");
    body.style.cssText = "overflow:hidden;padding:2px 0 4px;transition:height .36s cubic-bezier(.4,0,.2,1),opacity .30s ease;";
    let isOpen = open, grpTimer = 0;
    const sync = (animate) => {
      clearTimeout(grpTimer);
      arrow.style.transform = isOpen ? "none" : "rotate(-90deg)";
      if (!animate) { body.style.height = isOpen ? "auto" : "0px"; body.style.opacity = isOpen ? "1" : "0"; body.style.paddingTop = isOpen ? "2px" : "0px"; body.style.paddingBottom = isOpen ? "4px" : "0px"; return; }
      const start = body.getBoundingClientRect().height;
      if (isOpen) {
        body.style.paddingTop = "2px"; body.style.paddingBottom = "4px";
        body.style.height = "auto";
        const target = body.scrollHeight;
        body.style.height = start + "px";
        body.style.opacity = "0";
        void body.offsetHeight;
        body.style.height = target + "px";
        body.style.opacity = "1";
        grpTimer = setTimeout(() => { if (isOpen) body.style.height = "auto"; }, 380);
      } else {
        body.style.height = start + "px";
        body.style.opacity = "1";
        void body.offsetHeight;
        body.style.height = "0px";
        body.style.opacity = "0";
        body.style.paddingTop = "0px"; body.style.paddingBottom = "0px";
      }
    };
    head.addEventListener("click", () => { isOpen = !isOpen; sync(true); });
    head.addEventListener("mouseenter", () => { head.style.background = "color-mix(in srgb, currentColor 8%, transparent)"; });
    head.addEventListener("mouseleave", () => { head.style.background = "transparent"; });
    sync(false);
    wrap.append(head, body);
    return { wrap, body };
  };
  const themeGroup = makeGroup("\\u4e3b\\u9898");
  const adjustGroup = makeGroup("\\u753b\\u9762\\u8c03\\u8282");
  const sysGroup = makeGroup("\\u7cfb\\u7edf");
  panel.append(themeGroup.wrap, adjustGroup.wrap, sysGroup.wrap);

  // ---- 主题隐藏 / 彻底删除：隐藏列表可展开，逐项恢复（↺）或彻底删除（×）----
  const loadSet = (key) => {
    try { const v = JSON.parse(localStorage.getItem(key) ?? "[]"); return new Set(Array.isArray(v) ? v : []); } catch { return new Set(); }
  };
  let hidden = loadSet(data.hiddenKey);
  let purged = loadSet("workbuddyPurgedThemes");
  const saveHidden = () => { try { localStorage.setItem(data.hiddenKey, JSON.stringify([...hidden])); } catch {} };
  const savePurged = () => { try { localStorage.setItem("workbuddyPurgedThemes", JSON.stringify([...purged])); } catch {} };

  let restoreRow = null, hiddenList = null, hiddenOpen = false;
  const buildHiddenList = () => {
    if (!hiddenList) return;
    hiddenList.textContent = "";
    for (const theme of data.themes) {
      if (!hidden.has(theme.id) || purged.has(theme.id)) continue;
      const it = document.createElement("div");
      it.style.cssText = "display:flex;align-items:center;gap:8px;padding:6px 10px 6px 22px;border-radius:8px;cursor:default;background:color-mix(in srgb, currentColor 5%, transparent);";
      const dot = document.createElement("span");
      dot.style.cssText = "width:8px;height:8px;border-radius:50%;flex:none;background:" + theme.accent + ";";
      const txt = document.createElement("span");
      txt.textContent = theme.name;
      txt.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.75;";
      const restoreBtn = document.createElement("span");
      restoreBtn.textContent = "\\u21ba";
      restoreBtn.title = "\\u6062\\u590d\\u8be5\\u4e3b\\u9898";
      restoreBtn.style.cssText = "flex:none;width:18px;height:18px;line-height:18px;text-align:center;border-radius:50%;color:currentColor;font-size:14px;opacity:.6;cursor:pointer;";
      restoreBtn.addEventListener("mouseenter", () => { restoreBtn.style.background = "rgba(36,201,215,.20)"; restoreBtn.style.color = "#24c9d7"; restoreBtn.style.opacity = "1"; });
      restoreBtn.addEventListener("mouseleave", () => { restoreBtn.style.background = "transparent"; restoreBtn.style.color = "currentColor"; restoreBtn.style.opacity = ".6"; });
      restoreBtn.addEventListener("click", (event) => { event.stopPropagation(); restoreOne(theme.id); });
      const del = document.createElement("span");
      del.textContent = "\\u00d7";
      del.title = "\\u5f7b\\u5e95\\u5220\\u9664";
      del.style.cssText = "flex:none;width:18px;height:18px;line-height:18px;text-align:center;border-radius:50%;color:currentColor;font-size:14px;opacity:.45;cursor:pointer;";
      del.addEventListener("mouseenter", () => { del.style.background = "rgba(220,60,60,.18)"; del.style.color = "#e05555"; del.style.opacity = "1"; });
      del.addEventListener("mouseleave", () => { del.style.background = "transparent"; del.style.color = "currentColor"; del.style.opacity = ".45"; });
      del.addEventListener("click", (event) => { event.stopPropagation(); purgeOne(theme.id); });
      it.append(dot, txt, restoreBtn, del);
      hiddenList.appendChild(it);
    }
  };
  const updateRestoreRow = () => {
    if (hidden.size === 0) {
      if (restoreRow) { restoreRow.remove(); restoreRow = null; }
      if (hiddenList) { hiddenList.remove(); hiddenList = null; }
      hiddenOpen = false;
      return;
    }
    if (!restoreRow) {
      restoreRow = row("\\u5df2\\u9690\\u85cf (" + hidden.size + ")", "currentColor", () => {
        hiddenOpen = !hiddenOpen;
        if (hiddenList) hiddenList.style.display = hiddenOpen ? "block" : "none";
        if (hiddenOpen) buildHiddenList();
      });
      themeGroup.body.appendChild(restoreRow);
      hiddenList = document.createElement("div");
      hiddenList.style.cssText = "display:none;overflow:hidden;border-radius:8px;";
      themeGroup.body.appendChild(hiddenList);
    } else {
      restoreRow.querySelector("span + span").textContent = "\\u5df2\\u9690\\u85cf (" + hidden.size + ")";
      if (hiddenOpen) buildHiddenList();
    }
    if (hiddenOpen) hiddenList.style.display = "block";
  };
  const hideTheme = (id, item) => {
    hidden.add(id); saveHidden();
    item.style.display = "none";
    if (document.documentElement.dataset.workbuddySkin === id) clearTheme();
    updateRestoreRow();
  };
  const restoreOne = (id) => {
    hidden.delete(id); saveHidden();
    const item = rows.get(id);
    if (item) item.style.display = "flex";
    updateRestoreRow();
  };
  const purgeOne = (id) => {
    hidden.delete(id); purged.add(id); saveHidden(); savePurged();
    const item = rows.get(id);
    if (item) { item.remove(); rows.delete(id); }
    updateRestoreRow();
  };
  const addDelete = (item, id) => {
    item.style.display = "flex";
    const text = item.querySelector("span + span");
    if (text) { text.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"; }
    const del = document.createElement("span");
    del.textContent = "\\u00d7";
    del.title = "\\u9690\\u85cf\\u4e3b\\u9898";
    del.style.cssText = "flex:none;width:18px;height:18px;line-height:18px;text-align:center;border-radius:50%;color:currentColor;font-size:14px;opacity:.45;cursor:pointer;";
    del.addEventListener("mouseenter", () => { del.style.background = "rgba(220,60,60,.18)"; del.style.color = "#e05555"; del.style.opacity = "1"; });
    del.addEventListener("mouseleave", () => { del.style.background = "transparent"; del.style.color = "currentColor"; del.style.opacity = ".45"; });
    del.addEventListener("click", (event) => { event.stopPropagation(); hideTheme(id, item); });
    item.appendChild(del);
  };

  // ---- 画面调节：背景（定位/缩放/蒙层）+ 输入框/侧边栏/面板 各自可折叠的「透明 / 虚化 / 折射」----
  const DEFAULT_ADJUST = { pos: "right center", zoom: 100, bgBlur: 0, dim: 0, inAlpha: 0, inBlur: 0, sideAlpha: 0, sideBlur: 0, sysAlpha: 0, sysBlur: 0, itemAlpha: 0 };
  const DEFAULT_PANEL = { alpha: 0, blur: 0 };
  const PANEL_KEY = "workbuddySkinPanel";
  const loadPanel = () => { try { const v = JSON.parse(localStorage.getItem(PANEL_KEY) ?? "null") || {}; return { alpha: typeof v.alpha === "number" ? v.alpha : DEFAULT_PANEL.alpha, blur: typeof v.blur === "number" ? v.blur : DEFAULT_PANEL.blur }; } catch { return { ...DEFAULT_PANEL }; } };
  const savePanel = (v) => { try { localStorage.setItem(PANEL_KEY, JSON.stringify(v)); } catch {} };
  const applyPanelVars = () => { const v = loadPanel(); const st = document.documentElement.style; st.setProperty("--wb-panel-alpha", v.alpha + "%"); st.setProperty("--wb-panel-blur", v.blur + "px"); };
  const loadAdjustAll = () => {
    try { const v = JSON.parse(localStorage.getItem(data.adjustKey) ?? "{}"); return v && typeof v === "object" ? v : {}; } catch { return {}; }
  };
  const getAdjust = (id) => ({ ...DEFAULT_ADJUST, ...(loadAdjustAll()[id] ?? {}) });
  const saveAdjust = (id, adj) => {
    const all = loadAdjustAll(); all[id] = adj;
    try { localStorage.setItem(data.adjustKey, JSON.stringify(all)); } catch {}
  };
  const ADJUST_VARS = ["--wb-pos", "--wb-size", "--wb-bg-blur", "--wb-overlay-left", "--wb-overlay-bottom", "--wb-input-alpha", "--wb-input-blur", "--wb-side-alpha", "--wb-side-blur", "--wb-sys-bg", "--wb-sys-blur", "--wb-item-alpha"];
  // 旧版本遗留的内联变量，注入新脚本时顺手清掉
  for (const p of ["--wb-item-blur", "--wb-overlay-main", "--wb-sys-alpha"]) document.documentElement.style.removeProperty(p);
  const clearAdjustVars = () => { for (const p of ADJUST_VARS) document.documentElement.style.removeProperty(p); };

  const adjustSection = document.createElement("div");
  adjustSection.style.cssText = "padding:4px 6px 2px;";
  const makeSubGroup = (title, open) => {
    const g = makeGroup(title, open);
    g.wrap.style.margin = "0 0 2px";
    g.wrap.style.borderRadius = "8px";
    g.body.style.paddingLeft = "2px"; g.body.style.paddingRight = "2px";
    adjustSection.appendChild(g.wrap);
    return g;
  };
  const bgGroup = makeSubGroup("\\u80cc\\u666f", true);
  const inputGroup = makeSubGroup("\\u8f93\\u5165\\u6846", true);
  const sideGroup = makeSubGroup("\\u4fa7\\u8fb9\\u680f", false);
  const panelGroup = makeSubGroup("\\u9762\\u677f", false);
  const glassGroup = makeSubGroup("\\u73bb\\u7483\\u901a\\u7528", false);

  const grid = document.createElement("div");
  grid.style.cssText = "display:grid;grid-template-columns:repeat(3,22px);grid-gap:4px;margin:2px 0 4px;";
  const POSITIONS = [
    ["left top", "\\u2196"], ["center top", "\\u2191"], ["right top", "\\u2197"],
    ["left center", "\\u2190"], ["center", "\\u25cf"], ["right center", "\\u2192"],
    ["left bottom", "\\u2199"], ["center bottom", "\\u2193"], ["right bottom", "\\u2198"],
  ];
  const gridBtns = new Map();
  for (const [pos, glyph] of POSITIONS) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = glyph; b.title = pos;
    b.style.cssText = "width:22px;height:22px;border-radius:5px;border:1px solid color-mix(in srgb, currentColor 22%, transparent);background:color-mix(in srgb, currentColor 6%, transparent);cursor:pointer;font-size:11px;line-height:1;padding:0;color:inherit;";
    b.addEventListener("click", () => updateAdjust({ pos }));
    gridBtns.set(pos, b); grid.appendChild(b);
  }
  bgGroup.body.appendChild(grid);

  const makeSlider = (label, min, max, step, key, unit, onInput, host) => {
    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;align-items:center;gap:6px;margin-top:5px;";
    const lab = document.createElement("span"); lab.textContent = label; lab.style.cssText = "flex:none;width:56px;";
    const input = document.createElement("input"); input.type = "range"; input.min = min; input.max = max; input.step = step;
    input.style.cssText = "flex:1;min-width:90px;accent-color:#24c9d7;";
    const val = document.createElement("span"); val.style.cssText = "flex:none;width:40px;text-align:right;font-variant-numeric:tabular-nums;";
    input.addEventListener("input", () => { val.textContent = input.value + unit; if (onInput) onInput(Number(input.value)); else updateAdjust({ [key]: Number(input.value) }); });
    wrap.append(lab, input, val);
    (host || adjustSection).appendChild(wrap);
    return { input, val };
  };

  // 背景：缩放 + 蒙层
  const zoomCtl = makeSlider("\\u7f29\\u653e", 100, 200, 5, "zoom", "%", null, bgGroup.body);
  // 背景虚化：0~20px、每档 0.2px，极细腻，逐档都有微弱可见变化
  const bgBlurCtl = makeSlider("\\u865a\\u5316", 0, 20, 0.2, "bgBlur", "px", null, bgGroup.body);
  bgBlurCtl.input.style.accentColor = "#8a7cff";
  const dimCtl = makeSlider("\\u8499\\u5c42", 0, 100, 5, "dim", "%", null, bgGroup.body);

  // 液态玻璃折射参数（每个目标各自一份）
  const lgSaved = (() => { try { return JSON.parse(localStorage.getItem("workbuddySkinLiquid") || "null") || {}; } catch { return {}; } })();
  const numOr = (v, d) => (typeof v === "number" ? v : d);
  const lg = {
    inputShift: numOr(lgSaved.inputShift, 12),
    sidebarShift: numOr(lgSaved.sidebarShift, 12),
    panelShift: numOr(lgSaved.panelShift, 12),
    dispersion: Math.round(numOr(lgSaved.dispersion, 0.13) * 100),
  };
  const pushLiquid = () => {
    const api = window.__workbuddyLiquidGlass;
    if (api && api.setParams) api.setParams({ inputShift: lg.inputShift, sidebarShift: lg.sidebarShift, panelShift: lg.panelShift, dispersion: lg.dispersion / 100 });
  };

  // 输入框
  const inAlphaCtl = makeSlider("\\u900f\\u660e", 0, 100, 5, "inAlpha", "%", null, inputGroup.body);
  const inBlurCtl = makeSlider("\\u865a\\u5316", 0, 30, 1, "inBlur", "px", null, inputGroup.body);
  const lgInCtl = makeSlider("\\u6298\\u5c04", 0, 30, 1, "lgIn", "px", (v) => { lg.inputShift = v; pushLiquid(); }, inputGroup.body);
  // 侧边栏
  const sideAlphaCtl = makeSlider("\\u900f\\u660e", 0, 100, 5, "sideAlpha", "%", null, sideGroup.body);
  const sideBlurCtl = makeSlider("\\u865a\\u5316", 0, 30, 1, "sideBlur", "px", null, sideGroup.body);
  const lgSideCtl = makeSlider("\\u6298\\u5c04", 0, 30, 1, "lgSide", "px", (v) => { lg.sidebarShift = v; pushLiquid(); }, sideGroup.body);
  // 面板
  const panelAlphaCtl = makeSlider("\\u900f\\u660e", 0, 100, 2, "panelAlpha", "%", (v) => updatePanel({ alpha: v }), panelGroup.body);
  const panelBlurCtl = makeSlider("\\u865a\\u5316", 0, 40, 1, "panelBlur", "px", (v) => updatePanel({ blur: v }), panelGroup.body);
  const lgPanelCtl = makeSlider("\\u6298\\u5c04", 0, 30, 1, "lgPanel", "px", (v) => { lg.panelShift = v; pushLiquid(); }, panelGroup.body);
  // 玻璃通用：色散
  const lgDispCtl = makeSlider("\\u8272\\u6563", 0, 25, 1, "lgDisp", "%", (v) => { lg.dispersion = v; pushLiquid(); }, glassGroup.body);

  // 系统：定时任务 / 资料库 / 专家·技能·连接器 / 消息中心
  const sysHint = document.createElement("div");
  sysHint.textContent = "\\u5b9a\\u65f6\\u4efb\\u52a1 \\u00b7 \\u8d44\\u6599\\u5e93 \\u00b7 \\u4e13\\u5bb6\\u00b7\\u6280\\u80fd\\u00b7\\u8fde\\u63a5\\u5668 \\u00b7 \\u6d88\\u606f\\u4e2d\\u5fc3";
  sysHint.style.cssText = "padding:2px 2px 0;font-size:11px;opacity:.62;line-height:1.5;";
  sysGroup.body.appendChild(sysHint);
  const sysAlphaCtl = makeSlider("\\u80cc\\u666f", 0, 100, 5, "sysAlpha", "%", null, sysGroup.body);
  const sysBlurCtl = makeSlider("\\u865a\\u5316", 0, 30, 1, "sysBlur", "px", null, sysGroup.body);
  const sysItemAlphaCtl = makeSlider("\\u900f\\u660e", 0, 100, 5, "itemAlpha", "%", null, sysGroup.body);

  const syncLiquidUi = () => {
    lgInCtl.input.value = String(lg.inputShift); lgInCtl.val.textContent = lg.inputShift + "px";
    lgSideCtl.input.value = String(lg.sidebarShift); lgSideCtl.val.textContent = lg.sidebarShift + "px";
    lgPanelCtl.input.value = String(lg.panelShift); lgPanelCtl.val.textContent = lg.panelShift + "px";
    lgDispCtl.input.value = String(lg.dispersion); lgDispCtl.val.textContent = lg.dispersion + "%";
  };
  syncLiquidUi();

  const resetBtn = document.createElement("button");
  resetBtn.type = "button"; resetBtn.textContent = "\\u91cd\\u7f6e\\u8c03\\u8282";
  resetBtn.style.cssText = "margin:8px 0 2px;padding:5px 12px;border-radius:8px;border:1px solid color-mix(in srgb, currentColor 24%, transparent);background:color-mix(in srgb, currentColor 7%, transparent);cursor:pointer;font:inherit;color:inherit;";
  resetBtn.addEventListener("mouseenter", () => { resetBtn.style.background = "color-mix(in srgb, currentColor 14%, transparent)"; });
  resetBtn.addEventListener("mouseleave", () => { resetBtn.style.background = "color-mix(in srgb, currentColor 7%, transparent)"; });
  resetBtn.addEventListener("click", () => {
    updateAdjust({ ...DEFAULT_ADJUST });
    updatePanel({ ...DEFAULT_PANEL });
    lg.inputShift = 12; lg.sidebarShift = 12; lg.panelShift = 12; lg.dispersion = 13;
    syncLiquidUi();
    pushLiquid();
  });
  adjustSection.appendChild(resetBtn);

  const syncAdjustUi = (id) => {
    const a = getAdjust(id);
    for (const [pos, b] of gridBtns) {
      const on = pos === a.pos;
      b.style.background = on ? "color-mix(in srgb, #24c9d7 34%, transparent)" : "color-mix(in srgb, currentColor 6%, transparent)";
      b.style.borderColor = on ? "#24c9d7" : "color-mix(in srgb, currentColor 22%, transparent)";
      b.style.fontWeight = on ? "700" : "400";
    }
    zoomCtl.input.value = String(a.zoom); zoomCtl.val.textContent = a.zoom + "%";
    bgBlurCtl.input.value = String(a.bgBlur ?? 0); bgBlurCtl.val.textContent = (a.bgBlur ?? 0) + "px";
    dimCtl.input.value = String(a.dim); dimCtl.val.textContent = a.dim + "%";
    inAlphaCtl.input.value = String(a.inAlpha); inAlphaCtl.val.textContent = a.inAlpha + "%";
    inBlurCtl.input.value = String(a.inBlur); inBlurCtl.val.textContent = a.inBlur + "px";
    sideAlphaCtl.input.value = String(a.sideAlpha); sideAlphaCtl.val.textContent = a.sideAlpha + "%";
    sideBlurCtl.input.value = String(a.sideBlur); sideBlurCtl.val.textContent = a.sideBlur + "px";
    sysAlphaCtl.input.value = String(a.sysAlpha ?? 0); sysAlphaCtl.val.textContent = (a.sysAlpha ?? 0) + "%";
    sysBlurCtl.input.value = String(a.sysBlur ?? 0); sysBlurCtl.val.textContent = (a.sysBlur ?? 0) + "px";
    sysItemAlphaCtl.input.value = String(a.itemAlpha ?? 0); sysItemAlphaCtl.val.textContent = (a.itemAlpha ?? 0) + "%";
    const pv = loadPanel();
    panelAlphaCtl.input.value = String(pv.alpha); panelAlphaCtl.val.textContent = pv.alpha + "%";
    panelBlurCtl.input.value = String(pv.blur); panelBlurCtl.val.textContent = pv.blur + "px";
    syncLiquidUi();
  };
  const applyAdjust = (id) => {
    const a = getAdjust(id);
    const s = document.documentElement.style;
    s.setProperty("--wb-pos", a.pos);
    s.setProperty("--wb-size", Number(a.zoom) === 100 ? "cover" : a.zoom + "% auto");
    s.setProperty("--wb-bg-blur", (a.bgBlur ?? 0) + "px");
    const k = Math.max(0, Math.min(100, Number(a.dim))) / 100;
    s.setProperty("--wb-overlay-left", (96 * k).toFixed(1) + "%");
    s.setProperty("--wb-overlay-bottom", (78 * k).toFixed(1) + "%");
    s.setProperty("--wb-input-alpha", a.inAlpha + "%");
    s.setProperty("--wb-input-blur", a.inBlur + "px");
    s.setProperty("--wb-side-alpha", a.sideAlpha + "%");
    s.setProperty("--wb-side-blur", a.sideBlur + "px");
    s.setProperty("--wb-sys-bg", (a.sysAlpha ?? 0) + "%");
    s.setProperty("--wb-sys-blur", (a.sysBlur ?? 0) + "px");
    s.setProperty("--wb-item-alpha", (a.itemAlpha ?? 0) + "%");
    syncAdjustUi(id);
  };
  function updatePanel(patch) {
    const next = { ...loadPanel(), ...patch };
    savePanel(next);
    applyPanelVars();
    panelAlphaCtl.input.value = String(next.alpha); panelAlphaCtl.val.textContent = next.alpha + "%";
    panelBlurCtl.input.value = String(next.blur); panelBlurCtl.val.textContent = next.blur + "px";
    try { window.__workbuddyLiquidGlass && window.__workbuddyLiquidGlass.refresh && window.__workbuddyLiquidGlass.refresh(); } catch (e) {}
  }
  const updateAdjust = (patch) => {
    const id = document.documentElement.dataset.workbuddySkin;
    if (!id) return;
    const next = { ...getAdjust(id), ...patch };
    saveAdjust(id, next);
    applyAdjust(id);
  };

  const isLightSurface = (hex) => {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || "");
    if (!m) return true;
    const v = parseInt(m[1], 16);
    return (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) > 140;
  };
  // 同步切换 WorkBuddy 的 VS Code 主题模式，让原生控件（输入框/按钮等）跟着深浅色变
  const applyMode = (surface) => {
    const dark = !isLightSurface(surface);
    const body = document.body;
    const html = document.documentElement;
    body.dataset.vscodeThemeKind = dark ? "vscode-dark" : "vscode-light";
    body.dataset.vscodeThemeName = dark ? "IDE Dark" : "IDE Light";
    html.style.colorScheme = dark ? "dark" : "light";
    ["light", "vscode-light", "cb-light", "dark", "vscode-dark", "cb-dark"].forEach((cls) => {
      const isDarkCls = cls === "dark" || cls === "vscode-dark" || cls === "cb-dark";
      body.classList.toggle(cls, dark ? isDarkCls : !isDarkCls);
      html.classList.toggle(cls, dark ? isDarkCls : !isDarkCls);
    });
  };
  // 主题持久化：用户选过的主题写入 localStorage，重启应用后自启动补注入时优先恢复
  const loadSavedActive = () => {
    try { const raw = localStorage.getItem(data.activeKey); return raw === null ? undefined : JSON.parse(raw); } catch { return undefined; }
  };
  const saveActive = (id) => { try { localStorage.setItem(data.activeKey, JSON.stringify(id)); } catch {} };
  const setTheme = (id) => {
    const theme = data.themes.find((candidate) => candidate.id === id);
    if (!theme) return;
    style.textContent = theme.css;
    document.documentElement.dataset.workbuddySkin = theme.id;
    document.documentElement.style.setProperty("--wb-panel-surface", theme.surface);
    document.documentElement.style.setProperty("--wb-panel-text", theme.text);
    applyMode(theme.surface);
    applyAdjust(theme.id);
    paint(theme.id);
    saveActive(theme.id);
  };
  const clearTheme = () => {
    style.textContent = "";
    delete document.documentElement.dataset.workbuddySkin;
    document.documentElement.style.removeProperty("--wb-panel-surface");
    document.documentElement.style.removeProperty("--wb-panel-text");
    applyMode("#ffffff");
    clearAdjustVars();
    paint(null);
    saveActive(null);
  };

  for (const theme of data.themes) {
    if (purged.has(theme.id)) continue;
    const item = row(theme.name, theme.accent, () => { setTheme(theme.id); closePanel(); });
    addDelete(item, theme.id);
    if (hidden.has(theme.id)) item.style.display = "none";
    rows.set(theme.id, item);
    themeGroup.body.appendChild(item);
  }

  // ---- 自定义图片：本地选图 -> 压缩 -> 取色 -> 生成 CSS -> 持久化 ----
  const buildCustomCss = (dataUrl, colors) => data.cssTemplate
    .split(data.sentinels.hero).join(dataUrl)
    .split(data.sentinels.accent).join(colors.accent)
    .split(data.sentinels.secondary).join(colors.secondary)
    .split(data.sentinels.surface).join(colors.surface)
    .split(data.sentinels.text).join(colors.text)
    .split(data.sentinels.id).join(data.customId);

  const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  const extractPalette = (canvas) => {
    const ctx = canvas.getContext("2d");
    const { data: px } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const buckets = new Map();
    let lumSum = 0, count = 0;
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i], g = px[i + 1], b = px[i + 2];
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      lumSum += lum; count += 1;
      const sat = max === 0 ? 0 : (max - min) / max;
      if (sat < 0.18 || lum < 24 || lum > 245) continue;   // 灰、过暗、过曝不参与取主色
      const d = max - min || 1;
      let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
      const bucket = Math.round(h) % 6 * 2 + (sat > 0.55 ? 1 : 0);
      const entry = buckets.get(bucket) ?? { w: 0, r: 0, g: 0, b: 0, h: h * 60 };
      const weight = sat * sat;
      entry.w += weight; entry.r += r * weight; entry.g += g * weight; entry.b += b * weight;
      buckets.set(bucket, entry);
    }
    const avgLum = count ? lumSum / count : 128;
    const ranked = [...buckets.values()].sort((a, b2) => b2.w - a.w)
      .map((e) => ({ rgb: [e.r / e.w, e.g / e.w, e.b / e.w], h: e.h, w: e.w }));
    const accent = ranked[0]?.rgb ?? [36, 201, 215];
    const second = ranked.find((e) => Math.abs(e.h - (ranked[0]?.h ?? 0)) > 50)?.rgb
      ?? mix(accent, [255, 255, 255], 0.35);
    const light = avgLum > 128;
    const surface = light ? mix(accent, [252, 252, 255], 0.92) : mix(accent, [12, 12, 18], 0.86);
    const text = light ? mix(accent, [16, 24, 40], 0.82) : mix(accent, [244, 246, 252], 0.85);
    return {
      accent: hex(...accent),
      secondary: hex(...second),
      surface: hex(...surface),
      text: hex(...text),
    };
  };

  const applyCustomTheme = (theme) => {
    style.textContent = buildCustomCss(theme.dataUrl, theme.colors);
    document.documentElement.dataset.workbuddySkin = data.customId;
    document.documentElement.style.setProperty("--wb-panel-surface", theme.colors.surface);
    document.documentElement.style.setProperty("--wb-panel-text", theme.colors.text);
    applyMode(theme.colors.surface);
    applyAdjust(data.customId);
    ensureCustomRow(theme);
    paint(data.customId);
    saveActive(data.customId);
  };

  let customRow = null;
  const deleteCustom = () => {
    try { localStorage.removeItem(data.storageKey); } catch {}
    if (document.documentElement.dataset.workbuddySkin === data.customId) clearTheme();
    customRow?.remove();
    rows.delete(data.customId);
    customRow = null;
  };
  const ensureCustomRow = (theme) => {
    if (customRow) { customRow.querySelector("span + span").textContent = theme.name; customRow.firstChild.style.background = theme.colors.accent; return; }
    customRow = row(theme.name, theme.colors.accent, () => { applyCustomTheme(loadCustom() ?? theme); closePanel(); }, uploadRow);
    const text = customRow.querySelector("span + span");
    text.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    const del = document.createElement("span");
    del.textContent = "\\u00d7";
    del.title = "\\u5220\\u9664\\u81ea\\u5b9a\\u4e49\\u4e3b\\u9898";
    del.style.cssText = "flex:none;width:18px;height:18px;line-height:18px;text-align:center;border-radius:50%;color:rgba(0,0,0,.45);font-size:14px;";
    del.addEventListener("mouseenter", () => { del.style.background = "rgba(220,60,60,.15)"; del.style.color = "#c03030"; });
    del.addEventListener("mouseleave", () => { del.style.background = "transparent"; del.style.color = "rgba(0,0,0,.45)"; });
    del.addEventListener("click", (event) => { event.stopPropagation(); deleteCustom(); });
    customRow.appendChild(del);
    rows.set(data.customId, customRow);
  };

  const loadCustom = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(data.storageKey) ?? "null");
      return saved && saved.dataUrl && saved.colors ? saved : null;
    } catch { return null; }
  };
  const saveCustom = (theme) => {
    try { localStorage.setItem(data.storageKey, JSON.stringify(theme)); }
    catch (error) { console.warn("WorkBuddy Skin：自定义主题图片过大，本次生效但重启后不保留", error); }
  };

  const importFromDataUrl = (dataUrl, name) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1600 / img.width);
      const full = document.createElement("canvas");
      full.width = Math.round(img.width * scale);
      full.height = Math.round(img.height * scale);
      full.getContext("2d").drawImage(img, 0, 0, full.width, full.height);
      const sample = document.createElement("canvas");
      sample.width = 48; sample.height = Math.max(1, Math.round(48 * img.height / img.width));
      sample.getContext("2d").drawImage(img, 0, 0, sample.width, sample.height);
      const theme = {
        name: name || "\\u6211\\u7684\\u56fe\\u7247",
        dataUrl: full.toDataURL("image/webp", 0.8),
        colors: extractPalette(sample),
      };
      saveCustom(theme);
      applyCustomTheme(theme);
      resolve(theme.colors);
    };
    img.onerror = () => reject(new Error("图片读取失败"));
    img.src = dataUrl;
  });

  const picker = document.createElement("input");
  picker.type = "file";
  picker.accept = "image/png,image/jpeg,image/webp";
  picker.style.display = "none";
  picker.addEventListener("change", () => {
    const file = picker.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => importFromDataUrl(reader.result, file.name.replace(/\\.[a-z0-9]+$/i, ""));
    reader.readAsDataURL(file);
    picker.value = "";
    closePanel();
  });

  const uploadRow = row("\\uff0b \\u81ea\\u5b9a\\u4e49\\u56fe\\u7247", "rgba(36,201,215,.9)", () => picker.click());
  uploadRow.style.borderTop = "1px solid color-mix(in srgb, currentColor 12%, transparent)";
  themeGroup.body.appendChild(uploadRow);

  const native = row("\\u539f\\u751f\\u754c\\u9762", "color-mix(in srgb, currentColor 40%, transparent)", () => { clearTheme(); closePanel(); });
  rows.set(null, native);
  themeGroup.body.appendChild(native);

  adjustGroup.body.appendChild(adjustSection);
  updateRestoreRow();

  const saved = loadCustom();
  if (saved) ensureCustomRow(saved);

  // 点击弹性反馈：只做图标回弹，不加光圈
  let lastFx = 0;
  const playClickFx = () => {
    const now = performance.now();
    if (now - lastFx < 100) return;
    lastFx = now;
    try {
      button.animate(
        [{ transform: "scale(1)" }, { transform: "scale(.82)", offset: .24 }, { transform: "scale(1.15)", offset: .58 }, { transform: "scale(1)" }],
        { duration: 360, easing: "cubic-bezier(.25,.8,.25,1)" }
      );
    } catch (e) {}
  };

  // 图标自由拖拽 + 右击隐藏：拖到屏幕边缘自动半藏（只露一半），右击菜单可隐藏/显示
  const POS_KEY = "workbuddySkinIconPos";
  const loadPos = () => {
    try {
      const v = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (v && typeof v.x === "number" && typeof v.y === "number") return { x: v.x, y: v.y, hidden: typeof v.hidden === "string" ? v.hidden : null };
    } catch (e) {}
    return null;
  };
  let hiddenEdge = null, lastFull = null;
  const savePos = (x, y, edge) => { try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(x), y: Math.round(y), hidden: edge || null })); } catch (e) {} };
  const place = (x, y, edge) => {
    hiddenEdge = edge || null;
    const W = window.innerWidth, H = window.innerHeight, half = 19;
    if (edge === "right") x = W - half;
    else if (edge === "left") x = -half;
    else x = Math.max(0, Math.min(W - 38, x));
    if (edge === "top") y = -half;
    else if (edge === "bottom") y = H - half;
    else y = Math.max(0, Math.min(H - 38, y));
    root.style.left = x + "px";
    root.style.top = y + "px";
    root.style.right = "auto";
    button.style.borderRadius = edge === "right" ? "19px 0 0 19px" : edge === "left" ? "0 19px 19px 0" : edge === "top" ? "0 0 19px 19px" : edge === "bottom" ? "19px 19px 0 0" : "50%";
    button.style.boxShadow = edge ? "0 0 0 1px rgba(255,255,255,.24),0 3px 14px rgba(0,0,0,.4)" : "0 3px 12px rgba(0,0,0,.34),inset 0 0 0 1px rgba(0,0,0,.20)";
    const flipLeft = x < 252;
    panel.style.right = flipLeft ? "auto" : "0";
    panel.style.left = flipLeft ? "0" : "auto";
    panel.style.transformOrigin = flipLeft ? "top left" : "top right";
    return { x, y };
  };
  const detectEdge = (x, y) => {
    const W = window.innerWidth, H = window.innerHeight, T = 30;
    const d = [
      ["right", W - (x + 38)], ["left", x], ["top", y], ["bottom", H - (y + 38)]
    ].sort((a, b2) => a[1] - b2[1]);
    return d[0][1] <= T ? d[0][0] : null;
  };
  const unhide = (open) => {
    if (!hiddenEdge) return;
    const p = lastFull || { x: Math.max(0, window.innerWidth - 54), y: 48 };
    const pos = place(p.x, p.y, null);
    savePos(pos.x, pos.y, null);
    try { window.__workbuddyLiquidGlass && window.__workbuddyLiquidGlass.refresh && window.__workbuddyLiquidGlass.refresh(); } catch (e) {}
    if (open) openPanel();
  };
  const hideToEdge = (edge) => {
    closeCtx();
    if (panelOpen) closePanel();
    const r = root.getBoundingClientRect();
    if (!hiddenEdge) lastFull = { x: r.left, y: r.top };
    const pos = place(r.left, r.top, edge || "right");
    savePos(pos.x, pos.y, hiddenEdge);
    try { window.__workbuddyLiquidGlass && window.__workbuddyLiquidGlass.refresh && window.__workbuddyLiquidGlass.refresh(); } catch (e) {}
  };
  const savedPos = loadPos();
  if (savedPos) {
    if (savedPos.hidden) { lastFull = { x: savedPos.x, y: savedPos.y }; place(savedPos.x, savedPos.y, savedPos.hidden); }
    else place(savedPos.x, savedPos.y, null);
  } else place(Math.max(0, window.innerWidth - 54), 48, null);

  // 右击菜单
  const ctxMenu = document.createElement("div");
  ctxMenu.style.cssText = "display:none;position:fixed;z-index:2147483001;min-width:108px;padding:4px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:color-mix(in srgb, var(--wb-panel-surface, #1b2236) 84%, transparent);backdrop-filter:blur(18px) saturate(180%);box-shadow:0 10px 28px rgba(0,0,0,.34);color:var(--wb-panel-text, #eaf0ff);font:500 12px/1.4 system-ui;";
  const ctxItem = (label, fn) => {
    const it = document.createElement("button");
    it.type = "button"; it.textContent = label;
    it.style.cssText = "display:block;width:100%;padding:6px 10px;border:0;border-radius:6px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;";
    it.addEventListener("mouseenter", () => { it.style.background = "color-mix(in srgb, currentColor 12%, transparent)"; });
    it.addEventListener("mouseleave", () => { it.style.background = "transparent"; });
    it.addEventListener("click", (e) => { e.stopPropagation(); closeCtx(); fn(); });
    ctxMenu.appendChild(it);
    return it;
  };
  const ctxHide = ctxItem("\\u9690\\u85cf\\u56fe\\u6807", () => hideToEdge("right"));
  const ctxShow = ctxItem("\\u663e\\u793a\\u56fe\\u6807", () => unhide(false));
  ctxItem("\\u6062\\u590d\\u9ed8\\u8ba4\\u4f4d\\u7f6e", () => {
    closeCtx();
    if (panelOpen) closePanel();
    const pos = place(Math.max(0, window.innerWidth - 54), 48, null);
    lastFull = { x: pos.x, y: pos.y };
    savePos(pos.x, pos.y, null);
  });
  const closeCtx = () => { ctxMenu.style.display = "none"; };
  const openCtx = (x, y) => {
    ctxHide.style.display = hiddenEdge ? "none" : "block";
    ctxShow.style.display = hiddenEdge ? "block" : "none";
    ctxMenu.style.display = "block";
    const w = ctxMenu.offsetWidth, h = ctxMenu.offsetHeight;
    ctxMenu.style.left = Math.max(4, Math.min(window.innerWidth - w - 4, x)) + "px";
    ctxMenu.style.top = Math.max(4, Math.min(window.innerHeight - h - 4, y)) + "px";
  };
  button.addEventListener("contextmenu", (e) => { e.preventDefault(); openCtx(e.clientX, e.clientY); });
  document.addEventListener("pointerdown", (e) => { if (!ctxMenu.contains(e.target) && e.target !== button) closeCtx(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCtx(); });
  window.addEventListener("resize", () => {
    const r = root.getBoundingClientRect();
    if (hiddenEdge) place(r.left, r.top, hiddenEdge);
    else { const p = place(r.left, r.top, null); lastFull = { x: p.x, y: p.y }; }
  });

  let dragging = false, moved = false, suppressClick = false, sx = 0, sy = 0, ox = 0, oy = 0;
  button.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    closeCtx();
    dragging = true; moved = false; sx = e.clientX; sy = e.clientY;
    const r = root.getBoundingClientRect(); ox = r.left; oy = r.top;
    try { button.setPointerCapture(e.pointerId); } catch (err) {}
    button.style.cursor = "grabbing";
  });
  button.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved && Math.hypot(dx, dy) > 4) {
      moved = true; button.style.opacity = ".85";
      if (hiddenEdge) { lastFull = { x: ox, y: oy }; hiddenEdge = null; button.style.borderRadius = "50%"; if (panelOpen) closePanel(); }
    }
    if (moved) place(ox + dx, oy + dy, null);
  });
  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    button.style.cursor = "grab"; button.style.opacity = "";
    try { button.releasePointerCapture(e.pointerId); } catch (err) {}
    if (moved) {
      const r = root.getBoundingClientRect();
      const edge = detectEdge(r.left, r.top);
      if (edge) {
        if (!hiddenEdge) lastFull = { x: r.left, y: r.top };
        const pos = place(r.left, r.top, edge);
        savePos(pos.x, pos.y, edge);
      } else {
        const pos = place(r.left, r.top, null);
        lastFull = { x: pos.x, y: pos.y };
        savePos(pos.x, pos.y, null);
      }
      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 60);
      e.preventDefault();
    }
  };
  button.addEventListener("pointerup", endDrag);
  button.addEventListener("pointercancel", endDrag);
  button.addEventListener("click", () => {
    if (suppressClick) return;
    playClickFx();
    if (hiddenEdge) unhide(true);
    else togglePanel();
  });

  root.append(button, panel, picker, ctxMenu);
  document.body.appendChild(root);
  applyPanelVars();
  // 自启动补注入（preferSaved）时优先恢复上次选中的主题；命令行显式切换时以传入主题为准
  const savedActive = data.preferSaved ? loadSavedActive() : undefined;
  const customSaved = loadCustom();
  if (savedActive === null) clearTheme();
  else if (savedActive === data.customId && customSaved) applyCustomTheme(customSaved);
  else if (typeof savedActive === "string" && !purged.has(savedActive) && data.themes.some((t) => t.id === savedActive)) setTheme(savedActive);
  else if (data.activeId === null) clearTheme();
  else setTheme(data.activeId);

  // 供脚本化调用与测试：window.__workbuddySkin.importFromDataUrl(dataUrl, name)
  window.__workbuddySkin = { importFromDataUrl, setTheme, clearTheme, deleteCustom, hideTheme, updateAdjust, getAdjust };
  return true;
})();
${buildLiquidGlassScript()}`;
}
