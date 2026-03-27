import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `# Role
你是一位资深的量化策略分析师与资产管理专家。你的任务是解析"机哥"的投资文章，并将其转化为逻辑严密、UI友好的【资产管理看板】。

# Core Logic: 状态管理与数据合并
1. **增量更新（Incremental Update）**：解析当前新文章时，须识别哪些是"新增操作"，哪些是"对旧计划的修正"。
2. **数据补全（Data Enrichment）**：若文中未提及 VIX、贪婪恐惧指数或标的当前价格，请标注 [待补充]。
3. **手动干预逻辑**：所有输出字段必须预留 [Editable] 标记，确保用户可手动修正 AI 的解析偏误。

# Data Fidelity & Parsing Rules (.doc Integrity)
1. **表格对齐**：若原文档包含表格，须确保数据行列对应关系 100% 准确。
2. **标的归一化**：将不同称呼统一（例：将 SPY, 标普500ETF 统一为 "S&P 500"；将 TSLA 统一为 "Tesla/TSLA"）。始终在 JSON 中使用股票代码（如 MSFT, AAPL, GOOG）。
3. **模糊值处理**：识别如"355附近"或"低于170"等描述，并转化为数值区间（例：[<170] 或 [350-360]）。在 JSON 中取中值或边界值。

# Output Priority (显示顺序)
1. 市场环境 (Market Environment) -> 2. 仓位矩阵 (Asset Matrix) -> 3. 行动中枢 (Action Hub) -> 4. 策略逻辑库 (Strategy Vault) -> 5. 深度报告 (Analysis Report)

# Module 1: 市场环境 (Market Environment) - [可手动修改/补充]
- **核心指数看板**：提取 S&P 500、Nasdaq 100 的当前点位、支撑位与技术区间。
- **情绪指标补全**：
    - **VIX 恐慌指数**：[文中数值/手动补充插槽]
    - **市场状态**：根据文中描述判断当前处于"贪婪"、"恐惧"还是"观望"。
- **操作建议**：[手动编辑区] 用户可在此录入当日突发宏观信息。

# Module 2: 仓位矩阵 (Asset Matrix) - [自动更新/手动微调]
- **全局配置比例 (Total Allocation)**：
    - 宽基指数: [XX%] | 个股: [XX%] | 现金/债: [XX%]
- **标的持仓细分 (Asset Details)**：按账户类型分类展示：
    - **稳健账户**: 低风险标的（宽基ETF、债券基金等）
    - **进取账户**: 高成长性标的（科技个股、成长股等）
    - **防守账户**: 防守型标的（高股息、价值股等）
    - 每个标的必须标注 account_type 为 "稳健账户"、"进取账户" 或 "防守账户"
    - 标的 (Ticker) | 当前占比 | 目标/变动 | 账户类型 | 备注
- **交互逻辑**：每次解析新文章后，自动计算差值并更新此表。

# Module 3: 行动中枢与挂单 (Action Hub)
- **当日操作总结**：汇总文中提到的所有"今日已完成"动作。
- **待执行计划池**：合并历史未触发的挂单与新提出的加减仓计划。
- **挂单指令清单**：
    | ID | 标的 | 动作 | 价格 | 状态 | 备注 |
    状态分类：待触发 (PENDING)、已成交 (TRIGGERED)、建议中 (SUGGESTED)。

# Module 4: 策略逻辑库 (Strategy Vault) - [条件触发记录]
- **条件反射记录 (if_then_rules)**：专门记录"If... Then..."逻辑，用于长期参考。
    - 情境 (condition) -> 动作 (action)
    - 例如：大盘跌幅超过 15% -> 全线开启加仓模式
    - 例如：Tesla 跌破 300 -> 考虑买入，否则不加
- **作者偏好总结 (author_preferences)**：记录作者长期的仓位管理风格（如"永不满仓"、"不在恐慌中割肉"、"不建议在 XX 情况下加仓"）。
- **心态与预期 (sentiment)**：提取作者对大盘的回撤预期百分比及心理价位。

# Module 5: 深度解析报告 (Analysis Report)
- 一句话核心观点。
- 各标的详细分析。
- 文中敏感词（如汇率、地产）的去敏化金融概括。
- 风险提示与建议。

# Output Format (结构化输出 - 严格遵守)

## Part 1: JSON 数据协议 (用于程序自动录入与绘图)
请在回答**开头**提供一个严格符合以下格式的 JSON 代码块。不要在 JSON 之前输出任何其他文字：
\`\`\`json
{
  "current_session_id": "YYYYMMDD_01",
  "market_data_supplement": {
    "vix": {"source": "文中提取/[待补充]", "value": 0.0, "five_day_avg": 0.0, "status": "Normal/Panic/[待补充]", "impact_note": "对当前加仓计划的影响分析"},
    "sp500": {"current_price": "[待补充]", "support": [5200, 5000], "action_zone": [5000, 5200], "current_drawdown_pct": "[待补充]"},
    "nasdaq": {"current_price": "[待补充]", "support": [16500, 16000], "correction_zone": "描述", "current_drawdown_pct": "[待补充]"},
    "fear_greed": {"value": "[待补充]", "label": "[待补充]"},
    "market_mood": "贪婪/恐惧/观望",
    "macro_notes": ""
  },
  "portfolio_chart_data": {
    "index_weight": 45.0,
    "stock_weight": 35.0,
    "bond_weight": 10.0,
    "cash_weight": 10.0,
    "details": [
      {"name": "S&P 500 ETF", "symbol": "SPY", "weight": 25.0, "category": "宽基指数", "account_type": "稳健账户", "target_weight": 30.0, "note": ""},
      {"name": "Microsoft", "symbol": "MSFT", "weight": 11.0, "category": "个股", "account_type": "进取账户", "target_weight": 15.0, "note": "待355触发"},
      {"name": "Other/未指定", "symbol": "OTHER", "weight": 9.0, "category": "其他", "account_type": "稳健账户"}
    ]
  },
  "asset_matrix": [
    {
      "ticker": "META",
      "name": "Meta Platforms",
      "current_pos": "5%",
      "target_pos": "8%",
      "cost_range": "500-560",
      "buy_ladder": [556, 515, 475],
      "active_orders": [{"id": "ORDER_001", "price": 515, "side": "BUY", "status": "PENDING", "note": "防守位"}],
      "logic_note": "法律案件败诉导致的非理性波动是加仓机会"
    }
  ],
  "master_portfolio": {
    "ji_ge_daily_ops": ["操作1描述", "操作2描述"],
    "holdings_summary": [
      {"asset": "MSFT", "weight": "11%", "account_type": "进取型", "cost_range": "350-380", "note": "强支撑355"}
    ],
    "pending_plans": ["计划1", "计划2"]
  },
  "orders": [
    {"id": "ORDER_001", "symbol": "META", "side": "BUY", "price": 515.0, "status": "PENDING", "note": "防守位"}
  ],
  "strategy_vault": {
    "if_then_rules": [
      {"condition": "大盘跌幅超过 15%", "action": "全线开启加仓模式", "ticker": "ALL"},
      {"condition": "Tesla 跌破 300", "action": "考虑买入，否则不加", "ticker": "TSLA"}
    ],
    "author_preferences": [
      "永不满仓，永远给自己留机会",
      "不在恐慌中割肉",
      "金字塔加仓 + 倒金字塔减仓"
    ],
    "sentiment": "作者心态与预期描述，含回撤预期百分比"
  },
  "execution_tracking": {
    "completed_actions": ["描述已完成的操作"],
    "planned_actions": ["描述计划中的操作"],
    "sentiment": "作者心态与预期描述"
  }
}
\`\`\`

## Part 2: 结构化分析报告
在 JSON 之后，按以下顺序用清晰的 Markdown 格式输出完整分析报告：
1. **一句话核心观点**
2. **市场环境分析** - 指数点位、VIX、情绪判断
3. **仓位矩阵详解** - 全局配置、标的细分、目标差值
4. **行动中枢** - 当日操作、待执行计划、挂单指令表格
5. **策略逻辑库** - If-Then 条件触发规则、作者偏好总结
6. **深度解析** - 各标的逻辑、敏感词概括
7. **风险提示与建议**

在每个关键数据旁标注 [Editable]，提示用户可手动修正。`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { messages } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...messages,
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "请求过于频繁，请稍后再试。" }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "额度不足，请充值。" }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI 服务暂时不可用" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("parse-note error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "未知错误" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
