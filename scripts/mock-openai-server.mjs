// A local, zero-network OpenAI-compatible endpoint for automated tests and demos.
// It never calls a real model. Usage: node scripts/mock-openai-server.mjs 8787
import * as http from "node:http";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.argv[2] ?? "8787");
const fixturePath = path.join(root, "examples", "reference", "学习科学.outline.json");
const fixture = await fs.readFile(fixturePath, "utf8");
const requestLog = path.join(root, ".mock-requests.jsonl");

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, model: "mock-mindweave" }));
    return;
  }
  if (req.method !== "POST" || !req.url.endsWith("/chat/completions")) {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "not found" } }));
    return;
  }
  let body = "";
  for await (const chunk of req) body += chunk;
  try {
    const parsed = JSON.parse(body);
    const messages = parsed.messages ?? [];
    const prompt = messages.map((message) => message.content ?? "").join("\n");
    // Guard against accidentally using this demo server in production.
    if (!prompt.includes("MindWeave") || !prompt.includes("sourceRefs")) {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: "This is a MindWeave demo endpoint; the prompt does not look like a MindWeave request." } }));
      return;
    }
    await fs.appendFile(
      requestLog,
      `${JSON.stringify({
        receivedAt: new Date().toISOString(),
        url: req.url,
        model: parsed.model,
        messageCount: messages.length,
        promptChars: prompt.length,
        containsBlockIds: /(?:d-b\d{3}|p\d+-b\d{2})/.test(prompt),
        hasAuthorization: Boolean(req.headers.authorization),
        prompt,
      })}\n`,
      "utf8",
    );
    // Re-map the hand-authored DOCX reference to whichever block id style was sent.
    let content = fixture;
    if (/p\d+-b\d{2}/.test(prompt) && !/d-b\d{3}/.test(prompt)) {
      const ids = [...prompt.matchAll(/\[(p\d+-b\d{2})\]/g)].map((match) => match[1]);
      content = content.replace(/d-b(\d{3})/g, (_whole, digits) => ids[Number(digits) - 1] ?? _whole);
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        id: "mock-completion-1",
        object: "chat.completion",
        created: Math.floor(Date.now() / 1000),
        model: "mock-mindweave",
        choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
        usage: { prompt_tokens: Math.ceil(prompt.length / 4), completion_tokens: Math.ceil(content.length / 4), total_tokens: Math.ceil((prompt.length + content.length) / 4) },
      }),
    );
  } catch (error) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: `bad request: ${error instanceof Error ? error.message : String(error)}` } }));
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Mock MindWeave model listening on http://127.0.0.1:${port}/v1`);
});
