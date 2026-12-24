import {
  FileSystemAdapter,
  Notice,
  Plugin,
  TFile,
  requestUrl,
  type EventRef,
  type Menu,
  type TAbstractFile,
} from "obsidian";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { ImportDocumentModal } from "./import-modal";
import { DEFAULT_SETTINGS, MindWeaveSettingTab, mergeSettings, type MindWeaveSettings } from "./settings";
import { createRequestUrlTransport, completeChat, ProviderError, type HttpTransport } from "./core/provider";
import type { ProviderConfig } from "./core/types";
import type { PdfExtractorOptions } from "./core/extract/pdf";
import { isFileLike } from "./plugin/storage";

const SECRET_ID = "mindweave-api-key";

interface AppWithInternals {
  commands?: { executeCommandById?: (commandId: string) => boolean };
  plugins?: { plugins?: Record<string, unknown> };
  setting?: { open: () => void; openTabById: (id: string) => void };
}

export default class MindWeavePlugin extends Plugin {
  settings: MindWeaveSettings = DEFAULT_SETTINGS;
  transport!: HttpTransport;

  override async onload(): Promise<void> {
    this.settings = mergeSettings(await this.loadData());
    await this.migrateApiKey();
    this.transport = createRequestUrlTransport(requestUrl);

    // The status bar item is the dependable entry point even when the ribbon is hidden by a theme.
    const statusItem = this.addStatusBarItem();
    statusItem.addClass("mod-clickable");
    statusItem.setAttr("aria-label", "知序 MindWeave：导入 PDF / Word");
    statusItem.setText("知序 MindWeave");
    statusItem.addEventListener("click", () => this.openImportDialog());

    this.addCommand({
      id: "import-document",
      name: "导入 PDF / Word 生成思维导图",
      callback: () => this.openImportDialog(),
    });

    this.addCommand({
      id: "toggle-map-view",
      name: "一键切换大纲 / 导图",
      callback: () => void this.toggleMindmapView(),
    });

    this.addCommand({
      id: "open-latest-report",
      name: "打开当前笔记的覆盖报告",
      callback: () => void this.openReportForActiveNote(),
    });

    this.addSettingTab(new MindWeaveSettingTab(this.app, this));

    try {
      this.addRibbonIcon("brain-circuit", "知序 MindWeave：导入 PDF / Word", () => this.openImportDialog());
    } catch (error) {
      console.warn("MindWeave: ribbon icon could not be registered; the status bar entry remains available.", error);
    }

    const workspaceWithFileMenu = this.app.workspace as unknown as {
      on(name: "file-menu", callback: (menu: Menu, file: TAbstractFile) => void): EventRef;
    };
    this.registerEvent(
      workspaceWithFileMenu.on("file-menu", (menu, file) => {
        menu.addItem((item) =>
          item
            .setTitle("知序 MindWeave：导入 PDF / Word")
            .setIcon("brain-circuit")
            .onClick(() => this.openImportDialog()),
        );
        const extension = "extension" in file ? String(file.extension) : "";
        if (extension === "md") {
          menu.addItem((item) =>
            item
              .setTitle("知序 MindWeave：切换大纲 / 导图")
              .setIcon("network")
              .onClick(() => void this.toggleMindmapView()),
          );
        }
      }),
    );
  }

  override async onunload(): Promise<void> {
    // Nothing to detach: all UI elements are modal-scoped and all listeners are registered by Obsidian.
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  getApiKey(): string {
    try {
      const secret = this.app.secretStorage.getSecret(SECRET_ID);
      if (secret) return secret;
    } catch {
      // Older Obsidian builds fall back to the legacy field below.
    }
    return this.settings.apiKey;
  }

  async setApiKey(value: string): Promise<void> {
    try {
      this.app.secretStorage.setSecret(SECRET_ID, value);
      this.settings.apiKey = "";
    } catch {
      this.settings.apiKey = value;
    }
    await this.saveSettings();
  }

  private async migrateApiKey(): Promise<void> {
    if (!this.settings.apiKey) return;
    const legacy = this.settings.apiKey;
    try {
      this.app.secretStorage.setSecret(SECRET_ID, legacy);
      this.settings.apiKey = "";
      await this.saveSettings();
    } catch {
      // Keep the fallback if this Obsidian build cannot use SecretStorage.
    }
  }

  getProviderConfig(): ProviderConfig {
    return {
      baseUrl: this.settings.apiBaseUrl,
      apiKey: this.getApiKey(),
      model: this.settings.model,
      maxOutputTokens: this.settings.maxOutputTokens,
      temperature: 0.1,
    };
  }

  /** Absolute path to the installed plugin directory, used for PDF.js worker/assets. */
  getPluginDirectory(): string {
    const adapter = this.app.vault.adapter;
    const basePath = adapter instanceof FileSystemAdapter ? adapter.getBasePath() : "";
    const manifestDir = this.manifest.dir ?? `.obsidian/plugins/${this.manifest.id}`;
    if (path.isAbsolute(manifestDir)) return manifestDir;
    return path.join(basePath, manifestDir);
  }

  getExtractOptions(): PdfExtractorOptions {
    const dir = this.getPluginDirectory();
    const workerPath = path.join(dir, "pdf.worker.min.mjs");
    return {
      workerSrc: pathToFileURL(workerPath).href,
      // pdfjs-dist expects directory-like strings with a trailing forward slash.
      cMapUrl: `${path.join(dir, "cmaps").replace(/\\/gu, "/")}/`,
      standardFontDataUrl: `${path.join(dir, "standard_fonts").replace(/\\/gu, "/")}/`,
    };
  }

  openImportDialog(): void {
    new ImportDocumentModal(this.app, this).open();
  }

  openSettings(): void {
    const internals = this.app as unknown as AppWithInternals;
    internals.setting?.open();
    internals.setting?.openTabById(this.manifest.id);
  }

  notifyError(title: string, message: string): void {
    new Notice(`${title}\n${message}`, 10000);
  }

  async testProviderConnection(): Promise<void> {
    const config = this.getProviderConfig();
    if (!config.apiKey) {
      throw new ProviderError("MISSING_API_KEY", "请先填写 API Key。");
    }
    await completeChat(
      [{ role: "user", content: "这是一次连接测试。请只回复 OK。" }],
      { ...config, maxOutputTokens: 32, temperature: 0 },
      this.transport,
    );
    new Notice("知序 MindWeave：模型连接成功。");
  }

  isLivingMindmapAvailable(): boolean {
    const internals = this.app as unknown as AppWithInternals;
    return Boolean(internals.plugins?.plugins?.["living-mindmap"]);
  }

  getGenerateVersion(): string {
    return this.manifest.version;
  }

  async openVaultPath(vaultPath: string): Promise<TFile | null> {
    if (!vaultPath) return null;
    const abstractFile = this.app.vault.getAbstractFileByPath(vaultPath);
    if (!isFileLike(abstractFile)) {
      new Notice(`找不到文件：${vaultPath}`);
      return null;
    }
    const leaf = this.app.workspace.getLeaf("tab");
    await leaf.openFile(abstractFile);
    return abstractFile;
  }

  private runLivingMindmapCommand(): boolean {
    const internals = this.app as unknown as AppWithInternals;
    try {
      const result = internals.commands?.executeCommandById?.("living-mindmap:open-editable-mind-map");
      return result !== false;
    } catch {
      return false;
    }
  }

  async openAsMindmap(vaultPath: string): Promise<void> {
    const alreadyActive = this.app.workspace.getActiveFile()?.path === vaultPath;
    const file = alreadyActive
      ? this.app.vault.getAbstractFileByPath(vaultPath)
      : await this.openVaultPath(vaultPath);
    if (!file || !isFileLike(file)) return;
    if (!this.isLivingMindmapAvailable()) {
      new Notice(
        "尚未安装或启用 Living Mindmap。请先在 Obsidian 的社区插件中安装它；当前笔记仍是可折叠的 Markdown 大纲。",
        10000,
      );
      return;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 120));
    if (!this.runLivingMindmapCommand()) {
      new Notice("未能调用 Living Mindmap。请确认它已启用，再从命令面板运行 “Living Mindmap: Open as Mindmap”。", 10000);
    }
  }

  async toggleMindmapView(): Promise<void> {
    const activeFile = this.app.workspace.getActiveFile();
    if (!activeFile) {
      new Notice("请先打开一篇 MindWeave 笔记。");
      return;
    }
    const leafView = this.app.workspace.activeLeaf?.view as { getViewType?: () => string } | undefined;
    const isLiving = leafView?.getViewType?.() === "living-mindmap-view";
    if (isLiving) {
      const markdownLeaves = this.app.workspace.getLeavesOfType("markdown");
      const match = markdownLeaves.find((leaf) => {
        const view = leaf.view as unknown as { file?: TFile | null };
        return view.file?.path === activeFile.path;
      });
      if (match) {
        await this.app.workspace.revealLeaf(match);
      } else {
        await this.app.workspace.getLeaf("tab").openFile(activeFile);
      }
      return;
    }
    if (!this.isLivingMindmapAvailable()) {
      new Notice(
        "尚未安装或启用 Living Mindmap。请先在 Obsidian 的社区插件中安装它；当前笔记仍是可折叠的 Markdown 大纲。",
        10000,
      );
      return;
    }
    if (!this.runLivingMindmapCommand()) {
      new Notice("未能调用 Living Mindmap。请确认它已启用，再从命令面板运行 “Living Mindmap: Open as Mindmap”。", 10000);
    }
  }

  async openReportForActiveNote(): Promise<void> {
    const activeFile = this.app.workspace.getActiveFile();
    if (!activeFile) {
      new Notice("请先打开一篇 MindWeave 笔记。");
      return;
    }
    const root = this.settings.outputFolder.replace(/\\/gu, "/").replace(/^\/+|\/+$/gu, "") || "MindWeave";
    const stem = activeFile.basename;
    const reportPath = `${root}/Reports/${stem}.report.md`;
    if (!this.app.vault.getAbstractFileByPath(reportPath)) {
      new Notice(`没有找到这篇笔记的覆盖报告：${reportPath}`);
      return;
    }
    await this.openVaultPath(reportPath);
  }
}
