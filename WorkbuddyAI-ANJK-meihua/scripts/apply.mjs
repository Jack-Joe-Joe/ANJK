// WorkbuddyAI-ANJK-meihua — WorkBuddy 国际版一键安装（CDP 注入，默认星空主题）
// 用法：node scripts/apply.mjs [--theme starry-night] [--port 9223] [--exe PATH] [--watch 1800]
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
const port = Number(args.port ?? 9223);
const watchSeconds = Number(args.watch ?? 1800);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findLatest(base) {
  if (!base || !existsSync(base)) return null;
  const versions = readdirSync(base)
    .filter((n) => statSync(join(base, n)).isDirectory() && !n.startsWith("."))
    .sort()
    .reverse();
  for (const v of versions) {
    const exe = join(base, v, "WorkBuddyAI-app.exe");
    if (existsSync(exe)) return exe;
  }
  return null;
}

function findIntlExe() {
  if (args.exe && existsSync(args.exe)) return args.exe;
  if (process.env.WORKBUDDY_INTL_EXE && existsSync(process.env.WORKBUDDY_INTL_EXE)) return process.env.WORKBUDDY_INTL_EXE;
  try {
    const out = execFileSync("powershell", ["-NoProfile", "-Command",
      "(Get-Process -Name WorkBuddyAI-app -ErrorAction SilentlyContinue | Where-Object { $_.Path } | Select-Object -First 1).Path"],
      { encoding: "utf8", timeout: 10000 }).trim();
    if (out && existsSync(out)) return out;
  } catch {}
  const roots = [
    join(process.env.LOCALAPPDATA || "", "Programs", "WorkBuddy", "WorkBuddyAI", "versions"),
    join(process.env.ProgramFiles || "", "WorkBuddy", "WorkBuddyAI", "versions"),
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

const exe = findIntlExe();
if (!exe) {
  console.error("未找到 WorkBuddy 国际版，请用 --exe 指定 WorkBuddyAI-app.exe 路径");
  process.exit(1);
}
console.log(`WorkBuddy 国际版: ${exe}`);

if (!(await cdpReady())) {
  try { execFileSync("taskkill", ["/F", "/IM", "WorkBuddyAI-app.exe"], { stdio: "ignore" }); } catch {}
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
