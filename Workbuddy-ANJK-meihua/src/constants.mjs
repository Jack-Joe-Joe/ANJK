import { homedir } from "node:os";
import { join } from "node:path";

export const PRODUCT_ID = "workbuddy-anjk-meihua";
export const PRODUCT_NAME = "Workbuddy-ANJK-meihua";
export const DEFAULT_THEME_ID = "starry-night";
export const DEFAULT_CDP_PORT = 9224;

// WorkBuddy renderer target 的 URL 特征：app.asar/renderer/index.html
export const RENDERER_URL_HINT = "renderer/index.html";

// WorkBuddy 国内版：主进程名、根目录启动器（负责把 --remote-debugging-port 等参数转发给版本进程）、默认安装位置
export const APP = {
  processNames: ["WorkBuddy-app.exe", "WorkBuddy.exe"],
  launcherName: "WorkBuddy.exe",
  envExe: "WORKBUDDY_EXE",
  installRoots: () => [
    join(process.env.LOCALAPPDATA || "", "Programs", "WorkBuddy"),
    join(process.env.ProgramFiles || "", "WorkBuddy"),
    join(process.env["ProgramFiles(x86)"] || "", "WorkBuddy"),
  ],
};

export function resolvePaths({ home = homedir() } = {}) {
  const stateRoot =
    process.platform === "win32"
      ? join(process.env.LOCALAPPDATA || join(home, "AppData", "Local"), PRODUCT_NAME)
      : join(home, "Library", "Application Support", PRODUCT_NAME);
  return {
    stateRoot,
    logPath: join(stateRoot, "autostart.log"),
    configPath: join(stateRoot, "autostart.json"),
    userThemesRoot: join(stateRoot, "themes"),
  };
}
