#!/usr/bin/env node
// WorkbuddyAI-ANJK-meihua — 与应用同步启动：单次执行即退出（不常驻、不打断正在运行的应用）
// 1) CDP 已就绪：缺注入则补注入（优先恢复上次选中的主题），已就绪直接退出
// 2) 应用未运行：通过根目录启动器带 --remote-debugging-port 启动，再注入
// 3) 应用运行中但未开调试端口：先等待其启动完成；仍无端口则记录原因后退出，下次从快捷方式启动即可
// 用法：node scripts/autostart.mjs [--port 9223] [--theme starry-night] [--exe PATH] [--relaunch] [--no-launch] [--quiet]
import { appendFileSync, mkdirSync, statSync, writeFileSync } from "node:fs";

import { cdpReady, findApp, isProcessRunning, killApp, launchApp, waitForCdp } from "../src/app.mjs";
import { runCli } from "../src/cli.mjs";
import { APP, DEFAULT_CDP_PORT, DEFAULT_THEME_ID, PRODUCT_NAME, resolvePaths } from "../src/constants.mjs";
import { skinStatus } from "../src/injector.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const LOG_LIMIT = 64 * 1024;

function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith("--")) continue;
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      result[key.slice(2)] = next;
      i += 1;
    } else {
      result[key.slice(2)] = "true";
    }
  }
  return result;
}

const args = parseArgs(process.argv.slice(2));
const port = Number(args.port ?? DEFAULT_CDP_PORT);
const theme = args.theme ?? DEFAULT_THEME_ID;
const quiet = args.quiet === "true";
const relaunch = args.relaunch === "true";
const allowLaunch = args["no-launch"] !== "true";
const paths = resolvePaths();

function log(message) {
  if (!quiet) console.log(`${PRODUCT_NAME}: ${message}`);
  try {
    mkdirSync(paths.stateRoot, { recursive: true });
    try {
      if (statSync(paths.logPath).size > LOG_LIMIT) writeFileSync(paths.logPath, "");
    } catch {
      // 日志尚未创建
    }
    appendFileSync(paths.logPath, `[${new Date().toISOString()}] ${message}\n`);
  } catch {
    // 日志写入失败不影响主流程
  }
}

async function inject(force) {
  if (!force) {
    const status = await skinStatus({ port });
    if (Array.isArray(status) && status.length > 0 && status.every((s) => s && s.installed && s.menu)) {
      log(`已就绪（${status.length} 个窗口，主题 ${status[0].themeId ?? "原生"}）`);
      return 0;
    }
  }
  const result = await runCli(["apply", "--port", String(port), "--theme", theme, "--saved", "true"]);
  log(`已注入 ${result.applied} 个窗口（默认主题 ${result.themeId}）`);
  return 0;
}

async function main() {
  if (await cdpReady(port)) return inject(false);

  const app = await findApp({ exe: args.exe });
  const running = Boolean(app?.running) || isProcessRunning();

  if (running) {
    // 可能应用刚启动、端口尚未打开：先给一点时间
    if (await waitForCdp(port, 10000)) return inject(true);
    if (!relaunch) {
      log(`应用正在运行但未开启调试端口 ${port}：不打断当前窗口，请完全退出后从快捷方式重新打开`);
      return 2;
    }
    log("按 --relaunch 重启应用以开启调试端口");
    killApp();
    await sleep(1800);
  } else if (!allowLaunch) {
    log("应用未运行，--no-launch 模式跳过启动");
    return 0;
  }

  if (!app?.exe) {
    log(`未找到应用，请用 --exe 指定 ${APP.launcherName} 路径`);
    return 1;
  }
  launchApp(app.launcher ?? app.exe, port);
  log(`已启动应用（调试端口 ${port}），等待渲染进程…`);
  if (!(await waitForCdp(port, 45000))) {
    log(`等待 CDP 端口 ${port} 超时`);
    return 1;
  }
  return inject(true);
}

main()
  .then((code) => { process.exitCode = code; })
  .catch((error) => {
    log(`执行失败：${error?.message ?? error}`);
    process.exitCode = 1;
  });
