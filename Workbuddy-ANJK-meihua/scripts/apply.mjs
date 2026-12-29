// Workbuddy-ANJK-meihua — WorkBuddy 国内版一键安装（CDP 注入，默认星空主题）
// 用法：node scripts/apply.mjs [--theme starry-night] [--port 9224] [--exe PATH] [--watch 1800]
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "src", "cli.mjs");
const args = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 1) {
  if (argv[i].startsWith("--")) {
    args[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : "true";
  }
}
const theme = args.theme ?? "starry-night";
const port = Number(args.port ?? 9224);
const watchSeconds = Number(args.watch ?? 1800);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const EXES = ["WorkBuddy-app.exe", "WorkBuddy.exe"];

function findLatest(base) {
  if (!base || !existsSync(base)) return null;
  const versions = readdirSync(base)
    .filter((n) => statSync(join(base, n)).isDirectory() && !n.startsWith("."))
    .sort()
    .reverse();
  for (const v of versions) {
    for (const exe of EXES) {
      const path = join(base, v, exe);
      if (existsSync(path)) return path;
    }
  }
  return null;
}

function findCnExe() {
  if (args.exe && existsSync(args.exe)) return args.exe;
  if (process.env.WORKBUDDY_EXE && existsSync(process.env.WORKBUDDY_EXE)) return process.env.WORKBUDDY_EXE;
  try {
    const out = execFileSync("powershell", ["-NoProfile", "-Command",
      "(Get-Process -Name WorkBuddy-app,WorkBuddy -ErrorAction SilentlyContinue | Where-Object { $_.Path } | Select-Object -First 1).Path"],
      { encoding: "utf8", timeout: 10000 }).trim();
    if (out && existsSync(out)) return out;
  } catch {}
  const roots = [
    join(process.env.LOCALAPPDATA || "", "Programs", "WorkBuddy", "versions"),
    join(process.env.ProgramFiles || "", "WorkBuddy", "versions"),
    join(process.env["ProgramFiles(x86)"] || "", "WorkBuddy", "versions"),
  ];
  for (const r of roots) {
    const found = findLatest(r);
    if (found) return found;
  }
  return null;
}

async function cdpReady() {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(1000) })).json();
    return list.some((t) => t.type === "page" && String(t.url).includes("renderer/index.html"));
  } catch { return false; }
}

function apply() {
  const out = execFileSync(process.execPath, [cli, "apply", "--theme", theme, "--port", String(port)], { encoding: "utf8", timeout: 120000 });
  console.log(out.trim());
}
function status() {
  try {
    const out = execFileSync(process.execPath, [cli, "status", "--port", String(port)], { encoding: "utf8", timeout: 30000 });
    return JSON.parse(out);
  } catch { return null; }
}

const exe = findCnExe();
if (!exe) {
  console.error("未找到 WorkBuddy 国内版，请用 --exe 指定 WorkBuddy-app.exe 或 WorkBuddy.exe 路径");
  process.exit(1);
}
console.log(`WorkBuddy 国内版: ${exe}`);

if (!(await cdpReady())) {
  for (const image of EXES) {
    try { execFileSync("taskkill", ["/F", "/IM", image], { stdio: "ignore" }); } catch {}
  }
  await sleep(1500);
  spawn(exe, [`--remote-debugging-port=${port}`], { detached: true, stdio: "ignore" }).unref();
  const deadline = Date.now() + 45000;
  while (!(await cdpReady())) {
    if (Date.now() > deadline) { console.error("CDP 启动超时"); process.exit(1); }
    await sleep(500);
  }
}
apply();

if (watchSeconds > 0) {
  const deadline = Date.now() + watchSeconds * 1000;
  while (Date.now() < deadline) {
    await sleep(20000);
    if (!(await cdpReady())) break;
    const st = status();
    if (!Array.isArray(st) || st.length === 0 || st.some((s) => !s || !s.installed)) apply();
  }
}
