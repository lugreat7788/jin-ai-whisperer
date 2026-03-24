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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Shield, TrendingUp, Target, BookOpen, Plus, Trash2,
  MessageSquare, LogIn, LogOut, Layers, BarChart3,
  AlertTriangle, Landmark, Brain, DollarSign, Crosshair,
  Search, X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import type { Conversation } from "@/hooks/use-conversations";
import type { User } from "@supabase/supabase-js";

/* ── 分类内容：从语料和提示词中提取 ── */

const CATEGORIES = [
  {
    id: "philosophy",
    label: "投资哲学",
    icon: Brain,
    items: [
      "从来不是人赚钱，是钱在找寻人，钱在寻找它的主人。所以「顺势」很重要。",
      "投资的本质是顺势，不是对抗市场。",
      "赚的是认知范围内的钱，超出认知的不碰。",
      "选股原则：要么第一，要么唯一，最好二者兼得——市占率第一且有不可复制护城河的龙头股。",
      "买在无人问津处，卖在人声鼎沸时。越涨越不想买，越想卖，跌得越狠越敢出手买买买。",
      "FOMO 情绪是最危险的。",
      "长期持有是价值投资的最好方式，耐心是稀缺品。",
      "财不入急门，疾跑容易摔跟头。",
    ],
  },
  {
    id: "three-elements",
    label: "投资三要素",
    icon: Layers,
    items: [
      "资金、耐心和勇气，缺一不可。",
      "勇气取决于资金、仓位和成本。",
      "资金取决于现金流管理和主业收入。",
      "耐心取决于欲望和心性。",
      "核心链条：永不满仓 → 保留资金 → 成本控制在低位 → 下跌不恐慌 → 有勇气加仓 → 收益丰厚。",
    ],
  },
  {
    id: "risk-control",
    label: "风控六不原则",
    icon: Shield,
    items: [
      "❶ 不满仓：正常仓位 7~7.5 成，偶尔 8 成，不超过 8.5 成。",
      "❷ 不上杠杆：用闲钱投资，不借贷炒股。",
      "❸ 不梭哈：分批买入，逐步建仓，不一次 All in。",
      "❹ 不追高：涨多了只减仓不加仓，不被 FOMO 情绪驱动。",
      "❺ 不碰不懂的：看不懂的不买。",
      "❻ 不在同一个坑栽两次：总结亏损教训。",
    ],
  },
  {
    id: "position",
    label: "仓位与资金管理",
    icon: DollarSign,
    items: [
      "标准仓位：7-7.5 成持股，2.5-3 成现金。",
      "底仓：核心持仓至少保留 6-7 成底仓不动，做 T 和减仓用剩余 3-4 成。",
      "现金储备包括：短期美债（BIL）、TLT、港险等可变现资产。",
      "现金储备和持有的股票总额比例约 1:1。",
    ],
  },
  {
    id: "pyramid-buy",
    label: "金字塔建仓法",
    icon: TrendingUp,
    items: [
      "触发条件：基本面完好 + 跌到预期区间（通常跌幅 15% 开始入场）。",
      "第一批（斥候/先锋）：目标仓位 20-30%。",
      "第二批（主力部队）：目标仓位 30-40%。",
      "第三批（压上后军）：目标仓位 20-30%。",
      "价格档差要够大，几块钱差距没意义。",
      "案例：英伟达 129→125→120→110→100，档差 10-15 美元。",
      "案例：台积电 145 买、125 买，档差 20 美元。",
    ],
  },
  {
    id: "pyramid-sell",
    label: "倒金字塔减仓法",
    icon: Target,
    items: [
      "上涨 30% 以上开始考虑卖出。",
      "案例：82 成本的英伟达，到 107 卖 10%；上涨 40% 卖 15%；上涨 50% 卖 20%。",
      "减仓时保留至少 6-7 成底仓。",
      "万一卖飞了，那就飞了吧，有赚到就行，知足。",
      "止损重要，止盈更重要。",
    ],
  },
  {
    id: "method-2332",
    label: "2-3-3-2 操作法",
    icon: Crosshair,
    items: [
      "买入：20% → 30% → 30% → 20%。",
      "卖出（倒金字塔）：20% → 30% → 30% → 20%。",
      "目标：每次操作完，成本往下走，空间往上撑大。",
      "最终状态：负成本 = 本金已全部收回，持有的都是纯利润。",
    ],
  },
  {
    id: "negative-cost",
    label: "负成本的本质",
    icon: BookOpen,
    items: [
      "做低成本/负成本，本质上还是利用现金流滚出资产（优质公司的股权）。",
      "英伟达做负成本后，资金转去做台积电和 Meta。",
      "成本越低，持仓越安全，持有越久，收益越大。",
    ],
  },
  {
    id: "market-sentiment",
    label: "市场情绪判断",
    icon: BarChart3,
    items: [
      "极度恐慌（VIX 飙升，基本面完好）→ 核心仓位加仓，「黄金坑」布局。",
      "悲观（跌幅 15-20%）→ 金字塔分批建仓。",
      "中性（震荡区间）→ 持仓不动，做 T 降成本。",
      "乐观（连续上涨）→ 减少买入，计划止盈节点。",
      "极度贪婪（FOMO 蔓延）→ 倒金字塔减仓。",
      "情绪性下跌（宏观事件驱动，基本面完好）→ 买入机会。",
      "基本面下跌（业绩下修、竞争恶化）→ 停止加仓，重新评估。",
    ],
  },
  {
    id: "macro",
    label: "宏观判断框架",
    icon: Landmark,
    items: [
      "① 美联储利率方向 → 决定流动性。",
      "② 通胀数据（PCE、CPI）→ 决定美联储行动空间。",
      "③ 非农就业数据 → 判断经济软硬着陆。",
      "④ 美债收益率（10 年期）→ 与科技股估值负相关。",
      "⑤ 汇率（美元指数）→ 影响资金流向。",
      "⑥ 政策风险（关税、地缘）→ 情绪性冲击，通常是买点。",
      "熊市平均下跌天数只有 115 天，然后迅速修复。",
    ],
  },
  {
    id: "options-warning",
    label: "期权与杠杆警示",
    icon: AlertTriangle,
    items: [
      "期权不适合普通散户，新手坚决不碰。",
      "99% 的散户不需要交易期权。",
      "护仓空单仅用于保护超大仓位的核心持仓。",
    ],
  },
];

const CLASSIC_QUOTES = [
  "从来不是人赚钱，是钱在找寻人，钱在寻找它的主人。",
  "要么第一，要么唯一，最好二者兼得。",
  "买在无人问津处，卖在人声鼎沸时。",
  "永不满仓，就是常备一把伞。",
  "成本够低，遇到大跌，只会兴奋。",
  "投资最重要的三要素：资金、耐心和勇气。",
  "止损重要，止盈更重要。",
  "理性＞赌性的人，大多数可以「富一世」。",
  "我只赚确定性强的钱，赚自己认知范围内的钱。",
  "很多人认为我对美股的把握很准，其实我最擅长的，一直是风险控制。",
  "兵马未动，粮草先行。",
  "挺无聊的投资，买买买，然后等，再然后就赚钱了。",
  "熊市是建仓/加仓的甜蜜点，是财富的放大器。",
  "财不入急门，疾跑容易摔跟头。",
];

/* ── Props ── */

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
    <Sidebar collapsible="offcanvas" className="border-r border-border w-72">
      <SidebarContent className="bg-card pt-4 flex flex-col h-full overflow-y-auto">
        {/* Auth section */}
        <div className="px-3 pb-3 border-b border-border flex-shrink-0">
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
          <div className="border-b border-border flex-shrink-0">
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
                          onClick={(e) => { e.stopPropagation(); onDeleteConversation(conv.id); }}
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
          </div>
        )}

        {/* Categorized Principles - Accordion */}
        <div className="px-3 pt-3">
          <p className="text-sm font-display font-semibold text-primary mb-2 px-1">
            核心投资体系
          </p>
          <Accordion type="multiple" className="space-y-0.5">
            {CATEGORIES.map((cat) => (
              <AccordionItem key={cat.id} value={cat.id} className="border-b-0">
                <AccordionTrigger className="py-2 px-2 rounded-lg hover:bg-secondary hover:no-underline text-xs font-medium text-foreground [&[data-state=open]]:text-primary">
                  <div className="flex items-center gap-2">
                    <cat.icon className="w-3.5 h-3.5 text-primary/70 flex-shrink-0" />
                    <span>{cat.label}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-1 pt-0">
                  <ul className="space-y-1.5 pl-2">
                    {cat.items.map((item, idx) => (
                      <li key={idx} className="text-[11px] text-muted-foreground leading-relaxed pl-4 border-l border-primary/20">
                        {item}
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        {/* Classic Quotes */}
        <div className="px-3 pt-4 pb-6">
          <p className="text-sm font-display font-semibold text-primary mb-3 px-1">
            经典语录
          </p>
          <div className="space-y-2">
            {CLASSIC_QUOTES.map((q, i) => (
              <blockquote
                key={i}
                className="border-l-2 border-primary/30 pl-3 py-1 text-[11px] text-muted-foreground leading-relaxed"
              >
                「{q}」
              </blockquote>
            ))}
          </div>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
