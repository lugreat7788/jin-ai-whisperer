import { useState, useRef, useCallback } from "react";
import { Message, Attachment, streamChat } from "@/lib/chat";
import { toast } from "sonner";

interface UseChatOptions {
  onMessageComplete?: (userMsg: Message, assistantMsg: Message) => void;
}

export function useChat({ onMessageComplete }: UseChatOptions = {}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const abortRef = useRef(false);

  const send = useCallback(async (input: string, attachments?: Attachment[]) => {
    if ((!input.trim() && !attachments?.length) || isLoading) return;

    const userMsg: Message = {
      role: "user",
      content: input.trim(),
      attachments: attachments?.length ? attachments : undefined,
    };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsLoading(true);
    abortRef.current = false;

    let assistantSoFar = "";

    const upsertAssistant = (chunk: string) => {
      if (abortRef.current) return;
      assistantSoFar += chunk;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) =>
            i === prev.length - 1 ? { ...m, content: assistantSoFar } : m
          );
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      await streamChat({
        messages: newMessages,
        onDelta: upsertAssistant,
        onDone: () => {
          setIsLoading(false);
          if (assistantSoFar && onMessageComplete) {
            onMessageComplete(userMsg, { role: "assistant", content: assistantSoFar });
          }
        },
        onError: (err) => {
          toast.error(err);
          setIsLoading(false);
        },
      });
    } catch {
      toast.error("网络连接失败，请检查网络后重试。");
      setIsLoading(false);
    }
  }, [messages, isLoading, onMessageComplete]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  const setInitialMessages = useCallback((msgs: Message[]) => {
    setMessages(msgs);
  }, []);

  return { messages, isLoading, send, clearMessages, setInitialMessages };
}
