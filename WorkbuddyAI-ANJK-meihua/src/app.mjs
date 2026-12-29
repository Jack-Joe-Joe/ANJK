// 应用定位、启动与 CDP 就绪探测（Windows）
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { APP, RENDERER_URL_HINT, resolvePaths } from "./constants.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const cleanText = (value) => (typeof value === "string" ? value.trim() : "");

// 从 versions/<v>/<app>.exe 回溯到安装根目录，优先返回同根的启动器（它会转发调试端口参数）
function launcherFor(exe) {
  if (!exe) return null;
  const versionsDir = dirname(dirname(exe));
  if (basename(versionsDir).toLowerCase() === "versions") {
    const launcher = join(dirname(versionsDir), APP.launcherName);
    if (existsSync(launcher)) return launcher;
  }
  return exe;
}

function latestVersionedExe(versionsRoot) {
  if (!existsSync(versionsRoot)) return null;
  const versions = readdirSync(versionsRoot)
    .filter((name) => !name.startsWith(".") && statSync(join(versionsRoot, name)).isDirectory())
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  for (const version of versions) {
    for (const name of APP.processNames) {
      const exe = join(versionsRoot, version, name);
      if (existsSync(exe)) return exe;
    }
  }
  return null;
}

function runningExe() {
  if (process.platform !== "win32") return null;
  const filter = APP.processNames.map((name) => `Name='${name}'`).join(" OR ");
  // 强制 UTF-8 输出，否则无控制台时 PowerShell 按系统 ANSI 代码页输出，含中文的路径会乱码
  const script = `[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-CimInstance Win32_Process -Filter "${filter}" | Where-Object { $_.CommandLine -and $_.CommandLine -notmatch '--type=' } | Select-Object -First 1 -ExpandProperty ExecutablePath`;
  try {
    const out = execFileSync("powershell", ["-NoProfile", "-NonInteractive", "-Command", script], {
      encoding: "utf8",
      timeout: 10000,
      windowsHide: true,
      stdio: ["ignore", "pipe", "ignore"],
    });
    const path = cleanText(out);
    return path && existsSync(path) ? path : null;
  } catch {
    return null;
  }
}

export function isProcessRunning() {
  if (process.platform !== "win32") return false;
  for (const name of APP.processNames) {
    try {
      const out = execFileSync("tasklist", ["/FI", `IMAGENAME eq ${name}`, "/NH"], {
        encoding: "utf8",
        timeout: 5000,
        windowsHide: true,
        stdio: ["ignore", "pipe", "ignore"],
      });
      if (out.toLowerCase().includes(name.toLowerCase())) return true;
    } catch {
      // 忽略单个进程名查询失败
    }
  }
  return false;
}

function savedConfigExe() {
  try {
    const config = JSON.parse(readFileSync(resolvePaths().configPath, "utf8"));
    const app = cleanText(config?.app);
    return app && existsSync(app) ? app : null;
  } catch {
    return null;
  }
}

// 依次从 显式路径 / 运行中的进程 / 自启动配置 / 默认安装目录 查找应用
export function findApp({ exe } = {}) {
  const explicit = cleanText(exe) || cleanText(process.env[APP.envExe]);
  if (explicit && existsSync(explicit)) return { exe: explicit, launcher: launcherFor(explicit), running: false, source: "explicit" };

  const running = runningExe();
  if (running) return { exe: running, launcher: launcherFor(running), running: true, source: "running" };

  const saved = savedConfigExe();
  if (saved) return { exe: saved, launcher: launcherFor(saved), running: false, source: "config" };

  for (const root of APP.installRoots()) {
    if (!root) continue;
    const launcher = join(root, APP.launcherName);
    if (existsSync(launcher)) return { exe: launcher, launcher, running: false, source: "scan" };
    const versioned = latestVersionedExe(join(root, "versions"));
    if (versioned) return { exe: versioned, launcher: launcherFor(versioned), running: false, source: "scan" };
  }
  return null;
}

export async function cdpReady(port, timeoutMs = 1500) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return false;
    const list = await response.json();
    return Array.isArray(list) && list.some((target) => target?.type === "page" && String(target.url).includes(RENDERER_URL_HINT));
  } catch {
    return false;
  }
}

export async function waitForCdp(port, timeoutMs = 45000, pollMs = 400) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await cdpReady(port, 1200)) return true;
    await sleep(pollMs);
  }
  return false;
}

// 启动应用：必须剔除从 WorkBuddy 终端 / Agent 继承的 ELECTRON_RUN_AS_NODE、NODE_OPTIONS，
// 否则 Electron 会以纯 Node 模式运行并报 bad option 后直接退出
export function launchApp(exe, port) {
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  delete env.NODE_OPTIONS;
  delete env.NODE_EXTRA_CA_CERTS;
  const child = spawn(exe, [`--remote-debugging-port=${port}`], {
    cwd: dirname(exe),
    detached: true,
    stdio: "ignore",
    windowsHide: false,
    env,
  });
  child.unref();
}

// 仅在用户显式要求（--relaunch）时强制结束应用，常规自启动流程绝不调用
export function killApp() {
  if (process.platform !== "win32") return;
  for (const name of APP.processNames) {
    try {
      execFileSync("taskkill", ["/F", "/IM", name], { stdio: "ignore", windowsHide: true, timeout: 10000 });
    } catch {
      // 进程不存在时忽略
    }
  }
}
