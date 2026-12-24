import type { ChatMessage, ProviderConfig, ProviderResponse } from "./types";

export interface HttpRequestSpec {
  url: string;
  method: "POST";
  headers: Record<string, string>;
  body: string;
}

export interface HttpResponseLike {
  status: number;
  text: string;
  json?: unknown;
}

export type HttpTransport = (request: HttpRequestSpec) => Promise<HttpResponseLike>;

export class ProviderError extends Error {
  readonly code: string;
  readonly status?: number;
  constructor(code: string, message: string, status?: number) {
    super(message);
    this.name = "ProviderError";
    this.code = code;
    this.status = status;
  }
}

export function chatCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/u, "");
  if (!trimmed) return "https://api.deepseek.com/v1/chat/completions";
  if (/\/chat\/completions$/u.test(trimmed)) return trimmed;
  return `${trimmed}/chat/completions`;
}

export function parseResponseBody(response: HttpResponseLike): unknown {
  if (response.json !== undefined) return response.json;
  try {
    return JSON.parse(response.text);
  } catch {
    return undefined;
  }
}

function responseErrorMessage(response: HttpResponseLike): string {
  const body = parseResponseBody(response);
  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;
    const error = record.error;
    if (error && typeof error === "object") {
      const message = (error as Record<string, unknown>).message;
      if (typeof message === "string") return message;
    }
    if (typeof record.message === "string") return record.message;
  }
  return response.text.slice(0, 600) || `HTTP ${response.status}`;
}

function extractContent(payload: unknown): {
  content: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
} {
  if (!payload || typeof payload !== "object") {
    throw new ProviderError("BAD_RESPONSE", "模型服务返回了无法识别的响应格式。");
  }
  const record = payload as Record<string, unknown>;
  if (record.error) {
    const error = record.error;
    const message =
      error && typeof error === "object" && typeof (error as Record<string, unknown>).message === "string"
        ? ((error as Record<string, unknown>).message as string)
        : JSON.stringify(error).slice(0, 300);
    throw new ProviderError("PROVIDER_ERROR", `模型服务报错：${message}`);
  }
  const choices = record.choices;
  if (!Array.isArray(choices) || !choices.length) {
    throw new ProviderError("BAD_RESPONSE", "模型响应中没有 choices。");
  }
  const first = choices[0] as Record<string, unknown> | undefined;
  const message = first?.message as Record<string, unknown> | undefined;
  let content = message?.content;
  if (Array.isArray(content)) {
    content = content
      .map((part) => {
        if (part && typeof part === "object") return String((part as Record<string, unknown>).text ?? "");
        return String(part ?? "");
      })
      .join("");
  }
  if (typeof content !== "string" || !content.trim()) {
    const finish = typeof first?.finish_reason === "string" ? first.finish_reason : "";
    throw new ProviderError(
      "EMPTY_RESPONSE",
      `模型没有返回正文内容${finish ? `（finish_reason=${finish}）` : ""}。可以尝试调大输出上限或换用上下文更大的模型。`,
    );
  }
  const usage = record.usage as Record<string, unknown> | undefined;
  return {
    content,
    ...(typeof record.model === "string" ? { model: record.model } : {}),
    ...(typeof usage?.prompt_tokens === "number" ? { inputTokens: usage.prompt_tokens } : {}),
    ...(typeof usage?.completion_tokens === "number" ? { outputTokens: usage.completion_tokens } : {}),
  };
}

async function callOnce(
  messages: ChatMessage[],
  config: ProviderConfig,
  transport: HttpTransport,
  jsonMode: boolean,
): Promise<ProviderResponse> {
  if (!config.apiKey.trim()) {
    throw new ProviderError(
      "MISSING_API_KEY",
      "尚未配置 API Key。请到 设置 → 知序 MindWeave 填写，或改用本机兼容的模型服务。",
    );
  }
  if (!config.model.trim()) throw new ProviderError("MISSING_MODEL", "尚未配置模型名称。");

  const body: Record<string, unknown> = {
    model: config.model.trim(),
    messages,
    stream: false,
    temperature: config.temperature ?? 0.1,
    max_tokens: config.maxOutputTokens,
  };
  if (jsonMode) body.response_format = { type: "json_object" };

  let response: HttpResponseLike;
  try {
    response = await transport({
      url: chatCompletionsUrl(config.baseUrl),
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${config.apiKey.trim()}`,
      },
      body: JSON.stringify(body),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new ProviderError("NETWORK_ERROR", `无法连接模型服务：${message}`);
  }

  if (response.status < 200 || response.status >= 300) {
    const message = responseErrorMessage(response);
    throw new ProviderError(
      "HTTP_ERROR",
      `模型服务返回 HTTP ${response.status}：${message}`,
      response.status,
    );
  }

  const payload = parseResponseBody(response);
  if (payload === undefined) {
    throw new ProviderError("BAD_RESPONSE", "模型服务返回的内容不是 JSON。");
  }
  const extracted = extractContent(payload);
  return {
    content: extracted.content,
    ...(extracted.model ? { model: extracted.model } : {}),
    ...(extracted.inputTokens !== undefined || extracted.outputTokens !== undefined
      ? { usage: { inputTokens: extracted.inputTokens, outputTokens: extracted.outputTokens } }
      : {}),
  };
}

/**
 * Call an OpenAI-compatible chat completions endpoint.
 * If a provider rejects response_format=json_object, retry once without it.
 */
export async function completeChat(
  messages: ChatMessage[],
  config: ProviderConfig,
  transport: HttpTransport,
): Promise<ProviderResponse> {
  try {
    return await callOnce(messages, config, transport, true);
  } catch (error) {
    if (
      error instanceof ProviderError &&
      error.code === "HTTP_ERROR" &&
      error.status === 400 &&
      /response_format|json_object|json mode/iu.test(error.message)
    ) {
      return await callOnce(messages, config, transport, false);
    }
    throw error;
  }
}

export type ObsidianRequestUrl = (request: {
  url: string;
  method?: string;
  contentType?: string;
  headers?: Record<string, string>;
  body?: string;
  throw?: boolean;
}) => Promise<{ status: number; text: string; json?: unknown }>;

export function createRequestUrlTransport(requestUrl: ObsidianRequestUrl): HttpTransport {
  return async (request) => {
    const response = await requestUrl({
      url: request.url,
      method: request.method,
      contentType: "application/json",
      headers: request.headers,
      body: request.body,
      throw: false,
    });
    return { status: response.status, text: response.text, json: response.json };
  };
}
