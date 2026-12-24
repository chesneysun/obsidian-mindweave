import { describe, expect, it } from "vitest";
import type { App, TAbstractFile, TFile } from "obsidian";
import {
  cleanFolder,
  getOutputPaths,
  isGeneratedNoteMarkdown,
  resolveGeneratedTitle,
  timestampForFile,
  writeWithBackup,
} from "../src/plugin/storage";

class FakeVault {
  files = new Map<string, string>();
  folders = new Set<string>();

  getAbstractFileByPath(path: string): TAbstractFile | null {
    if (this.files.has(path)) return { path, extension: path.split(".").pop() ?? "" } as unknown as TFile;
    if (this.folders.has(path)) return { path, children: [] } as unknown as TAbstractFile;
    return null;
  }

  async createFolder(path: string): Promise<void> {
    this.folders.add(path);
  }

  async create(path: string, content: string): Promise<TFile> {
    if (this.files.has(path)) throw new Error("File exists");
    this.files.set(path, content);
    return { path, extension: path.split(".").pop() ?? "" } as unknown as TFile;
  }

  async modify(file: TFile, content: string): Promise<void> {
    this.files.set(file.path, content);
  }

  async read(file: TFile): Promise<string> {
    return this.files.get(file.path) ?? "";
  }
}

function makeApp(): { app: App; vault: FakeVault } {
  const vault = new FakeVault();
  return { app: { vault } as unknown as App, vault };
}

const generated = '---\nmindweave: "0.1.0"\n---\n\n# Title\n- A\n';
const handWritten = "# My own note\n\nDo not overwrite me.\n";

describe("paths and file names", () => {
  it("normalizes output folder and avoids traversal", () => {
    expect(cleanFolder("  MindWeave / ../我的导图\\notes/ ")).toBe("MindWeave/我的导图/notes");
    expect(cleanFolder("")).toBe("MindWeave");
  });

  it("builds note, report, manifest and backup paths under the configured folder", () => {
    const paths = getOutputPaths({ outputFolder: "Study/MW", backupExisting: true }, "A: B");
    expect(paths.notePath).toBe("Study/MW/A: B.md");
    expect(paths.reportPath).toBe("Study/MW/Reports/A: B.report.md");
    expect(paths.manifestPath).toBe("Study/MW/Reports/A: B.manifest.json");
    expect(paths.backupDir).toBe("Study/MW/Backups");
  });

  it("formats backup timestamps for human sorting", () => {
    expect(timestampForFile(new Date(2026, 0, 2, 3, 4, 5))).toBe("20260102-030405");
  });
});

describe("generated note safety", () => {
  it("recognizes only its own frontmatter signature", () => {
    expect(isGeneratedNoteMarkdown(generated)).toBe(true);
    expect(isGeneratedNoteMarkdown(handWritten)).toBe(false);
    expect(isGeneratedNoteMarkdown("---\ntitle: x\n---\n# x\n")).toBe(false);
  });

  it("creates missing folders and writes a new note", async () => {
    const { app, vault } = makeApp();
    const result = await writeWithBackup(app, "MindWeave/Note.md", "hello", "MindWeave/Backups");
    expect(result).toEqual({ path: "MindWeave/Note.md", created: true });
    expect(vault.folders.has("MindWeave")).toBe(true);
    expect(vault.files.get("MindWeave/Note.md")).toBe("hello");
  });

  it("backs up an existing generated note before replacing it", async () => {
    const { app, vault } = makeApp();
    vault.files.set("MindWeave/My Note.md", generated);
    const now = new Date(2026, 0, 2, 3, 4, 5);
    const result = await writeWithBackup(app, "MindWeave/My Note.md", "new content", "MindWeave/Backups", now);
    expect(result.created).toBe(false);
    expect(result.backupPath).toBe("MindWeave/Backups/20260102-030405-My Note.md");
    expect(vault.files.get(result.backupPath ?? "")).toBe(generated);
    expect(vault.files.get("MindWeave/My Note.md")).toBe("new content");
  });

  it("does not collide when two backups share a second", async () => {
    const { app, vault } = makeApp();
    vault.files.set("MindWeave/My Note.md", generated);
    vault.files.set("MindWeave/Backups/20260102-030405-My Note.md", "older backup");
    const result = await writeWithBackup(app, "MindWeave/My Note.md", "new content", "MindWeave/Backups", new Date(2026, 0, 2, 3, 4, 5));
    expect(result.backupPath).toBe("MindWeave/Backups/20260102-030405-My Note-2.md");
  });

  it("never picks a hand-written note’s path; reuses a MindWeave note’s path", async () => {
    const { app, vault } = makeApp();
    vault.folders.add("MindWeave");
    vault.files.set("MindWeave/学习科学.md", handWritten);
    expect(await resolveGeneratedTitle(app, "MindWeave", "学习科学")).toBe("学习科学 (2)");
    vault.files.set("MindWeave/学习科学 (2).md", generated);
    expect(await resolveGeneratedTitle(app, "MindWeave", "学习科学")).toBe("学习科学 (2)");
  });
});
