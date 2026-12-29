#!/usr/bin/env node
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { cdpReady, findApp, isProcessRunning } from "./app.mjs";
import { DEFAULT_CDP_PORT, DEFAULT_THEME_ID, PRODUCT_NAME, RENDERER_URL_HINT, resolvePaths } from "./constants.mjs";
import { applySkin, removeSkin, skinStatus } from "./injector.mjs";
import { listThemes, loadTheme } from "./themes.mjs";

const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

function options(argv) {
  const result = {};
  for (let index = 1; index < argv.length; index += 1) {
    const key = argv[index];
    if (!key.startsWith("--")) throw new Error(`无法识别的参数：${key}`);
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) throw new Error(`${key} 缺少值`);
    result[key.slice(2)] = value;
    index += 1;
  }
  return result;
}

function portFrom(value) {
  const port = value === undefined ? DEFAULT_CDP_PORT : Number(value);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("--port 必须是 1024 到 65535 的整数");
  return port;
}

export async function runCli(argv, overrides = {}) {
  const command = argv[0] ?? "help";
  const args = options(argv);
  const deps = { loadTheme, listThemes, applySkin, removeSkin, skinStatus, findApp, cdpReady, isProcessRunning, ...overrides };
  const themeRoots = [join(sourceRoot, "themes"), resolvePaths().userThemesRoot];

  if (command === "help") {
    return {
      product: PRODUCT_NAME,
      commands: [
        "list",
        "apply [--theme ID] [--port N] [--saved true]",
        "pause [--port N]",
        "status [--port N]",
        "doctor [--port N]",
      ],
    };
  }
  if (command === "list") return deps.listThemes({ roots: themeRoots });
  if (command === "apply") {
    const themeId = args.theme ?? DEFAULT_THEME_ID;
    const themes = await deps.listThemes({ roots: themeRoots });
    const selected = themes.find((theme) => theme.id === themeId);
    if (!selected) throw new Error(`找不到主题：${themeId}`);
    const loadedTheme = await deps.loadTheme(selected.path);
    const menuThemes = [];
    for (const theme of themes) {
      try {
        menuThemes.push(await deps.loadTheme(theme.path));
      } catch {
        // 坏主题不阻塞换肤，只是不进菜单
      }
    }
    return deps.applySkin({
      loadedTheme,
      themes: menuThemes,
      port: portFrom(args.port),
      preferSaved: args.saved === "true",
    });
  }
  if (command === "pause") return deps.removeSkin({ port: portFrom(args.port) });
  if (command === "status") return deps.skinStatus({ port: portFrom(args.port) });
  if (command === "doctor") {
    const port = portFrom(args.port);
    const app = await deps.findApp({});
    return {
      platform: process.platform,
      app: app?.launcher ?? null,
      appFound: Boolean(app),
      running: Boolean(app?.running) || deps.isProcessRunning(),
      cdpPort: port,
      cdpReady: await deps.cdpReady(port),
      rendererHint: RENDERER_URL_HINT,
      defaultTheme: DEFAULT_THEME_ID,
    };
  }
  throw new Error(`未知命令：${command}`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  runCli(process.argv.slice(2))
    .then((result) => process.stdout.write(`${JSON.stringify(result, null, 2)}\n`))
    .catch((error) => {
      process.stderr.write(`${PRODUCT_NAME}：${error.message}\n`);
      process.exitCode = 1;
    });
}
