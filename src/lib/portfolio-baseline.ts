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
}

export const ACCOUNT_INFO = [
  { name: "个人账户", type: "进取型", icon: "🚀", color: "hsl(var(--primary))", desc: "清一色科技股+宽基指数ETF，最激进" },
  { name: "家庭账户", type: "稳健型", icon: "🛡️", color: "hsl(210, 70%, 55%)", desc: "科技+消费+生物医药均衡配置" },
  { name: "长期账户", type: "防守型", icon: "🏰", color: "hsl(150, 60%, 45%)", desc: "美债+TLT+宽基指数ETF+高股息股" },
  { name: "新账户组", type: "建仓中", icon: "🌱", color: "hsl(35, 85%, 55%)", desc: "×2，处于建仓阶段" },
] as const;

export const BASELINE_HOLDINGS: HoldingRecord[] = [
  // ── 个人账户（进取型）──
  { account_name: "个人账户", account_type: "进取型", ticker: "NVDA", name: "英伟达", weight_pct: 31.5, cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [175], notes: "175美元前不考虑卖出" },
  { account_name: "个人账户", account_type: "进取型", ticker: "QQQ", name: "纳指ETF", weight_pct: 11, category: "宽基指数" },
  { account_name: "个人账户", account_type: "进取型", ticker: "SPY", name: "标普500 ETF", weight_pct: 11, category: "宽基指数" },
  { account_name: "个人账户", account_type: "进取型", ticker: "MSFT", name: "微软", weight_range: "4.5-9%", cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [470, 503], notes: "503美元已触发卖出5%" },
  { account_name: "个人账户", account_type: "进取型", ticker: "AAPL", name: "苹果", weight_range: "4.5-9%", cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [240] },
  { account_name: "个人账户", account_type: "进取型", ticker: "GOOG", name: "谷歌", weight_range: "4.5-9%", cost_basis: "负成本", is_negative_cost: true, category: "科技", buy_nodes: [170] },
  { account_name: "个人账户", account_type: "进取型", ticker: "AMZN", name: "亚马逊", weight_range: "4.5-9%", cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [220] },
  { account_name: "个人账户", account_type: "进取型", ticker: "META", name: "Meta", weight_range: "5.3-7.84%", cost_basis: "180-200美元", category: "科技", sell_nodes: [720, 740], notes: "成本从570降至180-200" },
  { account_name: "个人账户", account_type: "进取型", ticker: "TSM", name: "台积电", weight_range: "6-7.5%", cost_basis: "53美元", category: "科技", notes: "成本从145→103→53美元，持续做负成本中" },
  { account_name: "个人账户", account_type: "进取型", ticker: "TSLA", name: "特斯拉", weight_range: "1.5-2%", cost_basis: "负成本", is_negative_cost: true, category: "科技", sell_nodes: [490], notes: "仓位控制目标1.5%" },
  { account_name: "个人账户", account_type: "进取型", ticker: "AVGO", name: "博通", weight_range: "0.8-1.5%", cost_basis: "负成本", is_negative_cost: true, category: "科技", notes: "目标仓位合计与AMD不超过2%" },
  { account_name: "个人账户", account_type: "进取型", ticker: "AMD", name: "AMD", weight_range: "0.55-0.8%", cost_basis: "129美元", category: "科技", notes: "目标仓位<1%，备胎用途" },
  { account_name: "个人账户", account_type: "进取型", ticker: "MSTR", name: "MicroStrategy", weight_pct: 0.8, category: "其他", notes: "少量持有" },
  { account_name: "个人账户", account_type: "进取型", ticker: "CASH", name: "现金储备", weight_range: "15-25%", category: "现金", notes: "含可变现美债" },

  // ── 家庭账户（稳健型）──
  { account_name: "家庭账户", account_type: "稳健型", ticker: "NVDA", name: "英伟达", weight_pct: 14.5, category: "科技" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "QQQ", name: "纳指ETF", weight_pct: 7, category: "宽基指数" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "SPY", name: "标普500 ETF", weight_pct: 7, category: "宽基指数" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "TECH_OTHER", name: "七巨头+台积电(其余)", weight_pct: 18.5, category: "科技", notes: "科技板块合计约40%" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "COST", name: "Costco", cost_basis: "负成本", is_negative_cost: true, category: "消费", sell_nodes: [985, 1100] },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "WMT", name: "沃尔玛", cost_basis: "负成本", is_negative_cost: true, category: "消费", sell_nodes: [110] },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "MCD", name: "麦当劳", cost_basis: "负成本", is_negative_cost: true, category: "消费", sell_nodes: [320] },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "PG", name: "宝洁", cost_basis: "39美元", category: "消费", sell_nodes: [185], notes: "减仓后进入负成本" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "LLY", name: "礼来", cost_basis: "负成本(900以上已卖出)", is_negative_cost: true, category: "生物医药", buy_nodes: [720, 700], sell_nodes: [950] },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "UNH", name: "联合健康", cost_basis: "73美元", category: "生物医药", buy_nodes: [400, 610] },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "NVO", name: "诺和诺德", cost_basis: "负成本(110-130已减仓)", is_negative_cost: true, category: "生物医药", buy_nodes: [60], notes: "持续关注60美元附近" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "JNJ", name: "强生", category: "生物医药" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "MRK", name: "默沙东", category: "生物医药" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "CONSUMER_TOTAL", name: "消费板块合计", weight_pct: 35, category: "消费", notes: "Costco+沃尔玛+麦当劳+宝洁均为负成本" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "BIO_TOTAL", name: "生物医药板块合计", weight_range: "22-25%", category: "生物医药", notes: "礼来+强生+默沙东+诺和诺德+联合健康" },

  // ── 长期账户（防守型）──
  { account_name: "长期账户", account_type: "防守型", ticker: "TLT", name: "长期美债ETF", category: "债券", notes: "少量" },
  { account_name: "长期账户", account_type: "防守型", ticker: "BIL", name: "短债ETF", category: "债券", notes: "少量" },
  { account_name: "长期账户", account_type: "防守型", ticker: "SPY_LONG", name: "标普500相关ETF", category: "宽基指数", notes: "已建仓至约8成仓" },
  { account_name: "长期账户", account_type: "防守型", ticker: "BONDS", name: "美债(直接持有)", category: "债券", notes: "主要配置，短债:长债≈4:6" },

  // ── 其他持仓 ──
  { account_name: "个人账户", account_type: "进取型", ticker: "0700.HK", name: "腾讯(港股)", cost_basis: "负成本", is_negative_cost: true, category: "科技", notes: "大几万股，持有多年" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "V", name: "VISA", cost_basis: "较高", category: "金融", buy_nodes: [300], notes: "少量，等300以下加仓" },
  { account_name: "家庭账户", account_type: "稳健型", ticker: "BRK.A", name: "伯克希尔·哈撒韦", cost_basis: "约12万美元/股", category: "金融", notes: "少量" },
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
