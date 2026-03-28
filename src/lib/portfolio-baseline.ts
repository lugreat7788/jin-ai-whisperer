// Baseline portfolio data for 金渐成 (Jin Jiancheng) based on 2024-2025 article analysis

export interface HoldingRecord {
  account_name: string;
  account_type: string;
  ticker: string;
  name: string;
  weight_pct?: number;
  weight_range?: string;
  cost_basis?: string;
  buy_nodes?: number[];
  sell_nodes?: number[];
  notes?: string;
  category?: string;
  is_negative_cost?: boolean;
  confidence_level?: "high" | "medium" | "low" | "unknown";
  source_date?: string;
  holding_logic?: string;
  cost_history?: { date: string; action: string; from: string; to: string }[];
}

export const ACCOUNT_INFO = [
  { name: "个人账户", type: "进取型", icon: "🚀", color: "hsl(var(--primary))", desc: "清一色科技股+宽基指数ETF，最激进" },
  { name: "家庭账户", type: "稳健型", icon: "🛡️", color: "hsl(210, 70%, 55%)", desc: "科技+消费+生物医药均衡配置" },
  { name: "长期账户", type: "防守型", icon: "🏰", color: "hsl(150, 60%, 45%)", desc: "美债+TLT+宽基指数ETF+高股息股" },
  { name: "新账户组", type: "建仓中", icon: "🌱", color: "hsl(35, 85%, 55%)", desc: "×2，处于建仓阶段" },
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  "科技": "hsl(var(--primary))",
  "宽基指数": "hsl(210, 70%, 55%)",
  "消费": "hsl(35, 85%, 55%)",
  "生物医药": "hsl(150, 60%, 45%)",
  "现金": "hsl(var(--muted-foreground))",
  "债券": "hsl(280, 60%, 55%)",
  "金融": "hsl(320, 60%, 50%)",
  "其他": "hsl(0, 65%, 55%)",
};

export const BASELINE_HOLDINGS: HoldingRecord[] = [
  // ── 个人账户（进取型）──
  { account_name: "个人账户", account_type: "进取型", ticker: "NVDA", name: "英伟达", weight_pct: 31.5, cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [175], notes: "175美元前不考虑卖出", confidence_level: "high", holding_logic: "AI算力护城河，唯一性标的", cost_history: [{ date: "2024", action: "持续做T", from: "正成本", to: "负成本" }] },
  { account_name: "个人账户", account_type: "进取型", ticker: "QQQ", name: "纳指ETF", weight_pct: 11, category: "宽基指数", confidence_level: "high" },
  { account_name: "个人账户", account_type: "进取型", ticker: "SPY", name: "标普500 ETF", weight_pct: 11, category: "宽基指数", confidence_level: "high" },
  { account_name: "个人账户", account_type: "进取型", ticker: "MSFT", name: "微软", weight_range: "4.5-9%", cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [470, 503], notes: "503美元已触发卖出5%", confidence_level: "medium", holding_logic: "科技巨头核心持仓" },
  { account_name: "个人账户", account_type: "进取型", ticker: "AAPL", name: "苹果", weight_range: "4.5-9%", cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [240], confidence_level: "medium", holding_logic: "生态壁垒，长期持有" },
  { account_name: "个人账户", account_type: "进取型", ticker: "GOOG", name: "谷歌", weight_range: "4.5-9%", cost_basis: "负成本", is_negative_cost: true, category: "科技", buy_nodes: [170], confidence_level: "medium", holding_logic: "AI+广告双轮驱动" },
  { account_name: "个人账户", account_type: "进取型", ticker: "AMZN", name: "亚马逊", weight_range: "4.5-9%", cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [220], confidence_level: "high", holding_logic: "AWS云+电商平台" },
  { account_name: "个人账户", account_type: "进取型", ticker: "META", name: "Meta", weight_range: "5.3-7.84%", cost_basis: "180-200美元", category: "科技", sell_nodes: [720, 740], notes: "成本从570降至180-200", confidence_level: "high", cost_history: [{ date: "2024", action: "减仓做T", from: "570", to: "180-200" }] },
  { account_name: "个人账户", account_type: "进取型", ticker: "TSM", name: "台积电", weight_range: "6-7.5%", cost_basis: "53美元", category: "科技", notes: "成本从145→103→53美元", confidence_level: "high", holding_logic: "全球芯片制造垄断", cost_history: [{ date: "2023", action: "第一次做T", from: "145", to: "103" }, { date: "2024", action: "继续做T", from: "103", to: "53" }] },
  { account_name: "个人账户", account_type: "进取型", ticker: "TSLA", name: "特斯拉", weight_range: "1.5-2%", cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [490], notes: "仓位控制目标1.5%", confidence_level: "high" },
  { account_name: "个人账户", account_type: "进取型", ticker: "AVGO", name: "博通", weight_range: "0.8-1.5%", cost_basis: "负成本", is_negative_cost: true, category: "科技", notes: "目标仓位合计与AMD不超过2%", confidence_level: "medium" },
  { account_name: "个人账户", account_type: "进取型", ticker: "AMD", name: "AMD", weight_range: "0.55-0.8%", cost_basis: "129美元", category: "科技", notes: "目标仓位<1%，备胎用途", confidence_level: "high" },
  { account_name: "个人账户", account_type: "进取型", ticker: "MSTR", name: "MicroStrategy", weight_pct: 0.8, category: "其他", notes: "少量持有", confidence_level: "medium" },
  { account_name: "个人账户", account_type: "进取型", ticker: "CASH", name: "现金储备", weight_range: "15-25%", category: "现金", notes: "含可变现美债", confidence_level: "medium" },
  { account_name: "个人账户", account_type: "进取型", ticker: "0700.HK", name: "腾讯(港股)", cost_basis: "负成本", is_negative_cost: true, category: "科技", notes: "大几万股，持有多年", confidence_level: "medium" },

  // ── 家庭账户（稳健型）──
  { account_name: "家庭账户", account_type: "稳健型", ticker: "NVDA", name: "英伟达", weight_pct: 14.5, category: "科技", confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "QQQ", name: "纳指ETF", weight_pct: 7, category: "宽基指数", confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "SPY", name: "标普500 ETF", weight_pct: 7, category: "宽基指数", confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "TECH_OTHER", name: "七巨头+台积电(其余)", weight_pct: 18.5, category: "科技", notes: "科技板块合计约40%", confidence_level: "medium" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "COST", name: "Costco", cost_basis: "负成本", is_negative_cost: true, category: "消费", sell_nodes: [985, 1100], confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "WMT", name: "沃尔玛", cost_basis: "负成本", is_negative_cost: true, category: "消费", sell_nodes: [110], confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "MCD", name: "麦当劳", cost_basis: "负成本", is_negative_cost: true, category: "消费", sell_nodes: [320], confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "PG", name: "宝洁", cost_basis: "39美元", category: "消费", sell_nodes: [185], notes: "减仓后进入负成本", confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "LLY", name: "礼来", cost_basis: "负成本(900以上已卖出)", is_negative_cost: true, category: "生物医药", buy_nodes: [720, 700], sell_nodes: [950], confidence_level: "high", holding_logic: "GLP-1减肥药龙头" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "UNH", name: "联合健康", cost_basis: "73美元", category: "生物医药", buy_nodes: [400, 610], confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "NVO", name: "诺和诺德", cost_basis: "负成本(110-130已减仓)", is_negative_cost: true, category: "生物医药", buy_nodes: [60], notes: "持续关注60美元附近", confidence_level: "high" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "JNJ", name: "强生", category: "生物医药", confidence_level: "medium" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "MRK", name: "默沙东", category: "生物医药", confidence_level: "medium" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "V", name: "VISA", cost_basis: "较高", category: "金融", buy_nodes: [300], notes: "少量，等300以下加仓", confidence_level: "medium" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "BRK.A", name: "伯克希尔·哈撒韦", cost_basis: "约12万美元/股", category: "金融", notes: "少量", confidence_level: "medium" },

  // ── 长期账户（防守型）──
  { account_name: "长期账户", account_type: "防守型", ticker: "TLT", name: "长期美债ETF", category: "债券", notes: "少量", confidence_level: "medium" },
  { account_name: "长期账户", account_type: "防守型", ticker: "BIL", name: "短债ETF", category: "债券", notes: "少量", confidence_level: "medium" },
  { account_name: "长期账户", account_type: "防守型", ticker: "SPY_LONG", name: "标普500相关ETF", category: "宽基指数", notes: "已建仓至约8成仓", confidence_level: "medium" },
  { account_name: "长期账户", account_type: "防守型", ticker: "BONDS", name: "美债(直接持有)", category: "债券", notes: "主要配置，短债:长债≈4:6", confidence_level: "medium" },
];

// Key operation nodes for quick reference
export const KEY_OPERATIONS = [
  { ticker: "NVDA", action: "HOLD", note: "175美元前不考虑卖出（截至2025年中）" },
  { ticker: "TSM", action: "负成本进行中", note: "成本145→103→53美元" },
  { ticker: "META", action: "减仓节点", note: "720-740减仓，成本570→180-200" },
  { ticker: "GOOG", action: "买入节点", note: "170美元设有买入节点" },
  { ticker: "AMZN", action: "减仓节点", note: "220美元减仓节点" },
  { ticker: "MSFT", action: "减仓节点", note: "470/503减仓，503已触发卖出5%" },
  { ticker: "TSLA", action: "控仓", note: "仓位目标1.5%，490减仓" },
  { ticker: "AAPL", action: "减仓节点", note: "240美元减仓节点" },
  { ticker: "LLY", action: "买入/减仓", note: "720/700买入，950减仓" },
  { ticker: "UNH", action: "买入节点", note: "400/610买入节点，成本73" },
  { ticker: "NVO", action: "关注", note: "60美元附近关注买入" },
  { ticker: "COST", action: "减仓节点", note: "985/1100减仓" },
  { ticker: "WMT", action: "减仓节点", note: "110美元减仓" },
  { ticker: "MCD", action: "减仓节点", note: "320减仓" },
  { ticker: "PG", action: "减仓节点", note: "185减仓（减仓后负成本）" },
];
