import { useRef, useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { useChat } from "@/hooks/use-chat";
import { useAuth } from "@/hooks/use-auth";
import { useConversations } from "@/hooks/use-conversations";
import { ChatMessage } from "@/components/ChatMessage";
import { ChatInput } from "@/components/ChatInput";
import { AuthDialog } from "@/components/AuthDialog";
import { Trash2, TrendingUp, RefreshCw, ClipboardList, Briefcase } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AdvisoryTemplate } from "@/components/AdvisoryTemplate";
import type { Message } from "@/lib/chat";

/* ── 按分类整理的热点问题池 ── */
const PROMPT_POOL = {
  "🔥 市场热点": [
    "AI 芯片竞争格局有变化吗？英伟达还能稳住龙头吗？",
    "美联储最新利率决议对科技股有什么影响？",
    "当前美股估值是偏高还是合理？",
    "台积电最新财报怎么解读？",
    "七巨头分化了，哪些值得继续持有？",
    "关税政策升级，对持仓有什么影响？",
    "VIX 恐慌指数飙升，是危还是机？",
    "中概股反弹了，要不要上车？",
  ],
  "📊 个股分析": [
    "英伟达现在能买吗？什么价位合适？",
    "META 还值得加仓吗？",
    "台积电和英伟达怎么选？",
    "谷歌最近跌了不少，能抄底吗？",
    "特斯拉波动这么大，怎么操作？",
    "博通的AI业务前景怎么看？",
    "腾讯港股现在是什么位置？",
    "亚马逊的云业务增长还能持续吗？",
  ],
  "📚 操作方法": [
    "什么是金字塔加仓法？具体怎么操作？",
    "倒金字塔减仓法是什么意思？",
    "2-3-3-2 操作法怎么理解？",
    "怎么做负成本？举个例子",
    "做T降成本的具体步骤是什么？",
    "买卖节点应该怎么提前设置？",
    "仓位管理的核心原则是什么？",
    "什么时候该止盈？怎么判断卖点？",
  ],
  "🧠 投资理念": [
    "永不满仓的核心逻辑是什么？",
    "投资三要素「资金、耐心、勇气」怎么理解？",
    "风控六不原则具体是哪六条？",
    "怎么区分情绪性下跌和基本面下跌？",
    "长期主义在实战中怎么坚持？",
    "FOMO 情绪来了怎么应对？",
    "熊市应该怎么操作？",
    "选股的「第一唯一」原则怎么用？",
  ],
};

/** 每个分类随机抽1条，共4条 */
function pickRandomPrompts(): { category: string; prompt: string }[] {
  return Object.entries(PROMPT_POOL).map(([category, prompts]) => ({
    category,
    prompt: prompts[Math.floor(Math.random() * prompts.length)],
  }));
}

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
  const [randomPrompts, setRandomPrompts] = useState(() => pickRandomPrompts());
  const refreshPrompts = useCallback(() => setRandomPrompts(pickRandomPrompts()), []);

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
          <div className="flex items-center gap-2">
            <AdvisoryTemplate onInsertTemplate={(text) => send(text)} />
            <Link
              to="/portfolio"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Briefcase className="w-3.5 h-3.5" />
              持仓看板
            </Link>
            <Link
              to="/note-parser"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              笔记解析
            </Link>
            {messages.length > 0 && (
              <button
                onClick={handleNewConversation}
                className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                title="新对话"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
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
              <div className="w-full max-w-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground">试试问我：</span>
                  <button
                    onClick={refreshPrompts}
                    className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary transition-colors group"
                  >
                    <RefreshCw className="w-3 h-3 group-hover:rotate-180 transition-transform duration-500" />
                    换一批
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {randomPrompts.map(({ category, prompt }) => (
                    <button
                      key={prompt}
                      onClick={() => send(prompt)}
                      className="text-left px-3 py-3 rounded-xl bg-card border border-border hover:border-primary/30 hover:bg-card/80 text-secondary-foreground transition-all group"
                    >
                      <span className="text-[10px] text-primary/70 group-hover:text-primary transition-colors">{category}</span>
                      <p className="text-xs mt-0.5 leading-relaxed">{prompt}</p>
                    </button>
                  ))}
                </div>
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
          <ChatInput onSend={send} isLoading={isLoading} userId={user?.id} />
        </div>
      </div>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} onAuth={handleAuth} />
    </>
  );
};

export default Index;
