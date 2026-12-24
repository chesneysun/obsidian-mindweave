import { completeChat, type HttpTransport } from "./provider";
import { buildOutlineMessages, type OutlinePromptOptions } from "./prompt";
import { parseModelJson } from "./parse-response";
import { normalizeOutline } from "./outline";
import { analyzeCoverage } from "./coverage";
import { buildManifest } from "./report";
import type {
  CoverageReport,
  GenerationManifest,
  NormalizedOutline,
  ProviderConfig,
  ProviderResponse,
  SourceDocument,
} from "./types";

export interface GenerateOptions extends OutlinePromptOptions {
  providerConfig: ProviderConfig;
  transport: HttpTransport;
  version: string;
  now?: () => Date;
}

export interface GenerateResult {
  normalized: NormalizedOutline;
  coverage: CoverageReport;
  manifest: GenerationManifest;
  provider: ProviderResponse;
  /** Raw assistant text; useful for debugging invalid JSON without exposing API keys. */
  rawResponse: string;
  messages: ReturnType<typeof buildOutlineMessages>;
}

export async function generateOutline(
  source: SourceDocument,
  options: GenerateOptions,
): Promise<GenerateResult> {
  const messages = buildOutlineMessages(source, options);
  const provider = await completeChat(messages, options.providerConfig, options.transport);
  const raw = parseModelJson(provider.content);
  const normalized = normalizeOutline(raw, source, {
    fallbackTitle: options.fallbackTitle,
  });
  const coverage = analyzeCoverage(source, normalized);
  const createdAt = (options.now ?? (() => new Date()))().toISOString();
  const manifest = buildManifest(source, normalized.outline, coverage, normalized.warnings, {
    version: options.version,
    createdAt,
    provider: "openai-compatible-chat-completions",
    endpoint: options.providerConfig.baseUrl,
    model: provider.model ?? options.providerConfig.model,
  });
  return {
    normalized,
    coverage,
    manifest,
    provider,
    rawResponse: provider.content,
    messages,
  };
}
