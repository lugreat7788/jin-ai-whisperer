import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Shield, TrendingUp, Target, BookOpen, Plus, Trash2, MessageSquare, LogIn, LogOut } from "lucide-react";
import type { Conversation } from "@/hooks/use-conversations";
import type { User } from "@supabase/supabase-js";

const PRINCIPLES = [
  { icon: Shield, title: "永不满仓", desc: "永远给自己留机会，留子弹" },
  { icon: TrendingUp, title: "金字塔加仓", desc: "越跌越买，但每次买入量递减" },
  { icon: Target, title: "倒金字塔减仓", desc: "越涨越卖，但每次卖出量递增" },
  { icon: BookOpen, title: "做T降成本", desc: "高抛低吸，不断降低持仓成本" },
];

const QUOTES = [
  "永不满仓，永远给自己留机会。",
  "投资最重要的不是赚多少，而是活下来。",
  "好公司 + 好价格 + 拿得住 = 赚大钱。",
  "别人恐惧我贪婪，但贪婪要有节制。",
  "做T的核心不是赚差价，是降成本。",
  "2-3-3-2，分批建仓，分批止盈。",
];

interface InvestSidebarProps {
  user: User | null;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
  onLoginClick: () => void;
  onLogout: () => void;
}

export function InvestSidebar({
  user,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onLoginClick,
  onLogout,
}: InvestSidebarProps) {
  return (
    <Sidebar collapsible="offcanvas" className="border-r border-border">
      <SidebarContent className="bg-card pt-4 flex flex-col h-full">
        {/* Auth section */}
        <div className="px-3 pb-3 border-b border-border">
          {user ? (
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground truncate max-w-[160px]">{user.email}</span>
              <button onClick={onLogout} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors" title="退出登录">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={onLoginClick}
              className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors w-full px-2 py-1.5 rounded-lg hover:bg-secondary"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>登录以保存对话</span>
            </button>
          )}
        </div>

        {/* Conversations */}
        {user && (
          <SidebarGroup>
            <div className="flex items-center justify-between px-3">
              <SidebarGroupLabel className="text-primary font-display text-sm px-0">
                历史对话
              </SidebarGroupLabel>
              <button
                onClick={onNewConversation}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
                title="新对话"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <SidebarGroupContent>
              <SidebarMenu>
                {conversations.length === 0 && (
                  <p className="text-xs text-muted-foreground px-3 py-2">暂无历史对话</p>
                )}
                {conversations.map((conv) => (
                  <SidebarMenuItem key={conv.id}>
                    <button
                      onClick={() => onSelectConversation(conv.id)}
                      className={`flex items-center justify-between w-full px-3 py-2 text-left text-xs rounded-lg transition-colors group ${
                        activeConversationId === conv.id
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <MessageSquare className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{conv.title}</span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-destructive transition-all"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </button>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Principles */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-primary font-display text-sm mb-1">
            核心操作体系
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {PRINCIPLES.map((p) => (
                <SidebarMenuItem key={p.title}>
                  <div className="flex items-start gap-3 px-3 py-2.5">
                    <div className="mt-0.5 w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                      <p.icon className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground font-display">{p.title}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed">{p.desc}</p>
                    </div>
                  </div>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Quotes */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-primary font-display text-sm mb-1">
            经典语录
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <div className="px-3 space-y-2.5 pb-4">
              {QUOTES.map((q, i) => (
                <blockquote
                  key={i}
                  className="border-l-2 border-primary/30 pl-3 py-1 text-xs text-muted-foreground leading-relaxed italic"
                >
                  "{q}"
                </blockquote>
              ))}
            </div>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
