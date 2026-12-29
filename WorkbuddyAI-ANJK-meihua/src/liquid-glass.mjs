// iOS 液态玻璃折射运行时
// 原理：全带宽单调 smoothstep 位移剖面（m = 1 - smoothstep(depth/bezel)，shift <= 0.55×bezel
// 保证采样映射单调不折叠）+ 定向 specular 贴图 + backdrop-filter: url(#filter) blur() saturate()
// 覆盖对象：输入框、侧边栏、控制面板、账号弹层、系统画面、项目卡片
export function buildLiquidGlassScript() {
  return `(() => {
  (function () {
    var W = window;
    try { if (W.__workbuddyLiquidGlass && W.__workbuddyLiquidGlass.destroy) W.__workbuddyLiquidGlass.destroy(); } catch (e) {}
    var NS = "http://www.w3.org/2000/svg";
    // 可调参数：inputShift/sidebarShift/panelShift/sysShift/itemShift 最大折射位移(px)、dispersion 色散强度(0~0.3)
    var P = { inputShift: 12, sidebarShift: 12, panelShift: 12, sysShift: 12, itemShift: 10, dispersion: 0.13 };
    // 只有面板可调的 4 项从 localStorage 恢复；sysShift / itemShift 保持内置默认值，避免旧版本残留的测试值影响画面
    try {
      var saved = JSON.parse(localStorage.getItem("workbuddySkinLiquid") || "null");
      if (saved && typeof saved === "object") {
        if (typeof saved.inputShift === "number") P.inputShift = saved.inputShift;
        if (typeof saved.sidebarShift === "number") P.sidebarShift = saved.sidebarShift;
        if (typeof saved.panelShift === "number") P.panelShift = saved.panelShift;
        if (typeof saved.dispersion === "number") P.dispersion = saved.dispersion;
      }
    } catch (e) {}
    // bezel 与 shift 严格满足 shift/bezel <= 0.55（全带宽 smoothstep 的最大导数 1.5*shift/bezel < 1），
    // 保证采样映射单调、圆角与长边永不折叠（无锯齿/双层边/暗角）
    var TARGETS = [
      { key: "input", sel: ".cr-input-container", minW: 40, minH: 24, radius: 24, bezel: 54, gain: 1.0, shiftKey: "inputShift" },
      { key: "sidebar", sel: "[data-view-id=sidebar]", minW: 80, minH: 120, radius: 20, bezel: 46, gain: 0.85, shiftKey: "sidebarShift" },
      { key: "panel", sel: "#workbuddy-skin-menu > div", minW: 80, minH: 60, radius: 16, bezel: 34, gain: 0.50, shiftKey: "panelShift" },
      { key: "popover", sel: ".user-menu-popover", minW: 160, minH: 120, radius: 16, bezel: 34, gain: 0.50, shiftKey: "panelShift" },
      { key: "sys", sel: ".automation-main-page, .home-layout-page-pc, .expert-center-page, .skill-market, .connector-panel, .notifications-panel", minW: 260, minH: 200, radius: 16, bezel: 44, gain: 0.75, shiftKey: "sysShift" },
      { key: "item", sel: 'article[class*="_card_"], .sm-card, .connector-card', minW: 120, minH: 60, radius: 16, bezel: 40, gain: 0.70, shiftKey: "itemShift" }
    ];
    var state = { items: [], svg: null, defs: null, seq: 0, timer: 0, fallback: 0, settle: 0, ro: null, mo: null, tick: 0, rebuild: 0 };

    function sdf(px, py, hx, hy, r) {
      var qx = Math.abs(px) - (hx - r), qy = Math.abs(py) - (hy - r);
      var ax = qx > 0 ? qx : 0, ay = qy > 0 ? qy : 0;
      return Math.min(Math.max(qx, qy), 0) + Math.sqrt(ax * ax + ay * ay) - r;
    }
    function smooth01(t) { if (t <= 0) return 0; if (t >= 1) return 1; return t * t * (3 - 2 * t); }

    function buildMaps(w, h, radius, bezel, key) {
      // 大元素（侧边栏）降采样生成贴图，feImage 拉伸回原尺寸
      var k = Math.min(1, Math.sqrt((key === "item" ? 30000 : 250000) / Math.max(1, w * h)));
      var cw = Math.max(8, Math.round(w * k)), ch = Math.max(8, Math.round(h * k));
      var cv = document.createElement("canvas"); cv.width = cw; cv.height = ch;
      var ctx = cv.getContext("2d");
      var img = ctx.createImageData(cw, ch); var d = img.data;
      var sv = document.createElement("canvas"); sv.width = cw; sv.height = ch;
      var sctx = sv.getContext("2d");
      var simg = sctx.createImageData(cw, ch); var sd = simg.data;
      var hx = w / 2, hy = h / 2;
      var r = Math.min(radius, hx, hy);
      var eps = Math.max(1, Math.min(3, bezel * 0.08));
      var Lx = key === "sidebar" ? 0.62 : -0.5, Ly = -0.8; var ll = Math.sqrt(Lx * Lx + Ly * Ly); Lx /= ll; Ly /= ll;
      var glowK = 0.6 * bezel;
      for (var y = 0; y < ch; y++) {
        for (var x = 0; x < cw; x++) {
          var px = (x + 0.5) / k - hx, py = (y + 0.5) / k - hy;
          var dist = sdf(px, py, hx, hy, r);
          var depth = -dist;
          var i = (y * cw + x) * 4;
          if (depth <= 0 || depth >= bezel) {
            d[i] = 128; d[i + 1] = 128; d[i + 2] = 128; d[i + 3] = 255;
            sd[i] = 255; sd[i + 1] = 255; sd[i + 2] = 255; sd[i + 3] = 0;
            continue;
          }
          var e = depth / bezel;
          var gx = sdf(px + eps, py, hx, hy, r) - sdf(px - eps, py, hx, hy, r);
          var gy = sdf(px, py + eps, hx, hy, r) - sdf(px, py - eps, hx, hy, r);
          var gl = Math.sqrt(gx * gx + gy * gy) || 1;
          var nx = gx / gl, ny = gy / gl;
          // 全带宽 smoothstep 单调剖面（shuding/liquid-glass 同族）：从边缘 1 平滑衰减到带宽末端 0，
          // 位移/带宽 <= 0.55 => 导数 < 0.83，映射严格单调，圆角与长边均无折叠
          var m = 1 - smooth01(e);
          // 指向中心（外法线取反）
          d[i] = Math.round(255 * (0.5 - 0.5 * nx * m));
          d[i + 1] = Math.round(255 * (0.5 - 0.5 * ny * m));
          d[i + 2] = 128;
          d[i + 3] = 255;
          // specular：1.2px 高斯亮边 + 内侧第二细线 + 0.6×bezel 指数内发光，按 |n·L|^1.6 方向加权
          var edge = Math.exp(-Math.pow(depth / 1.2, 2));
          var second = 0.35 * Math.exp(-Math.pow((depth - 3.2) / 1.6, 2));
          var glow = 0.22 * Math.exp(-depth / glowK);
          var dot = nx * Lx + ny * Ly;
          var f = 0.05 + 0.95 * Math.pow(Math.max(0, dot), 2.2) + 0.08 * Math.pow(Math.max(0, -dot), 2.2);
          var a = (key === "sidebar" || key === "panel" || key === "popover" ? 0.14 * edge + 0.08 * second + 0.20 * glow : 0.26 * edge + 0.12 * second + 0.22 * glow) * f;
          if (a > 1) a = 1; if (a < 0) a = 0;
          sd[i] = 255; sd[i + 1] = 255; sd[i + 2] = 255; sd[i + 3] = Math.round(255 * a);
        }
      }
      ctx.putImageData(img, 0, 0);
      sctx.putImageData(simg, 0, 0);
      return { disp: cv.toDataURL("image/png"), spec: sv.toDataURL("image/png") };
    }

    function el(tag, attrs) {
      var n = document.createElementNS(NS, tag);
      for (var kk in attrs) if (Object.prototype.hasOwnProperty.call(attrs, kk)) n.setAttribute(kk, attrs[kk]);
      return n;
    }

    function ensureSvg() {
      if (state.svg && state.svg.isConnected) return;
      var svg = el("svg", { id: "wb-lg-svg", width: "0", height: "0", "aria-hidden": "true" });
      svg.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;opacity:0;";
      var defs = el("defs", {});
      svg.appendChild(defs);
      document.body.appendChild(svg);
      state.svg = svg; state.defs = defs;
    }

    function makeFilter(w, h, radius, bezel, shift, key) {
      ensureSvg();
      var id = "wb-lg-f" + (state.seq++);
      var f = el("filter", { id: id, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB", x: "0", y: "0", width: String(w), height: String(h) });
      var maps = buildMaps(w, h, radius, bezel, key);
      // feFlood 中性灰打底，避免滤镜区域边缘的透明黑被当作位移值
      f.appendChild(el("feFlood", { "flood-color": "rgb(128,128,128)", "flood-opacity": "1", x: "0", y: "0", width: String(w), height: String(h), result: "base" }));
      f.appendChild(el("feImage", { href: maps.disp, x: "0", y: "0", width: String(w), height: String(h), preserveAspectRatio: "none", result: "raw" }));
      f.appendChild(el("feComposite", { in: "raw", in2: "base", operator: "over", result: "map" }));
      var S = shift * 2;
      var disp = P.dispersion;
      var chans = [
        ["r", S * (1 + disp), "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
        ["g", S, "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
        ["b", S * (1 - disp), "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"],
      ];
      for (var i = 0; i < chans.length; i++) {
        var c = chans[i];
        f.appendChild(el("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: String(c[1]), xChannelSelector: "R", yChannelSelector: "G", result: "dp_" + c[0] }));
        f.appendChild(el("feColorMatrix", { in: "dp_" + c[0], type: "matrix", values: c[2], result: "c_" + c[0] }));
      }
      f.appendChild(el("feComposite", { in: "c_r", in2: "c_g", operator: "arithmetic", k1: "0", k2: "1", k3: "1", k4: "0", result: "rg" }));
      f.appendChild(el("feComposite", { in: "rg", in2: "c_b", operator: "arithmetic", k1: "0", k2: "1", k3: "1", k4: "0" }));
      state.defs.appendChild(f);
      return { id: id, node: f, spec: maps.spec };
    }

    function dropItem(it) {
      try { it.el.style.removeProperty("--wb-lg-refract"); it.el.style.removeProperty("--wb-lg-spec"); } catch (e) {}
      try { it.filter && it.filter.node && it.filter.node.remove(); } catch (e) {}
      try { state.ro && state.ro.unobserve(it.el); } catch (e) {}
    }

    function sync(forced) {
      clearTimeout(state.settle); state.settle = 0;
      var seen = [];
      for (var ti = 0; ti < TARGETS.length; ti++) {
        var tg = TARGETS[ti];
        var els = Array.prototype.slice.call(document.querySelectorAll(tg.sel));
        for (var i = 0; i < els.length; i++) {
          var e = els[i];
          // 项目卡片数量多（技能页上百个），只对视口内的卡片生成折射，滚动时由 tick 自动补齐
          if (tg.key === "item") {
            var vr = e.getBoundingClientRect();
            if (vr.bottom < 0 || vr.top > W.innerHeight || vr.right < 0 || vr.left > W.innerWidth) continue;
          }
          var w = Math.round(e.offsetWidth), h = Math.round(e.offsetHeight);
          var found = null;
          for (var j = 0; j < state.items.length; j++) if (state.items[j].el === e) { found = state.items[j]; break; }
          if (w < tg.minW || h < tg.minH) {
            // 元素隐藏（如控制面板收起）：保留已有滤镜，下次展开秒开；没有就跳过
            if (found) seen.push(found);
            continue;
          }
          var cs = getComputedStyle(e);
          var pr = parseFloat(cs.borderTopLeftRadius);
          var radius = pr > 0 ? pr : tg.radius;
          var bezel = tg.bezel, shift = Math.min(bezel * 0.55, P[tg.shiftKey] * (tg.gain || 1));
          var needsExact = forced && (Math.abs(found.w - found.mapW) > 8 || Math.abs(found.h - found.mapH) > 8);
          if (found && !needsExact && found.r === radius && found.tg === tg.key && found.bezel === bezel && found.shift === shift) {
            if (!e.style.getPropertyValue("--wb-lg-refract")) e.style.setProperty("--wb-lg-refract", "url(#" + found.filter.id + ")");
            if (!e.style.getPropertyValue("--wb-lg-spec")) e.style.setProperty("--wb-lg-spec", "url(" + found.filter.spec + ")");
            // 尺寸变化（侧边栏左右拖动、面板渐展）：直接拉伸现有滤镜区域，不重建贴图，扭曲随边缘连续滑动
            if (found.w !== w || found.h !== h) {
              found.w = w; found.h = h;
              try {
                found.filter.node.setAttribute("width", String(w));
                found.filter.node.setAttribute("height", String(h));
                var kids = found.filter.node.children;
                for (var kk = 0; kk < kids.length; kk++) {
                  if (kids[kk].hasAttribute("width")) kids[kk].setAttribute("width", String(w));
                  if (kids[kk].hasAttribute("height")) kids[kk].setAttribute("height", String(h));
                }
              } catch (err) {}
            }
            seen.push(found); continue;
          }
          if (found) { dropItem(found); var k = state.items.indexOf(found); if (k >= 0) state.items.splice(k, 1); }
          var f = makeFilter(w, h, radius, bezel, shift, tg.key);
          e.style.setProperty("--wb-lg-refract", "url(#" + f.id + ")");
          e.style.setProperty("--wb-lg-spec", "url(" + f.spec + ")");
          var it = { el: e, w: w, h: h, mapW: w, mapH: h, r: radius, filter: f, tg: tg.key, bezel: bezel, shift: shift };
          state.items.push(it); seen.push(it);
          if (state.ro) state.ro.observe(e);
        }
      }
      for (var m = state.items.length - 1; m >= 0; m--) {
        var old = state.items[m];
        if (seen.indexOf(old) === -1) { dropItem(old); state.items.splice(m, 1); }
      }
      var anyVisible = false;
      for (var n2 = 0; n2 < state.items.length; n2++) { var ie = state.items[n2].el; if (ie.isConnected && ie.offsetWidth >= 40) { anyVisible = true; break; } }
      // 聊天内容延伸到输入框背后的高度：跟随输入框高度（约一半），保证渐隐终点落在输入框中线
      var inpH = 133;
      for (var q = 0; q < state.items.length; q++) { if (state.items[q].tg === "input") { inpH = state.items[q].h; break; } }
      document.documentElement.style.setProperty("--wb-glass-ext", Math.max(56, Math.min(120, Math.round(inpH * 0.54))) + "px");
      if (anyVisible) document.documentElement.setAttribute("data-wb-lg", "on");
      else document.documentElement.removeAttribute("data-wb-lg");
    }

    function schedule() {
      if (state.timer) return;
      // 与帧同步：拖动/渐展时滤镜区域逐帧跟随，避免延迟造成的扭曲滑动感
      var fired = false;
      var run = function () { if (fired) return; fired = true; state.timer = 0; clearTimeout(state.fallback); try { sync(false); } catch (e) {} };
      state.timer = (W.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(run);
      // rAF 被节流时由定时器兜底，保证切页/滚动后新卡片也能及时获得折射
      state.fallback = setTimeout(run, 160);
      // 静止 260ms 后重建一次精确折射带，避免拉伸把上下边缘折射带稀释
      clearTimeout(state.settle);
      state.settle = setTimeout(function () { state.settle = 0; try { sync(true); } catch (e) {} }, 260);
    }
    function cancelSchedule() {
      if (state.timer) {
        if (W.cancelAnimationFrame) W.cancelAnimationFrame(state.timer);
        else clearTimeout(state.timer);
        state.timer = 0;
      }
      clearTimeout(state.fallback); state.fallback = 0;
      clearTimeout(state.settle); state.settle = 0;
    }

    try { state.ro = new ResizeObserver(function () { schedule(); }); } catch (e) { state.ro = null; }
    try {
      state.mo = new MutationObserver(function () { schedule(); });
      state.mo.observe(document.body, { childList: true, subtree: true });
    } catch (e) { state.mo = null; }
    state.tick = setInterval(function () {
      if (!state.svg || !state.svg.isConnected) { schedule(); return; }
      for (var ti = 0; ti < TARGETS.length; ti++) {
        var els = document.querySelectorAll(TARGETS[ti].sel);
        for (var i = 0; i < els.length; i++) {
          var e = els[i];
          if (TARGETS[ti].key === "item") {
            var vr = e.getBoundingClientRect();
            if (vr.bottom < 0 || vr.top > W.innerHeight || vr.right < 0 || vr.left > W.innerWidth) continue;
          }
          if (e.offsetWidth >= TARGETS[ti].minW && e.offsetHeight >= TARGETS[ti].minH && !e.style.getPropertyValue("--wb-lg-refract")) { try { sync(false); } catch (err) {} return; }
        }
      }
    }, 900);

    W.addEventListener("resize", schedule);
    sync();

    W.__workbuddyLiquidGlass = {
      refresh: function () { try { sync(); } catch (e) {} },
      getParams: function () { return { inputShift: P.inputShift, sidebarShift: P.sidebarShift, panelShift: P.panelShift, sysShift: P.sysShift, itemShift: P.itemShift, dispersion: P.dispersion }; },
      setParams: function (p) {
        if (!p) return;
        if (typeof p.shift === "number") { P.inputShift = p.shift; P.sidebarShift = p.shift; P.panelShift = p.shift; P.sysShift = p.shift; P.itemShift = p.shift; }
        if (typeof p.inputShift === "number") P.inputShift = p.inputShift;
        if (typeof p.sidebarShift === "number") P.sidebarShift = p.sidebarShift;
        if (typeof p.panelShift === "number") P.panelShift = p.panelShift;
        if (typeof p.sysShift === "number") P.sysShift = p.sysShift;
        if (typeof p.itemShift === "number") P.itemShift = p.itemShift;
        if (typeof p.dispersion === "number") P.dispersion = p.dispersion;
        try { localStorage.setItem("workbuddySkinLiquid", JSON.stringify({ inputShift: P.inputShift, sidebarShift: P.sidebarShift, panelShift: P.panelShift, dispersion: P.dispersion })); } catch (e) {}
        if (state.rebuild) clearTimeout(state.rebuild);
        state.rebuild = setTimeout(function () {
          state.rebuild = 0;
          for (var i = state.items.length - 1; i >= 0; i--) { dropItem(state.items[i]); }
          state.items = [];
          try { sync(); } catch (e) {}
        }, 90);
      },
      destroy: function () {
        clearInterval(state.tick);
        cancelSchedule();
        clearTimeout(state.rebuild);
        try { state.mo && state.mo.disconnect(); } catch (e) {}
        try { state.ro && state.ro.disconnect(); } catch (e) {}
        for (var i = 0; i < state.items.length; i++) dropItem(state.items[i]);
        state.items = [];
        try { state.svg && state.svg.remove(); } catch (e) {}
        document.documentElement.removeAttribute("data-wb-lg");
        W.removeEventListener("resize", schedule);
        delete W.__workbuddyLiquidGlass;
      },
    };
  })();
  return true;
})()`;
}
