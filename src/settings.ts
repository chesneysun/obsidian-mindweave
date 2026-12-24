import { Notice, PluginSettingTab, Setting, type App } from "obsidian";
import type MindWeavePlugin from "./main";
import type { ProviderConfig } from "./core/types";

export type OutputLanguage = "source" | "zh-CN" | "en";

export interface MindWeaveSettings {
  apiBaseUrl: string;
  apiKey: string;
  model: string;
  outputFolder: string;
  outputLanguage: OutputLanguage;
  maxSourceChars: number;
  maxOutputTokens: number;
  backupExisting: boolean;
}

export const DEFAULT_SETTINGS: MindWeaveSettings = {
  apiBaseUrl: "https://api.deepseek.com/v1",
  apiKey: "",
  model: "deepseek-chat",
  outputFolder: "MindWeave",
  outputLanguage: "source",
  maxSourceChars: 60000,
  maxOutputTokens: 8192,
  backupExisting: true,
};

export function mergeSettings(raw: unknown): MindWeaveSettings {
  const value = (raw && typeof raw === "object" ? raw : {}) as Partial<MindWeaveSettings>;
  return {
    apiBaseUrl: typeof value.apiBaseUrl === "string" ? value.apiBaseUrl : DEFAULT_SETTINGS.apiBaseUrl,
    apiKey: typeof value.apiKey === "string" ? value.apiKey : DEFAULT_SETTINGS.apiKey,
    model: typeof value.model === "string" ? value.model : DEFAULT_SETTINGS.model,
    outputFolder: typeof value.outputFolder === "string" ? value.outputFolder : DEFAULT_SETTINGS.outputFolder,
    outputLanguage:
      value.outputLanguage === "zh-CN" || value.outputLanguage === "en" || value.outputLanguage === "source"
        ? value.outputLanguage
        : DEFAULT_SETTINGS.outputLanguage,
    maxSourceChars:
      typeof value.maxSourceChars === "number" && value.maxSourceChars >= 5000
        ? Math.min(200000, Math.round(value.maxSourceChars))
        : DEFAULT_SETTINGS.maxSourceChars,
    maxOutputTokens:
      typeof value.maxOutputTokens === "number" && value.maxOutputTokens >= 1024
        ? Math.min(32768, Math.round(value.maxOutputTokens))
        : DEFAULT_SETTINGS.maxOutputTokens,
    backupExisting: typeof value.backupExisting === "boolean" ? value.backupExisting : DEFAULT_SETTINGS.backupExisting,
  };
}

export function providerConfigFromSettings(settings: MindWeaveSettings): ProviderConfig {
  return {
    baseUrl: settings.apiBaseUrl,
    apiKey: settings.apiKey,
    model: settings.model,
    maxOutputTokens: settings.maxOutputTokens,
    temperature: 0.1,
  };
}

export class MindWeaveSettingTab extends PluginSettingTab {
  private readonly plugin: MindWeavePlugin;

  constructor(app: App, plugin: MindWeavePlugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl).setName("知序 MindWeave").setHeading();
    containerEl.createEl("p", {
      text: "本地抽取 PDF / DOCX 文本，再把带编号的文本发送到你配置的模型服务，生成可追溯的 Markdown 思维导图。",
      cls: "mw-muted",
    });

    new Setting(containerEl).setName("模型服务").setHeading();

    new Setting(containerEl)
      .setName("API Base URL")
      .setDesc("任意 OpenAI 兼容的 /chat/completions 服务；默认 DeepSeek。也可以填本机代理（如 http://127.0.0.1:11434/v1）。")
      .addText((text) =>
        text
          .setPlaceholder("https://api.deepseek.com/v1")
          .setValue(this.plugin.settings.apiBaseUrl)
          .onChange(async (value) => {
            this.plugin.settings.apiBaseUrl = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("模型名称")
      .setDesc("例如 deepseek-chat。不同兼容服务的模型名可能不同。")
      .addText((text) =>
        text
          .setPlaceholder("deepseek-chat")
          .setValue(this.plugin.settings.model)
          .onChange(async (value) => {
            this.plugin.settings.model = value.trim();
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("API Key")
      .setDesc("首选存入 Obsidian SecretStorage（本机密钥存储）；旧版 Obsidian 回退到本机 data.json。不会写入笔记或发送到模型服务之外。")
      .addText((text) => {
        text.inputEl.type = "password";
        text.inputEl.autocomplete = "off";
        text
          .setPlaceholder("sk-…")
          .setValue(this.plugin.getApiKey())
          .onChange(async (value) => {
            await this.plugin.setApiKey(value.trim());
          });
      })
      .addButton((button) =>
        button.setButtonText("清除 Key").onClick(async () => {
          await this.plugin.setApiKey("");
          new Notice("已清除 MindWeave API Key。");
          this.display();
        }),
      );

    new Setting(containerEl)
      .setName("测试连接")
      .setDesc("向当前模型服务发送一个极小的中文请求，不读取任何笔记内容。")
      .addButton((button) =>
        button.setButtonText("测试连接").onClick(async () => {
          button.setDisabled(true);
          button.setButtonText("测试中…");
          try {
            await this.plugin.testProviderConnection();
            button.setButtonText("连接成功");
          } catch (error) {
            button.setButtonText("连接失败");
            const message = error instanceof Error ? error.message : String(error);
            this.plugin.notifyError("模型连接测试失败", message);
          } finally {
            button.setDisabled(false);
            window.setTimeout(() => button.setButtonText("测试连接"), 1600);
          }
        }),
      );

    new Setting(containerEl).setName("生成与保存").setHeading();

    new Setting(containerEl)
      .setName("输出文件夹")
      .setDesc("生成的笔记、覆盖报告、JSON 清单与备份都在这个文件夹里。")
      .addText((text) =>
        text
          .setPlaceholder("MindWeave")
          .setValue(this.plugin.settings.outputFolder)
          .onChange(async (value) => {
            this.plugin.settings.outputFolder = value.trim() || "MindWeave";
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("输出语言")
      .setDesc("源文档语言 / 简体中文 / English。")
      .addDropdown((dropdown) =>
        dropdown
          .addOptions({
            source: "跟随原文 / Source language",
            "zh-CN": "简体中文",
            en: "English",
          })
          .setValue(this.plugin.settings.outputLanguage)
          .onChange(async (value) => {
            this.plugin.settings.outputLanguage = value as OutputLanguage;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("单个文档最大字符数")
      .setDesc("超过上限时停止并提示拆分文档；不会偷偷截断后假装完整。建议单章/单文档不超过 60,000。")
      .addText((text) => {
        text.inputEl.type = "number";
        text.inputEl.min = "5000";
        text.inputEl.max = "200000";
        text.inputEl.step = "5000";
        text
          .setValue(String(this.plugin.settings.maxSourceChars))
          .onChange(async (value) => {
            const parsed = Number(value);
            if (Number.isFinite(parsed)) {
              this.plugin.settings.maxSourceChars = Math.max(5000, Math.min(200000, parsed));
              await this.plugin.saveSettings();
            }
          });
      });

    new Setting(containerEl)
      .setName("输出 token 上限")
      .setDesc("模型单次回复的上限。思维导图越大需要越多；模型自身也有上限。")
      .addText((text) => {
        text.inputEl.type = "number";
        text.inputEl.min = "1024";
        text.inputEl.max = "32768";
        text.inputEl.step = "1024";
        text
          .setValue(String(this.plugin.settings.maxOutputTokens))
          .onChange(async (value) => {
            const parsed = Number(value);
            if (Number.isFinite(parsed)) {
              this.plugin.settings.maxOutputTokens = Math.max(1024, Math.min(32768, parsed));
              await this.plugin.saveSettings();
            }
          });
      });

    new Setting(containerEl)
      .setName("同名文件先备份再覆盖")
      .setDesc("开启后，重新生成同名笔记或报告时，旧文件先复制到 Backups/ 并带上时间戳。关闭会直接覆盖。")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.backupExisting).onChange(async (value) => {
          this.plugin.settings.backupExisting = value;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl).setName("配套与说明").setHeading();
    containerEl.createEl("p", {
      text: "导图视图由开源插件 Living Mindmap 提供。安装并启用后，使用命令“一键切换大纲 / 导图”即可切换；未安装时仍会生成可折叠的原生 Markdown 大纲。",
      cls: "mw-muted",
    });
    containerEl.createEl("p", {
      text: "v0.1 只支持有文字层的 PDF 和 DOCX，不内置扫描件 OCR、图片理解或任何遥测。原文件不会上传；抽取出的文本会发往上面的模型地址。",
      cls: "mw-setting-warning",
    });
  }
}
