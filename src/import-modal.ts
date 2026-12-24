import { Modal, Notice, type App } from "obsidian";
import type MindWeavePlugin from "./main";
import { extractDocument, ExtractionError } from "./core/extract";
import { SourceTooLongError } from "./core/prompt";
import { generateOutline, type GenerateResult } from "./core/generate";
import { ProviderError } from "./core/provider";
import { ModelResponseParseError } from "./core/parse-response";
import { OutlineValidationError } from "./core/outline";
import { checkRoundTrip } from "./core/roundtrip";
import { coverageSummary } from "./core/coverage";
import { renderMindWeaveNote, renderMindMapBody, renderPreviewTree } from "./core/render-markdown";
import { renderCoverageReport } from "./core/report";
import { cleanFolder, getOutputPaths, resolveGeneratedTitle, writeWithBackup } from "./plugin/storage";
import type { SourceDocument } from "./core/types";

type Stage = "choose" | "working" | "preview" | "saved";

interface SavedPaths {
  notePath: string;
  reportPath: string;
  manifestPath: string;
  backups: string[];
}

function waitFrame(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

export function describeError(error: unknown): string {
  if (error instanceof SourceTooLongError) return error.message;
  if (error instanceof ExtractionError) return `${error.message}${error.hint ? `\n提示：${error.hint}` : ""}`;
  if (error instanceof ProviderError) return error.message;
  if (error instanceof ModelResponseParseError) return error.message;
  if (error instanceof OutlineValidationError) return `模型输出结构无效：${error.message}`;
  if (error instanceof Error) return error.message;
  return String(error);
}

export class ImportDocumentModal extends Modal {
  private readonly plugin: MindWeavePlugin;
  private stage: Stage = "choose";
  private selectedFile: File | null = null;
  private source: SourceDocument | null = null;
  private result: GenerateResult | null = null;
  private error: string | null = null;
  private consent = false;
  private status = "";
  private saved: SavedPaths | null = null;

  constructor(app: App, plugin: MindWeavePlugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen(): void {
    this.modalEl.addClass("mw-modal");
    this.render();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private render(): void {
    this.contentEl.empty();
    this.contentEl.createEl("h2", { text: "知序 MindWeave · 导入文档" });
    this.contentEl.createEl("p", {
      text: "把 PDF / Word 的文本层整理为可折叠的 Markdown 大纲，并直接用于 Living Mindmap。",
      cls: "mw-muted",
    });

    if (this.stage === "choose") this.renderChoose();
    else if (this.stage === "working") this.renderWorking();
    else if (this.stage === "preview") this.renderPreview();
    else this.renderSaved();
  }

  private renderError(): void {
    if (!this.error) return;
    this.contentEl.createDiv({ cls: "mw-section mw-error", text: this.error });
    const actions = this.contentEl.createDiv({ cls: "mw-actions" });
    const settingsBtn = actions.createEl("button", { text: "打开插件设置" });
    settingsBtn.addEventListener("click", () => this.plugin.openSettings());
  }

  private renderChoose(): void {
    const config = this.plugin.settings;
    const hasKey = Boolean(this.plugin.getApiKey());
    const providerState = hasKey
      ? `模型服务：${config.apiBaseUrl} · ${config.model}`
      : "尚未配置 API Key——请先到设置中填写，或连接本机兼容的模型服务。";
    this.contentEl.createDiv({
      cls: `mw-section ${hasKey ? "" : "mw-privacy"}`,
      text: providerState,
    });

    if (this.error) this.renderError();

    const fileSection = this.contentEl.createDiv({ cls: "mw-section" });
    fileSection.createEl("strong", { text: "1. 选择文档（PDF / DOCX）" });
    if (this.selectedFile) {
      const row = fileSection.createDiv({ cls: "mw-file-row mw-success" });
      row.createSpan({ cls: "mw-file-name", text: this.selectedFile.name });
      row.createSpan({ text: `${(this.selectedFile.size / 1024).toFixed(1)} KB · 已选择` });
      const change = row.createEl("button", { text: "更换文件" });
      change.addEventListener("click", () => {
        this.selectedFile = null;
        this.error = null;
        this.render();
      });
    } else {
      const input = fileSection.createEl("input", { type: "file" });
      input.accept = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      input.addEventListener("change", () => {
        this.selectedFile = input.files?.[0] ?? null;
        this.error = null;
        this.render();
      });
    }
    fileSection.createEl("p", {
      cls: "mw-muted",
      text: "v0.1 支持有文本层的 PDF 与标准 DOCX；扫描版 PDF 会明确提示而不假装成功。较大的书请按章拆分。",
    });

    const privacy = this.contentEl.createDiv({ cls: "mw-section mw-privacy" });
    privacy.createEl("strong", { text: "2. 数据去向与确认" });
    privacy.createEl("p", {
      cls: "mw-muted",
      text: "抽取与解析在本机完成，原文件不会上传。生成阶段会把抽取出的文本（含源块编号）发送到你配置的模型服务以生成结构；模型服务可能位于本地或云端。",
    });
    const consentLabel = privacy.createEl("label", { cls: "mw-consent" });
    const checkbox = consentLabel.createEl("input", { type: "checkbox" });
    checkbox.checked = this.consent;
    consentLabel.createSpan({
      text: `我知悉并将待抽取文本发送至 ${config.apiBaseUrl || "所配置的模型服务"}`,
    });
    checkbox.addEventListener("change", () => {
      this.consent = checkbox.checked;
      updateButtonState();
    });

    const note = privacy.createEl("p", {
      cls: "mw-muted",
      text: "请只处理你有权使用的文档。不要把机密资料发送到你未获授权的第三方模型服务。",
    });
    note.style.marginBottom = "0";

    const actions = this.contentEl.createDiv({ cls: "mw-actions" });
    const cancel = actions.createEl("button", { text: "取消" });
    cancel.addEventListener("click", () => this.close());
    const generate = actions.createEl("button", { text: "开始生成预览", cls: "mod-cta" });

    const updateButtonState = (): void => {
      generate.disabled = !this.selectedFile || !this.consent;
    };
    updateButtonState();
    generate.addEventListener("click", () => void this.generate());
  }

  private renderWorking(): void {
    this.contentEl.createDiv({ cls: "mw-section mw-status", text: this.status });
    this.contentEl.createEl("p", {
      cls: "mw-muted",
      text: "正在处理。模型响应可能需要几十秒；请保持 Obsidian 开启，不要重复提交。",
    });
  }

  private renderPreview(): void {
    if (!this.result || !this.source) return;
    const { normalized, coverage } = this.result;
    const outline = normalized.outline;
    const flatCount = normalized.stats.nodeCount;
    const roundTrip = checkRoundTrip(renderMindMapBody({ title: outline.title, nodes: outline.nodes }), outline);

    this.contentEl.createEl("h3", { text: outline.title });
    const summary = this.contentEl.createDiv({ cls: "mw-section" });
    const dl = summary.createEl("dl", { cls: "mw-kv" });
    const add = (label: string, value: string): void => {
      dl.createEl("dt", { text: label });
      dl.createEl("dd", { text: value });
    };
    add("源文档", `${this.source.name} · ${this.source.blocks.length} 个源块${this.source.pageCount ? ` · ${this.source.pageCount} 页` : ""}`);
    add("生成结构", `${flatCount} 个主题 · ${normalized.stats.maxDepth} 层`);
    add("覆盖报告", coverageSummary(coverage));
    summary.createSpan({
      cls: `mw-badge ${roundTrip.ok ? "" : "mw-badge-warn"}`,
      text: `复习自检：${roundTrip.ok ? "通过" : "需复核"}`,
    });

    if (coverage.unexplainedIds.length) {
      summary.createEl("p", {
        cls: "mw-setting-warning",
        text: `有 ${coverage.unexplainedIds.length} 个源块未被节点引用也没有明确省略；生成后请打开报告逐项复核。`,
      });
    }
    if (!roundTrip.ok) {
      summary.createEl("p", {
        cls: "mw-error",
        text: roundTrip.issues.join("\n"),
      });
    }
    if (normalized.warnings.length) {
      const codes = [...new Set(normalized.warnings.map((item) => item.code))];
      summary.createEl("p", {
        cls: "mw-muted",
        text: `结构警告 ${normalized.warnings.length} 条（${codes.slice(0, 5).join("、")}）；报告会自动生成。`,
      });
    }

    this.contentEl.createEl("strong", { text: "结构预览" });
    this.contentEl.createDiv({ cls: "mw-preview", text: renderPreviewTree(outline.nodes, 50) });

    const actions = this.contentEl.createDiv({ cls: "mw-actions" });
    const back = actions.createEl("button", { text: "重新选择" });
    back.addEventListener("click", () => {
      this.stage = "choose";
      this.error = null;
      this.result = null;
      this.source = null;
      this.render();
    });
    const save = actions.createEl("button", { text: "生成并保存到 Obsidian", cls: "mod-cta" });
    save.addEventListener("click", () => void this.save());
  }

  private renderSaved(): void {
    if (!this.saved) return;
    this.contentEl.createEl("h3", { text: "已保存到知识库" });
    const section = this.contentEl.createDiv({ cls: "mw-section mw-success" });
    section.createEl("p", { text: `笔记：${this.saved.notePath}` });
    section.createEl("p", { text: `覆盖报告：${this.saved.reportPath}` });
    section.createEl("p", { text: `溯源清单：${this.saved.manifestPath}` });
    if (this.saved.backups.length) {
      section.createEl("p", { text: `已先备份 ${this.saved.backups.length} 个既有文件到 ${cleanFolder(this.plugin.settings.outputFolder)}/Backups/` });
    }
    section.createEl("p", {
      cls: "mw-muted",
      text: "下一步：运行命令“知序 MindWeave: 一键切换大纲 / 导图”，或点击下方按钮打开导图。",
    });
    const actions = this.contentEl.createDiv({ cls: "mw-actions" });
    const report = actions.createEl("button", { text: "打开覆盖报告" });
    report.addEventListener("click", () => void this.plugin.openVaultPath(this.saved?.reportPath ?? ""));
    const map = actions.createEl("button", { text: "打开思维导图", cls: "mod-cta" });
    map.disabled = !this.plugin.isLivingMindmapAvailable();
    if (!this.plugin.isLivingMindmapAvailable()) map.title = "请先安装并启用 Living Mindmap";
    map.addEventListener("click", () => void this.plugin.openAsMindmap(this.saved?.notePath ?? ""));
    const close = actions.createEl("button", { text: "完成" });
    close.addEventListener("click", () => this.close());
  }

  private async generate(): Promise<void> {
    if (!this.selectedFile) return;
    if (!this.consent) {
      this.error = "请先勾选数据去向确认。";
      this.render();
      return;
    }
    const config = this.plugin.getProviderConfig();
    if (!config.apiKey) {
      this.error = "尚未配置 API Key。请到 设置 → 知序 MindWeave 填写，或连接无需 Key 的本机兼容模型服务。";
      this.stage = "choose";
      this.render();
      return;
    }

    this.error = null;
    this.stage = "working";
    this.status = "① 正在本机读取文档文字层…";
    this.render();
    await waitFrame();

    try {
      const buffer = await this.selectedFile.arrayBuffer();
      this.source = await extractDocument(this.selectedFile.name, buffer, this.plugin.getExtractOptions());
      this.status = `① 本地提取完成：${this.source.blocks.length} 个源块${this.source.pageCount ? ` / ${this.source.pageCount} 页` : ""}\n② 正在请求模型生成知识结构…`;
      this.render();
      await waitFrame();

      const baseTitle = this.selectedFile.name.replace(/\.[^.]+$/u, "");
      this.result = await generateOutline(this.source, {
        providerConfig: config,
        transport: this.plugin.transport,
        maxSourceChars: this.plugin.settings.maxSourceChars,
        outputLanguage: this.plugin.settings.outputLanguage,
        fallbackTitle: baseTitle,
        version: this.plugin.manifest.version,
      });
      this.stage = "preview";
      this.render();
    } catch (error) {
      this.error = describeError(error);
      this.stage = "choose";
      this.result = null;
      this.render();
    }
  }

  private async save(): Promise<void> {
    if (!this.result || !this.source) return;
    const { normalized, coverage, manifest } = this.result;
    const outline = normalized.outline;
    this.error = null;
    this.stage = "working";
    this.status = "正在写入笔记、覆盖报告与溯源清单…";
    this.render();
    await waitFrame();

    try {
      const targetTitle = await resolveGeneratedTitle(this.app, this.plugin.settings.outputFolder, outline.title);
      const paths = getOutputPaths(this.plugin.settings, targetTitle);
      const now = new Date(manifest.createdAt);
      const meta = {
        sourceName: this.source.name,
        sourceKind: this.source.kind,
        sourceHash: this.source.hash,
        sourceSize: this.source.size,
        pageCount: this.source.pageCount,
        createdAt: manifest.createdAt,
        version: this.plugin.manifest.version,
        nodeCount: normalized.stats.nodeCount,
        coverageAccounted: coverage.accountedBlockCount,
        coverageTotal: coverage.totalBlocks,
      };
      const note = renderMindWeaveNote(outline, meta);
      const report = renderCoverageReport(this.source, outline, coverage, normalized.warnings);
      const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;
      const backupDir = this.plugin.settings.backupExisting ? paths.backupDir : undefined;

      const backups: string[] = [];
      // Write audit artifacts first; a note is never created without its report/manifest.
      const reportResult = await writeWithBackup(this.app, paths.reportPath, report, backupDir, now);
      if (reportResult.backupPath) backups.push(reportResult.backupPath);
      const manifestResult = await writeWithBackup(this.app, paths.manifestPath, manifestText, backupDir, now);
      if (manifestResult.backupPath) backups.push(manifestResult.backupPath);
      const noteResult = await writeWithBackup(this.app, paths.notePath, note.markdown, backupDir, now);
      if (noteResult.backupPath) backups.push(noteResult.backupPath);

      this.saved = {
        notePath: noteResult.path,
        reportPath: reportResult.path,
        manifestPath: manifestResult.path,
        backups,
      };
      this.stage = "saved";
      this.render();
      await this.plugin.openVaultPath(noteResult.path);
      new Notice(`MindWeave：已生成「${outline.title}」· ${normalized.stats.nodeCount} 个主题`);
    } catch (error) {
      this.error = describeError(error);
      this.stage = "preview";
      this.render();
    }
  }
}
