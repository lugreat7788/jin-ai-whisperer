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
  Search, X, Zap, LineChart, ShieldCheck, ArrowDownUp,
  Clock, Quote,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import type { Conversation } from "@/hooks/use-conversations";
import type { User } from "@supabase/supabase-js";

/* ── 分类内容：基于金渐成312篇原创文章提炼 ── */

const CATEGORIES = [
  {
    id: "philosophy",
    label: "投资哲学",
    icon: Brain,
    items: [
      "从来不是人赚钱，是钱在找寻人，钱在寻找它的主人。所以「顺势」很重要。",
      "投资的本质是顺势，不是对抗市场。赚的是认知范围内的钱，超出认知的不碰。",
      "人生财富积累分三阶段：体力→用人→用势（用钱生钱）。",
      "选股原则：要么第一，要么唯一，最好二者兼得——市占率第一且有不可复制护城河的龙头股。",
      "「第一」是规模，说明是行业龙头，市占率高；「唯一」是技术，是创新，说明有核心竞争力，不容易被复制和替代。",
      "买在无人问津处，卖在人声鼎沸时。越涨越不想买，越想卖，跌得越狠越敢出手买买买。",
      "投资很多时候是反人性的，成本高，面对市场涨跌，都容易拿不住，跌了想抛，涨了也想抛。",
      "FOMO 情绪是最危险的——人人赶着上车去追高，就像下跌时很多人恐慌割肉一样。",
      "长期持有是价值投资的最好方式。保持耐心，长期主义是一场耐心的修行，耐心是稀缺品。",
      "财不入急门，疾跑容易摔跟头。耐心等待，市场总会在震荡期给出机会。",
      "看着很笨的方法，却往往能赚到比频繁折腾高很多的收益。",
      "做投资的，能睡个安稳觉，无论发生什么，能踏实、平静，做到胸有韬略，应对自如，就已是难得。",
      "看不懂的不要买，买看得懂的，能睡个安稳觉，也没啥大的风险。",
      "不碰乱七八糟的个股，中概股不碰，不熟悉的不碰。从大A完全转向美股，原因：美股惩罚力度大、成熟度高、流动性强。",
    ],
  },
  {
    id: "three-elements",
    label: "投资三要素",
    icon: Layers,
    items: [
      "投资最重要的三要素：资金、耐心和勇气，缺一不可。",
      "勇气往往取决于资金、仓位和成本——成本够低，遇到大跌，只会兴奋，因为抄底的机会又来了。",
      "资金取决于现金流管理和主业收入。机会来了，要有资金和勇气，敢于下手。机会过了，就耐心等待。",
      "耐心取决于欲望和心性。金钱是从没有耐心的人口袋中，转移到有耐心人的口袋。",
      "核心链条：永不满仓 → 保留资金 → 成本控制在低位 → 下跌不恐慌 → 有勇气加仓 → 收益丰厚。",
      "控制成本和仓位都很重要——如果是重仓和130美元的持有成本，遇到大跌会习惯性恐慌；如果是90美元的成本，还有仓位和资金，遇到大跌只会兴奋。",
    ],
  },
  {
    id: "risk-control",
    label: "风控六不原则",
    icon: Shield,
    items: [
      "❶ 不满仓：正常仓位 7~7.5 成，偶尔 8 成，不超过 8.5 成。",
      "❷ 不上杠杆：用闲钱投资，不借贷炒股。杠杆ETF如TQQQ单独管理风险。",
      "❸ 不梭哈：分批买入，逐步建仓，不一次 All in。不怕踏空，就怕踩坑。",
      "❹ 不追高：涨多了只减仓不加仓，不被 FOMO 情绪驱动。连续大涨不要轻易去追。",
      "❺ 不碰不懂的：看不懂的不买，看不懂的板块不碰。",
      "❻ 不在同一个坑栽两次：总结亏损教训，建立自己的禁止清单。",
      "很多人认为我对美股的把握很准，其实我最擅长的，一直是风险控制。",
      "投资的首要前提是保值（风险控制），其次才是增值（回报）。",
      "不要激进，要稳健，甚至偏保守，这样才能活得久、活得好。",
      "「兵马未动，粮草先行。」很多人死在了赌性太强喜欢All in上，动不动要梭哈。",
    ],
  },
  {
    id: "position",
    label: "仓位与资金管理",
    icon: DollarSign,
    items: [
      "标准仓位：7-7.5 成持股，2.5-3 成现金（含随时可变现的美债、短债ETF）。",
      "底仓：核心持仓至少保留 6-7 成底仓不动，做 T 和减仓用剩余 3-4 成。",
      "现金储备不只是现金，还包括：短期美债（BIL）、TLT、港险等可变现资产。",
      "多账户配置：个人账户（进取型）和家庭账户（稳健型），长期账户（防守型）。",
      "现金储备和持有的股票总额比例约 1:1，并坚守投资纪律不追高，等下跌加仓才动用。",
      "永不满仓，就是常备一把伞。没有雨伞，下雨时会浑身湿透；没有仓位，遇到大跌时只能干瞪眼。",
      "任何时候，都不要满仓。满仓后你会觉得应该朝着你期待的方向发展，结果没有，机会出现了还没法把握。",
    ],
  },
  {
    id: "pyramid-buy",
    label: "金字塔建仓法",
    icon: TrendingUp,
    items: [
      "触发条件：基本面完好 + 跌到预期区间（通常跌幅 15% 开始入场）。",
      "投资就像行军布阵，先派斥候去刺探情报（观察市场），再派先锋开路（小幅建仓），大军随后跟上。",
      "第一批（斥候/先锋）：目标仓位 20-30%，确认方向，小批试水。",
      "第二批（主力部队）：目标仓位 30-40%，继续下跌5-10%或确认支撑后加入。",
      "第三批（压上后军）：目标仓位 20-30%，接近阶段底部迹象/放量反弹确认。",
      "价格档差要够大，几块钱差距没意义。",
      "案例：英伟达 129→125→120→110→100，档差 10-15 美元。",
      "案例：台积电 145 买、125 买，档差 20 美元。",
      "案例：Meta 570+、560、550加仓（正常行情档差10，暴跌档差拉大）。",
      "跌幅超过30%，从历史经验来看，基本上就是相对接近底部，可以考虑把储备资金打出去7成。",
      "美股分批建仓/加仓，是给观察留窗口期。",
    ],
  },
  {
    id: "pyramid-sell",
    label: "倒金字塔减仓法",
    icon: Target,
    items: [
      "上涨 30% 以上开始考虑卖出。",
      "案例：82 成本的英伟达，到 107 卖 10%；上涨 40% 卖 15%；上涨 50% 卖 20%。",
      "Meta卖出节点：665→675→700→720，顺序触发，成本逐步降低。",
      "台积电减仓：189出5%→190+出5%→195+出10%→200后减仓。",
      "减仓时保留至少 6-7 成底仓，实在不行也要有6成。",
      "万一卖飞了，那就飞了吧，这次有赚到就行，知足，不能太贪心。",
      "止损重要，止盈更重要。很多人在浮盈面前会失控，想赚更多，不懂适可而止，最终浮盈变浮亏。",
    ],
  },
  {
    id: "method-2332",
    label: "2-3-3-2 操作法",
    icon: Crosshair,
    items: [
      "买入：20% → 30% → 30% → 20%。",
      "第一批 20%（跌到预期开始，小批试水）；第二批 30%（继续下跌，加大力度）。",
      "第三批 30%（接近底部区域，重仓）；第四批 20%（确认底部/放量反弹）。",
      "卖出（倒金字塔）：20% → 30% → 30% → 20%。",
      "第一批 20%（上涨30%+）→ 第二批 30%（上涨40%+）→ 第三批 30%（上涨50%+）→ 第四批 20%（负成本区间后视情况）。",
      "目标：每次操作完，成本往下走，空间往上撑大。",
      "最终状态：负成本 = 本金已全部收回，持有的都是纯利润。",
      "别一股脑全部买进、全部卖出，风险太大，容易高位站岗和踏空。",
    ],
  },
  {
    id: "make-t",
    label: "做T降成本",
    icon: ArrowDownUp,
    items: [
      "做T的精髓：核心是保留60-70%底仓，防止踏空，余下30-40%做小波段套利。",
      "做T目标：降低持仓成本，不是为了赚差价。",
      "做T节点设置：在震荡区间的低点买入、高点卖出（如Meta：500以内买，570以上卖）。",
      "做T风险：如果没留底仓，容易卖飞了，后悔没法补回来。",
      "做T只是在有把握的情况下才做。做T需要一定的技术水平，但确实是降低成本、增加收益的好方法。",
      "金字塔加仓法配合做T，既能摊低成本，又能有效管控仓位和资金，是美股下跌时抄底正股的最佳应对方式。",
    ],
  },
  {
    id: "negative-cost",
    label: "负成本的本质",
    icon: BookOpen,
    items: [
      "做低成本/负成本，本质上还是利用现金流滚出资产（优质公司的股权），这是内核。",
      "英伟达做负成本后，资金转去做台积电和Meta，把这两个也都做成了低成本。",
      "长此以往，持有的负成本优质个股会越来越多。",
      "成本越低，持仓越安全，持有越久，收益越大。",
      "负成本的终极状态：本金全部收回，余下持仓全是利润，随便跌也不怕。",
      "做负成本不是为了卖飞，而是为了拿得更住、拿得更久。",
      "每个人要结合自己的情况——我只赚确定性强的钱，所以不断做负成本是适合我自身的情况。",
    ],
  },
  {
    id: "buy-sell-nodes",
    label: "买卖节点设置",
    icon: Clock,
    items: [
      "节点要事先设置好，不要临场决策（情绪干扰大）。",
      "期望值设定好，达到预期值就操作——跌到预期分批买入，涨到预期分批卖出。",
      "买入节点以基本面判断为基础，技术面辅助。卖出节点以成本管控目标为基础（卖到负成本为止）。",
      "担心买入节点买高了？重点是先入局，然后再逢低买入去摊低成本。等而不入局，很难等来最佳节点。",
      "基本面变化时，节点作废，重新评估。",
      "买入案例：英伟达130以下开始 129→125→120→110→100；台积电先145，大跌时125再买。",
      "卖出案例：Meta 665→675→700→720；博通240和255触发后负成本，不再卖出。",
    ],
  },
  {
    id: "market-sentiment",
    label: "市场情绪判断",
    icon: BarChart3,
    items: [
      "极度恐慌（VIX 飙升，基本面完好）→ 核心仓位加仓，「黄金坑」布局。",
      "悲观（跌幅 15-20%）→ 金字塔分批建仓，第一批入场。",
      "中性（震荡区间）→ 持仓不动，做 T 降成本，等待信号。",
      "乐观（连续上涨）→ 减少买入，计划止盈节点。",
      "极度贪婪（FOMO 蔓延）→ 倒金字塔减仓，最少保留6-7成底仓。",
      "情绪性下跌（宏观事件驱动，基本面完好）→ 买入机会。典型案例：2024年8月日本股灾、2025年4月关税危机。",
      "基本面下跌（业绩下修、竞争恶化）→ 停止加仓，重新评估。",
      "不恐慌，震荡期总有机会上车；不贪婪，钱是赚不完的，要学会止盈。",
    ],
  },
  {
    id: "macro",
    label: "宏观判断框架",
    icon: Landmark,
    items: [
      "① 美联储利率方向（加息/降息/停止加息）→ 决定流动性。",
      "② 通胀数据（PCE、CPI）→ 决定美联储行动空间。",
      "③ 非农就业数据 → 判断经济软硬着陆。",
      "④ 美债收益率（10 年期）→ 与科技股估值负相关。",
      "⑤ 汇率（美元指数、人民币/美元）→ 影响资金流向。",
      "⑥ 政策风险（关税、地缘、科技监管）→ 情绪性冲击，通常是买点。",
      "美股熊市平均下跌天数只有 115 天，然后迅速修复。",
      "纳指大跌超30%只有4次：2000互联网泡沫、2008金融危机、2020新冠、2022大熊市。",
      "类比房产，美股是市区核心地段的改善和豪宅，配套更成熟，流动性更强。",
    ],
  },
  {
    id: "core-stocks",
    label: "核心持仓个股",
    icon: LineChart,
    items: [
      "英伟达（NVDA）：第一重仓，超10倍收益，AI算力护城河。PE约36，还在高速成长。175之前不考虑再卖出。",
      "台积电（TSM）：高端芯片制造唯一性，护城河太深了。越跌越买，目标做成负成本。",
      "META：操作最精准，多轮做T降成本，4月震荡500以内买、570以上卖，成就了低成本。",
      "谷歌（GOOG）：巨头调整中，给更多耐心，会好起来的。逢跌买入，做负成本进行中。",
      "亚马逊（AMZN）：长期持续成长的典型股，可以高看一眼。",
      "博通（AVGO）：240和255卖出节点触发后负成本（-27），不再卖出，长期持有。",
      "特斯拉（TSLA）：七巨头中最妖的，市场情绪助推最明显。负成本，控制仓位3.5%以内。",
      "腾讯：港股核心持仓，大几万股，负成本阶段。从远离中概股到专注「第一兼唯一」龙头。",
    ],
  },
  {
    id: "options-warning",
    label: "期权与杠杆警示",
    icon: AlertTriangle,
    items: [
      "期权不适合普通散户，对于新手：坚决不碰。",
      "99% 的散户不需要交易期权。玩期权的最好结果也就是娱乐了，99%的人最终一定会亏损。",
      "护仓空单：仅用于保护超大仓位的核心持仓（如英伟达30%+仓位），属于保险成本而非投机。",
      "做空要具备方向+时机+运气的完美结合，否则极易亏损。",
    ],
  },
  {
    id: "stop-loss",
    label: "止损纪律",
    icon: ShieldCheck,
    items: [
      "止损重要，止盈更重要。很多人在浮盈面前会失控，最终浮盈变浮亏。",
      "吃亏不要吃两遍，犯一次错可以，但不要在同一个坑里栽两次。",
      "情绪性杀跌（基本面完好）→ 不止损，等反弹，反而加仓。",
      "基本面逻辑根本破坏（竞争颠覆/业务崩塌）→ 认错，清仓，为认知买单。",
      "越跌越补仍不见底（逻辑持续变差）→ 停止加仓，考虑减仓离场。",
      "在「粪坑里找豆子」（趋势向下的板块）→ 不碰，不因为便宜就买。",
      "要识别「趋势性下跌」与「情绪性下跌」的区别。",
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
  "FOMO情绪下，人人赶着上车去追高。",
  "真正让你优于常人的，不是频繁出手争取小机会，而是耐心、慎重地对待重大机会。",
  "能说服一个人的，从来不是道理，而是南墙；能点醒一个人的，从来不是说教，而是磨难。",
  "世上最痛苦的，不是没有发过财，而是发过财后又跌落谷底。",
  "不要让自己陷入被动的境地，逢高减仓，做低成本，撑大空间。",
  "投资的首要前提是保值/风险控制，其次才是增值/回报率。",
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
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();

  // Filter categories: keep a category if its label or any item matches
  const filteredCategories = q
    ? CATEGORIES.map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => item.toLowerCase().includes(q)),
      })).filter((cat) => cat.label.toLowerCase().includes(q) || cat.items.length > 0)
    : CATEGORIES;

  // If label matched but no items, show all items for that category
  const displayCategories = q
    ? filteredCategories.map((cat) => ({
        ...cat,
        items: cat.items.length > 0 ? cat.items : CATEGORIES.find((c) => c.id === cat.id)!.items,
      }))
    : filteredCategories;

  const filteredQuotes = q
    ? CLASSIC_QUOTES.filter((quote) => quote.toLowerCase().includes(q))
    : CLASSIC_QUOTES;

  const hasResults = displayCategories.length > 0 || filteredQuotes.length > 0;

  // Auto-open matched accordion items when searching
  const openValues = q ? displayCategories.map((c) => c.id) : undefined;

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

        {/* Search box */}
        <div className="px-3 py-3 border-b border-border flex-shrink-0">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索投资原则和语录…"
              className="h-8 pl-8 pr-8 text-xs bg-secondary border-border placeholder:text-muted-foreground"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Conversations */}
        {user && !q && (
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

        {/* No results */}
        {q && !hasResults && (
          <div className="px-4 py-8 text-center">
            <p className="text-xs text-muted-foreground">没有找到匹配「{search}」的内容</p>
          </div>
        )}

        {/* Categorized Principles - Accordion */}
        {displayCategories.length > 0 && (
          <div className="px-3 pt-3">
            <p className="text-sm font-display font-semibold text-primary mb-2 px-1">
              核心投资体系
              <span className="text-[10px] text-muted-foreground font-normal ml-1">基于312篇原创文章</span>
              {q && <span className="text-[10px] text-muted-foreground font-normal ml-2">({displayCategories.length} 个分类)</span>}
            </p>
            <Accordion
              type="multiple"
              className="space-y-0.5"
              {...(openValues ? { value: openValues } : {})}
            >
              {displayCategories.map((cat) => (
                <AccordionItem key={cat.id} value={cat.id} className="border-b-0">
                  <AccordionTrigger className="py-2 px-2 rounded-lg hover:bg-secondary hover:no-underline text-xs font-medium text-foreground [&[data-state=open]]:text-primary">
                    <div className="flex items-center gap-2">
                      <cat.icon className="w-3.5 h-3.5 text-primary/70 flex-shrink-0" />
                      <span>{cat.label}</span>
                      <span className="text-[10px] text-muted-foreground font-normal">({cat.items.length})</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-1 pt-0">
                    <ul className="space-y-1.5 pl-2">
                      {cat.items.map((item, idx) => (
                        <li key={idx} className="text-[11px] text-muted-foreground leading-relaxed pl-4 border-l border-primary/20">
                          {q ? highlightMatch(item, q) : item}
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        )}

        {/* Classic Quotes */}
        {filteredQuotes.length > 0 && (
          <div className="px-3 pt-4 pb-6">
            <p className="text-sm font-display font-semibold text-primary mb-3 px-1">
              经典语录
              {q && <span className="text-[10px] text-muted-foreground font-normal ml-2">({filteredQuotes.length} 条)</span>}
            </p>
            <div className="space-y-2">
              {filteredQuotes.map((quote, i) => (
                <blockquote
                  key={i}
                  className="border-l-2 border-primary/30 pl-3 py-1 text-[11px] text-muted-foreground leading-relaxed"
                >
                  「{q ? highlightMatch(quote, q) : quote}」
                </blockquote>
              ))}
            </div>
          </div>
        )}
      </SidebarContent>
    </Sidebar>
  );
}

/** Highlight matching text segments */
function highlightMatch(text: string, query: string): React.ReactNode {
  const lower = text.toLowerCase();
  const idx = lower.indexOf(query);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span className="text-primary font-medium bg-primary/10 rounded px-0.5">{text.slice(idx, idx + query.length)}</span>
      {text.slice(idx + query.length)}
    </>
  );
}
