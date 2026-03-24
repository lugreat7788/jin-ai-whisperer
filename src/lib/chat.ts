export type Attachment = {
  url: string;
  name: string;
  type: string; // mime type
  size?: number;
};

export type Message = {
  role: "user" | "assistant";
  content: string;
  attachments?: Attachment[];
};

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`;

/** Convert attachments to OpenAI-compatible multimodal content */
function buildMultimodalContent(msg: Message): string | Array<{ type: string; text?: string; image_url?: { url: string } }> {
  if (!msg.attachments?.length) return msg.content;

  const parts: Array<{ type: string; text?: string; image_url?: { url: string } }> = [];

  // Add text
  if (msg.content) {
    parts.push({ type: "text", text: msg.content });
  }

  // Add images as image_url, non-images as text description
  for (const att of msg.attachments) {
    if (att.type.startsWith("image/")) {
      parts.push({ type: "image_url", image_url: { url: att.url } });
    } else {
      parts.push({ type: "text", text: `[附件: ${att.name} (${att.type})]` });
    }
  }

  return parts;
}

export async function streamChat({
  messages,
  onDelta,
  onDone,
  onError,
}: {
  messages: Message[];
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
}) {
  // Convert messages for API — handle multimodal content
  const apiMessages = messages.map((msg) => ({
    role: msg.role,
    content: buildMultimodalContent(msg),
  }));

  const resp = await fetch(CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ messages: apiMessages }),
  });

  if (!resp.ok || !resp.body) {
    if (resp.status === 429) {
      onError("请求过于频繁，请稍后再试。");
      return;
    }
    if (resp.status === 402) {
      onError("AI 额度不足，请充值后再试。");
      return;
    }
    onError("连接失败，请稍后重试。");
    return;
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let textBuffer = "";
  let streamDone = false;

  while (!streamDone) {
    const { done, value } = await reader.read();
    if (done) break;
    textBuffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
      let line = textBuffer.slice(0, newlineIndex);
      textBuffer = textBuffer.slice(newlineIndex + 1);

      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.startsWith(":") || line.trim() === "") continue;
      if (!line.startsWith("data: ")) continue;

      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") {
        streamDone = true;
        break;
      }

      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch {
        textBuffer = line + "\n" + textBuffer;
        break;
      }
    }
  }

  // Final flush
  if (textBuffer.trim()) {
    for (let raw of textBuffer.split("\n")) {
      if (!raw) continue;
      if (raw.endsWith("\r")) raw = raw.slice(0, -1);
      if (raw.startsWith(":") || raw.trim() === "") continue;
      if (!raw.startsWith("data: ")) continue;
      const jsonStr = raw.slice(6).trim();
      if (jsonStr === "[DONE]") continue;
      try {
        const parsed = JSON.parse(jsonStr);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch { /* ignore */ }
    }
  }

  onDone();
}
