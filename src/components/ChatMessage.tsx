import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Message } from "@/lib/chat";
import { User, Bot, FileText, ExternalLink, Copy, Check } from "lucide-react";

interface ChatMessageProps {
  message: Message;
  isStreaming?: boolean;
}

export function ChatMessage({ message, isStreaming }: ChatMessageProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"} group`}>
      {!isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center mt-1">
          <Bot className="w-4 h-4 text-primary" />
        </div>
      )}
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 relative ${
          isUser
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "bg-card border border-border rounded-bl-md"
        }`}
      >
        {/* Attachments */}
        {message.attachments && message.attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {message.attachments.map((att, i) =>
              att.type.startsWith("image/") ? (
                <a key={i} href={att.url} target="_blank" rel="noopener noreferrer" className="block">
                  <img
                    src={att.url}
                    alt={att.name}
                    className="max-w-[200px] max-h-[160px] rounded-lg object-cover border border-border/30"
                  />
                </a>
              ) : (
                <a
                  key={i}
                  href={att.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors ${
                    isUser
                      ? "bg-primary-foreground/10 hover:bg-primary-foreground/20 text-primary-foreground"
                      : "bg-secondary hover:bg-secondary/80 text-foreground"
                  }`}
                >
                  <FileText className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate max-w-[120px]">{att.name}</span>
                  <ExternalLink className="w-3 h-3 flex-shrink-0 opacity-50" />
                </a>
              )
            )}
          </div>
        )}

        {/* Text content */}
        {isUser ? (
          message.content && (
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
          )
        ) : (
          <div className={`chat-markdown text-sm ${isStreaming ? "typing-cursor" : ""}`}>
            <ReactMarkdown>{message.content}</ReactMarkdown>
          </div>
        )}

        {/* Copy button for assistant messages */}
        {!isUser && !isStreaming && message.content && (
          <button
            onClick={handleCopy}
            className="absolute -bottom-3 right-2 flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary border border-border text-[10px] text-muted-foreground hover:text-foreground transition-all opacity-0 group-hover:opacity-100"
            title="复制内容"
          >
            {copied ? (
              <><Check className="w-3 h-3 text-primary" /><span className="text-primary">已复制</span></>
            ) : (
              <><Copy className="w-3 h-3" />复制</>
            )}
          </button>
        )}
      </div>
      {isUser && (
        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-secondary flex items-center justify-center mt-1">
          <User className="w-4 h-4 text-secondary-foreground" />
        </div>
      )}
    </div>
  );
}
