import type { App, TAbstractFile, TFile, Vault } from "obsidian";
import { normalizePathSegment, slugifyTitle } from "../core/text";

function normalizePath(path: string): string {
  return path.replace(/\\/gu, "/").replace(/\/+/gu, "/").replace(/^\/+|\/+$/gu, "");
}

export interface StorageSettings {
  outputFolder: string;
  backupExisting: boolean;
}

export interface WriteResult {
  path: string;
  created: boolean;
  backupPath?: string;
}

export interface OutputPaths {
  notePath: string;
  reportPath: string;
  manifestPath: string;
  backupDir: string;
}

export function cleanFolder(value: string): string {
  const raw = normalizePathSegment(value || "MindWeave");
  const segments = raw
    .split("/")
    .map((segment) => segment.trim())
    .filter((segment) => segment && segment !== "." && segment !== "..");
  return segments.length ? segments.join("/") : "MindWeave";
}

export function getOutputPaths(settings: StorageSettings, title: string): OutputPaths {
  const root = cleanFolder(settings.outputFolder);
  return {
    notePath: normalizePath(`${root}/${title}.md`),
    reportPath: normalizePath(`${root}/Reports/${title}.report.md`),
    manifestPath: normalizePath(`${root}/Reports/${title}.manifest.json`),
    backupDir: normalizePath(`${root}/Backups`),
  };
}

export function timestampForFile(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    "-",
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
  ].join("");
}

export async function ensureFolder(vault: Vault, folder: string): Promise<void> {
  const path = cleanFolder(folder);
  if (!path) return;
  let current = "";
  for (const segment of path.split("/")) {
    current = current ? `${current}/${segment}` : segment;
    const existing = vault.getAbstractFileByPath(current);
    if (!existing) await vault.createFolder(current);
  }
}

export function isFileLike(value: TAbstractFile | null): value is TFile {
  return Boolean(value && "extension" in value);
}

/** True only for notes created by MindWeave, so we never silently replace a hand-written note. */
export function isGeneratedNoteMarkdown(text: string): boolean {
  if (!text.startsWith("---")) return false;
  const close = text.indexOf("\n---", 3);
  if (close < 0 || close > 6000) return false;
  return /(?:^|\n)mindweave:/u.test(text.slice(0, close));
}

/**
 * Pick the note stem for generated output.
 * - Free path → use it.
 * - Existing MindWeave note → reuse it (writeWithBackup will back it up).
 * - Existing hand-written note → never overwrite; choose "Title (2)" etc.
 */
export async function resolveGeneratedTitle(
  app: App,
  outputFolder: string,
  baseTitle: string,
): Promise<string> {
  const root = cleanFolder(outputFolder);
  const base = slugifyTitle(baseTitle);
  let candidate = base;
  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const path = `${root}/${candidate}.md`;
    const existing = app.vault.getAbstractFileByPath(path);
    if (!existing) return candidate;
    if (isFileLike(existing)) {
      const old = await app.vault.read(existing);
      if (isGeneratedNoteMarkdown(old)) return candidate;
    }
    candidate = `${base} (${suffix})`;
  }
  return `${base} ${Date.now()}`;
}

async function uniquePath(vault: Vault, path: string): Promise<string> {
  if (!vault.getAbstractFileByPath(path)) return path;
  const extensionIndex = path.lastIndexOf(".");
  const stem = extensionIndex >= 0 ? path.slice(0, extensionIndex) : path;
  const extension = extensionIndex >= 0 ? path.slice(extensionIndex) : "";
  for (let suffix = 2; suffix < 1000; suffix += 1) {
    const candidate = `${stem}-${suffix}${extension}`;
    if (!vault.getAbstractFileByPath(candidate)) return candidate;
  }
  throw new Error(`无法为 ${path} 找到可用的备份文件名。`);
}

/**
 * Write a generated artifact. Existing files are never silently destroyed:
 * a timestamped copy is first written into the backup folder.
 */
export async function writeWithBackup(
  app: App,
  path: string,
  content: string,
  backupDir?: string,
  now: Date = new Date(),
): Promise<WriteResult> {
  const vault = app.vault;
  const normalized = normalizePath(path);
  const parent = normalized.includes("/") ? normalized.slice(0, normalized.lastIndexOf("/")) : "";
  if (parent) await ensureFolder(vault, parent);
  const existing = vault.getAbstractFileByPath(normalized);
  if (!existing) {
    const file = await vault.create(normalized, content);
    return { path: file.path, created: true };
  }
  if (!isFileLike(existing)) throw new Error(`目标路径已存在但不是文件：${normalized}`);

  let backupPath: string | undefined;
  if (backupDir) {
    await ensureFolder(vault, backupDir);
    const basename = normalized.slice(normalized.lastIndexOf("/") + 1);
    const candidate = normalizePath(`${backupDir}/${timestampForFile(now)}-${basename}`);
    backupPath = await uniquePath(vault, candidate);
    const oldContent = await vault.read(existing);
    await vault.create(backupPath, oldContent);
  }
  await vault.modify(existing, content);
  return { path: normalized, created: false, ...(backupPath ? { backupPath } : {}) };
}
