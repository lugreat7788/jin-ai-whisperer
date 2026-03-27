import type { Attachment } from "./chat";

const PARSE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/parse-note`;

export interface ParseNoteMessage {
  role: "user" | "assistant";
  content: string | Array<{ type: string; text?: string; image_url?: { url: string } }>;
}

/** Build multimodal content for the parse-note function */
function buildContent(text: string, attachments?: Attachment[]): string | Array<{ type: string; text?: string; image_url?: { url: string } }> {
  if (!attachments?.length) return text;
  const parts: Array<{ type: string; text?: string; image_url?: { url: string } }> = [];
  if (text) parts.push({ type: "text", text });
  for (const att of attachments) {
    if (att.type.startsWith("image/")) {
      parts.push({ type: "image_url", image_url: { url: att.url } });
    } else {
      parts.push({ type: "text", text: `[附件: ${att.name} (${att.type})] URL: ${att.url}` });
    }
  }
  return parts;
}

export async function streamParseNote({
  text,
  attachments,
  onDelta,
  onDone,
  onError,
}: {
  text: string;
  attachments?: Attachment[];
  onDelta: (t: string) => void;
  onDone: () => void;
  onError: (err: string) => void;
}) {
  const content = buildContent(
    text || "请解析以下投资笔记/研报，输出结构化的投资决策看板。",
    attachments
  );

  const resp = await fetch(PARSE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({
      messages: [{ role: "user", content }],
    }),
  });

  if (!resp.ok || !resp.body) {
    if (resp.status === 429) { onError("请求过于频繁，请稍后再试。"); return; }
    if (resp.status === 402) { onError("AI 额度不足，请充值后再试。"); return; }
    onError("连接失败，请稍后重试。");
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let done = false;

  while (!done) {
    const { done: rd, value } = await reader.read();
    if (rd) break;
    buf += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buf.indexOf("\n")) !== -1) {
      let line = buf.slice(0, idx);
      buf = buf.slice(idx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;
      const json = line.slice(6).trim();
      if (json === "[DONE]") { done = true; break; }
      try {
        const p = JSON.parse(json);
        const c = p.choices?.[0]?.delta?.content as string | undefined;
        if (c) onDelta(c);
      } catch {
        buf = line + "\n" + buf;
        break;
      }
    }
  }

  if (buf.trim()) {
    for (let raw of buf.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (raw.startsWith(":") || raw.trim() === "") continue;
      if (!raw.startsWith("data: ")) continue;
      const json = raw.slice(6).trim();
      if (json === "[DONE]") continue;
      try {
        const p = JSON.parse(json);
        const c = p.choices?.[0]?.delta?.content as string | undefined;
        if (c) onDelta(c);
      } catch { /* ignore */ }
    }
  }

  onDone();
}
