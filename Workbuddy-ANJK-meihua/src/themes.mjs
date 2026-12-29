// 主题读取：内置 themes/ 与用户目录（自定义图片）统一列出并校验清单
import { lstat, readFile, readdir, realpath } from "node:fs/promises";
import { extname, isAbsolute, join, relative, resolve, sep, win32 } from "node:path";

const COLOR_KEYS = ["accent", "secondary", "surface", "text"];
const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const HEX_COLOR = /^#[0-9A-F]{6}$/i;
const THEME_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DEFAULT_COLORS = {
  accent: "#4BC2E0",
  secondary: "#AD7ED5",
  surface: "#FAFAFF",
  text: "#122C60",
};
const BUILTIN_ORDER = ["ultraman", "street-dusk", "starry-night", "neon-girl"];
const SCHEMA_VERSION = 1;

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

function isInside(root, candidate) {
  const relativePath = relative(root, candidate);
  return (
    relativePath !== "" &&
    relativePath !== ".." &&
    !relativePath.startsWith(`..${sep}`) &&
    !isAbsolute(relativePath)
  );
}

function normalizeHero(hero) {
  if (
    typeof hero !== "string" ||
    !hero.trim() ||
    isAbsolute(hero) ||
    win32.isAbsolute(hero) ||
    hero.split(/[\\/]+/).includes("..")
  ) {
    throw new Error("theme hero 必须是主题目录内的相对路径");
  }
  if (!IMAGE_EXTENSIONS.has(extname(hero).toLowerCase())) {
    throw new Error("theme hero 必须是 PNG、JPEG 或 WebP");
  }
  return hero;
}

function normalizeColors(colors) {
  if (colors != null && !isRecord(colors)) throw new Error("theme colors 必须是对象");
  return Object.fromEntries(
    COLOR_KEYS.map((key) => {
      const value = colors?.[key] ?? DEFAULT_COLORS[key];
      if (typeof value !== "string" || !HEX_COLOR.test(value)) {
        throw new Error(`${key} 必须是六位十六进制颜色`);
      }
      return [key, value.toUpperCase()];
    }),
  );
}

export function validateThemeManifest(input) {
  if (!isRecord(input)) throw new Error("theme 清单必须是对象");
  if (input.schemaVersion !== SCHEMA_VERSION) throw new Error(`不支持的主题版本：${input.schemaVersion}`);
  if (typeof input.id !== "string" || !THEME_ID.test(input.id)) {
    throw new Error("theme id 只能使用小写字母、数字和连字符");
  }
  if (typeof input.name !== "string" || !input.name.trim()) throw new Error("theme name 不能为空");
  return {
    schemaVersion: SCHEMA_VERSION,
    id: input.id,
    name: input.name.trim(),
    hero: normalizeHero(input.hero),
    colors: normalizeColors(input.colors),
  };
}

export async function loadTheme(themeDir) {
  const root = resolve(themeDir);
  const manifest = validateThemeManifest(JSON.parse(await readFile(join(root, "theme.json"), "utf8")));
  const heroPath = resolve(root, manifest.hero);
  if (!isInside(root, heroPath)) throw new Error("theme hero 越出了主题目录");
  const [realRoot, realHeroPath] = await Promise.all([realpath(root), realpath(heroPath)]);
  if (!isInside(realRoot, realHeroPath)) throw new Error("theme hero 越出了主题目录");
  const info = await lstat(heroPath);
  if (!info.isFile() || info.size < 1) throw new Error("theme hero 必须是非空文件");
  return { manifest, heroPath, root };
}

export async function listThemes({ roots }) {
  const themes = [];
  for (const root of roots) {
    let entries;
    try {
      entries = await readdir(root, { withFileTypes: true });
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      try {
        const manifest = JSON.parse(await readFile(join(root, entry.name, "theme.json"), "utf8"));
        themes.push({ ...manifest, path: join(root, entry.name) });
      } catch {
        // 损坏或未拷贝完整的主题目录直接跳过，不影响其余主题
      }
    }
  }
  return themes.sort((a, b) => {
    const ia = BUILTIN_ORDER.indexOf(a.id);
    const ib = BUILTIN_ORDER.indexOf(b.id);
    if (ia !== -1 || ib !== -1) return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    return String(a.name).localeCompare(String(b.name));
  });
}
