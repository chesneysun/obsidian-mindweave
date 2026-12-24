const LIST_MARKER = /^(?:[-*+]\s+|\d+[.)]\s+)/u;
const HEADING_MARKER = /^#{1,6}\s+/u;

/** Make a model-produced title safe for one Markdown list item. */
export function cleanNodeTitle(value: unknown): string {
  if (typeof value !== "string") return "";
  let text = value.replace(/^\uFEFF/, "").replace(/\s+/gu, " ").trim();
  text = text.replace(HEADING_MARKER, "").trim();
  text = text.replace(LIST_MARKER, "").trim();
  return text;
}

export function cleanReason(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/gu, " ").trim();
}

export function clampText(value: string, maxChars: number): string {
  if (value.length <= maxChars) return value;
  return `${value.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
}

export function oneLine(text: string): string {
  return text.replace(/\s+/gu, " ").trim();
}

/** Safe cross-platform filename stem for a generated note. */
export function slugifyTitle(title: string, fallback = "MindWeave 导图"): string {
  const cleaned = cleanNodeTitle(title)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/gu, " ")
    .replace(/[. ]+$/u, "")
    .replace(/\s+/gu, " ")
    .trim();
  if (!cleaned) return fallback;
  // Reserve room for a collision suffix and the .md extension on Windows.
  return Array.from(cleaned).slice(0, 72).join("").trim() || fallback;
}

export function normalizePathSegment(text: string): string {
  return text
    .replace(/\\/gu, "/")
    .replace(/\/+/gu, "/")
    .replace(/^\/+|\/+$/gu, "");
}

/** Stable 32-bit FNV-1a, used only for deterministic node ids. */
export function fnv1a32(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function stripBom(text: string): string {
  return text.replace(/^\uFEFF/, "");
}
