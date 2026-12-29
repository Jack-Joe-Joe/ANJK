import { RENDERER_URL_HINT } from "./constants.mjs";

const DEFAULT_TIMEOUT_MS = 5000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isRendererTarget(target) {
  if (!target || typeof target !== "object" || target.type !== "page") return false;
  if (typeof target.url !== "string" || !target.url.includes(RENDERER_URL_HINT)) return false;
  try {
    const url = new URL(target.webSocketDebuggerUrl);
    return url.protocol === "ws:" && url.hostname === "127.0.0.1" && Boolean(url.port);
  } catch {
    return false;
  }
}

export async function fetchRendererTargets(port, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const response = await fetch(`http://127.0.0.1:${port}/json/list`, {
    redirect: "error",
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const list = await response.json();
  if (!Array.isArray(list)) throw new Error("目标列表格式错误");
  return list.filter(isRendererTarget).sort((a, b) => String(a.id).localeCompare(String(b.id)));
}

export async function waitForRendererTargets(port, { timeoutMs = DEFAULT_TIMEOUT_MS, pollMs = 150 } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError = new Error("尚未发现渲染进程");
  for (;;) {
    try {
      const budget = Math.max(200, Math.min(1500, deadline - Date.now()));
      const targets = await fetchRendererTargets(port, { timeoutMs: budget });
      if (targets.length > 0) return targets;
      lastError = new Error("没有匹配 renderer/index.html 的页面");
    } catch (error) {
      lastError = error;
    }
    if (Date.now() >= deadline) {
      throw new Error(`等待 CDP 端口 ${port} 超时：${lastError?.message ?? lastError}`);
    }
    await sleep(Math.min(pollMs, Math.max(0, deadline - Date.now())));
  }
}

export class CdpSession {
  constructor(webSocketDebuggerUrl, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
    this.url = webSocketDebuggerUrl;
    this.timeoutMs = timeoutMs;
    this.socket = null;
    this.nextId = 1;
    this.pending = new Map();
  }

  open() {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(this.url);
      this.socket = socket;
      let settled = false;
      const fail = (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(error);
      };
      const timer = setTimeout(() => {
        fail(new Error("CDP 连接超时"));
        try { socket.close(); } catch { /* 已关闭 */ }
      }, this.timeoutMs);

      socket.onopen = () => {
        Promise.all([this.send("Runtime.enable"), this.send("Page.enable")])
          .then(() => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(this);
          })
          .catch(fail);
      };
      socket.onerror = () => fail(new Error("CDP WebSocket 连接失败"));
      socket.onclose = () => {
        fail(new Error("CDP 连接已关闭"));
        this.rejectAll(new Error("CDP 连接已关闭"));
      };
      socket.onmessage = (event) => {
        let message;
        try { message = JSON.parse(event.data); } catch { return; }
        const pending = this.pending.get(message.id);
        if (!pending) return;
        this.pending.delete(message.id);
        clearTimeout(pending.timer);
        if (message.error) pending.reject(new Error(`CDP ${pending.method} 失败：${message.error.message ?? "未知错误"}`));
        else pending.resolve(message.result);
      };
    });
  }

  send(method, params = {}, timeoutMs = this.timeoutMs) {
    return new Promise((resolve, reject) => {
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP ${method} 超时`));
      }, timeoutMs);
      this.pending.set(id, { method, resolve, reject, timer });
      try {
        this.socket.send(JSON.stringify({ id, method, params }));
      } catch (error) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(error);
      }
    });
  }

  async evaluate(expression) {
    const response = await this.send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (response?.exceptionDetails) {
      const detail = response.exceptionDetails.exception?.description ?? response.exceptionDetails.text ?? "未知错误";
      throw new Error(`页面脚本执行失败：${detail}`);
    }
    return response?.result?.value;
  }

  rejectAll(error) {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer);
      pending.reject(error);
    }
    this.pending.clear();
  }

  close() {
    try { this.socket?.close(); } catch { /* 已关闭 */ }
    this.rejectAll(new Error("CDP 会话已关闭"));
  }
}
