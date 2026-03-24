import { useRef, useEffect, useState, useCallback } from "react";
import { useChat } from "@/hooks/use-chat";
import { useAuth } from "@/hooks/use-auth";
import { useConversations } from "@/hooks/use-conversations";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { AuthDialog } from "@/components/AuthDialog";
import { Trash2, TrendingUp } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import type { Message } from "@/lib/chat";

const QUICK_PROMPTS = [
  "英伟达现在能买吗？",
  "什么是金字塔加仓法？",
  "怎么做负成本？",
  "当前市场情绪怎么看？",
];

const Index = () => {
  const { user, signIn, signUp, signOut } = useAuth();
  const {
    conversations,
    activeId,
    setActiveId,
    createConversation,
    deleteConversation,
    updateTitle,
    loadMessages,
    saveMessage,
    refreshConversations,
  } = useConversations(user?.id);

  const [authOpen, setAuthOpen] = useState(false);
  const activeConvRef = useRef<string | null>(null);

  const handleMessageComplete = useCallback(
    async (userMsg: Message, assistantMsg: Message) => {
      if (!user) return;
      let convId = activeConvRef.current;
      if (!convId) {
        // Create new conversation with first user message as title
        const title = userMsg.content.slice(0, 30) + (userMsg.content.length > 30 ? "…" : "");
        convId = await createConversation(title);
        if (!convId) return;
        activeConvRef.current = convId;
      }
      await saveMessage(convId, "user", userMsg.content);
      await saveMessage(convId, "assistant", assistantMsg.content);
    },
    [user, createConversation, saveMessage]
  );

  const { messages, isLoading, send, clearMessages, setInitialMessages } = useChat({
    onMessageComplete: handleMessageComplete,
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Sync activeConvRef
  useEffect(() => {
    activeConvRef.current = activeId;
  }, [activeId]);

  const handleSelectConversation = useCallback(
    async (id: string) => {
      setActiveId(id);
      const msgs = await loadMessages(id);
      setInitialMessages(msgs);
    },
    [setActiveId, loadMessages, setInitialMessages]
  );

  const handleNewConversation = useCallback(() => {
    setActiveId(null as any);
    activeConvRef.current = null;
    clearMessages();
  }, [setActiveId, clearMessages]);

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      await deleteConversation(id);
      if (activeConvRef.current === id) {
        activeConvRef.current = null;
        clearMessages();
      }
    },
    [deleteConversation, clearMessages]
  );

  const handleAuth = async (email: string, password: string, isSignUp: boolean) => {
    if (isSignUp) {
      await signUp(email, password);
    } else {
      await signIn(email, password);
    }
  };

  // Pass props to sidebar via window (avoiding prop drilling through App)
  // We use a simpler approach: expose via context-like global
  useEffect(() => {
    (window as any).__sidebarProps = {
      user,
      conversations,
      activeConversationId: activeId,
      onSelectConversation: handleSelectConversation,
      onNewConversation: handleNewConversation,
      onDeleteConversation: handleDeleteConversation,
      onLoginClick: () => setAuthOpen(true),
      onLogout: signOut,
    };
    // Force re-render of sidebar
    window.dispatchEvent(new Event("sidebar-props-update"));
    return () => {
      delete (window as any).__sidebarProps;
    };
  }, [user, conversations, activeId, handleSelectConversation, handleNewConversation, handleDeleteConversation, signOut]);

  return (
    <>
      <div className="flex flex-col h-screen max-h-screen overflow-hidden w-full">
        {/* Header */}
        <header className="flex-shrink-0 border-b border-border px-4 py-3 flex items-center justify-between bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-base font-semibold font-display text-foreground">
                金渐成 · 投资助手
              </h1>
              <p className="text-xs text-muted-foreground">
                18年美股实战 · 长期主义 · 风险控制
              </p>
            </div>
          </div>
          {messages.length > 0 && (
            <button
              onClick={handleNewConversation}
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              title="新对话"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </header>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 py-6 space-y-4"
        >
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-4">
              <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mb-6">
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
              <h2 className="text-xl font-display font-semibold text-foreground mb-2">
                永不满仓，永远给自己留机会
              </h2>
              <p className="text-sm text-muted-foreground mb-8 max-w-md leading-relaxed">
                基于金渐成312篇原创文章的投资智慧，涵盖金字塔加仓、倒金字塔减仓、做T降成本等完整操作体系。
              </p>
              <div className="grid grid-cols-2 gap-2 w-full max-w-md">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => send(prompt)}
                    className="text-left text-xs px-3 py-2.5 rounded-xl bg-card border border-border hover:border-primary/30 hover:bg-card/80 text-secondary-foreground transition-all"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, i) => (
              <ChatMessage
                key={i}
                message={msg}
                isStreaming={
                  isLoading &&
                  i === messages.length - 1 &&
                  msg.role === "assistant"
                }
              />
            ))
          )}
          {isLoading && messages[messages.length - 1]?.role === "user" && (
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-primary animate-pulse" />
              </div>
              <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1.5 h-1.5 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="flex-shrink-0 border-t border-border px-4 py-3 bg-card/30 backdrop-blur-sm">
          <ChatInput onSend={send} isLoading={isLoading} />
        </div>
      </div>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} onAuth={handleAuth} />
    </>
  );
};

export default Index;
