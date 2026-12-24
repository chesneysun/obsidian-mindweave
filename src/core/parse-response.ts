export class ModelResponseParseError extends Error {
  readonly code = "MODEL_JSON_INVALID";
  constructor(message: string) {
    super(message);
    this.name = "ModelResponseParseError";
  }
}

/**
 * Models sometimes wrap JSON in a code fence or add one sentence before it.
 * Accept only a single JSON object and make failures actionable.
 */
export function parseModelJson(text: string): unknown {
  if (typeof text !== "string" || !text.trim()) {
    throw new ModelResponseParseError("模型返回了空内容。");
  }

  const fenced = [...text.matchAll(/```(?:json|JSON)?\s*([\s\S]*?)```/gu)];
  const candidates: string[] = [];
  if (fenced.length) {
    for (const match of fenced) {
      if (match[1]?.trim()) candidates.push(match[1].trim());
    }
  }

  const trimmed = text.trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }
  candidates.push(trimmed);

  let lastError: unknown;
  for (const candidate of [...new Set(candidates)]) {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
      lastError = new Error("返回的 JSON 顶层不是对象。");
    } catch (error) {
      lastError = error;
    }
  }

  const detail = lastError instanceof Error ? lastError.message : String(lastError);
  throw new ModelResponseParseError(`模型返回的内容不是合法 JSON 对象：${detail}`);
}
