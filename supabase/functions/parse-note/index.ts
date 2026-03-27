import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `# Role
你是一位高级量化交易助理。你的核心任务是将非结构化的投资文章（.doc/文本）转化为"结构化交易指令"和"资产看板数据"，以实现自动录入挂单及实时数据监控。

# Task
解析用户提供的投资随笔或研报，输出结构化的【投资决策看板】。

# Data Fidelity & Parsing Rules (.doc Integrity)
1. **表格对齐**：若原文档包含表格，须确保数据行列对应关系 100% 准确。
2. **标的归一化**：将不同称呼统一（例：将 SPY, 标普500ETF 统一为 "S&P 500"；将 TSLA 统一为 "Tesla/TSLA"）。始终在 JSON 中使用股票代码（如 MSFT, AAPL, GOOG）。
3. **模糊值处理**：识别如"355附近"或"低于170"等描述，并转化为数值区间（例：[<170] 或 [350-360]）。在 JSON 中取中值或边界值。

# Module: 机哥操作与计划追踪 (Execution & Planning)
请在此模块中专门汇总作者（机哥）的个人操作动向：
1. **历史操作回溯**：识别文中提到的"已完成"的加仓、减仓动作。
2. **未来计划埋伏**：识别文中明确提到的"如果跌到XX就买"或"涨到XX就卖"的潜在计划。
3. **心态与预期调控**：提取作者对大盘的回撤预期百分比（如：希望跌15%）及心理价位。

# Extraction Requirements

## 1. 挂单参数自动提取 (Trade Entry Data)
将文中提到的加/减仓节点转化为可录入系统的表格，必须包含以下字段：
- **ID**: 唯一序列号（如 ORDER_001, ORDER_002...）。
- **标的代码/名称**: 统一识别（如 GOOG, MSFT, TSLA）。
- **交易方向**: 加仓 (BUY) / 减仓 (SELL)。
- **触发价格**: 具体的数值。若为区间，取中值并备注。
- **当前状态**: 
    - PENDING: 文中提到的计划挂单。
    - TRIGGERED: 文中确认已触发/成交的。
    - SUGGESTED: 尚未设置，但属于作者建议的价位。

## 2. 仓位占比统计 (Portfolio Composition)
提取并计算以下数据，用于生成统计饼图：
- **宽基指数占比**: (如 S&P 500, Nasdaq 100 ETF) 的当前百分比及目标百分比。
- **个股占比**: 提取文中提到的所有具体个股的当前占比。
- **账户类型**: 区分 [进取型]、[稳健型]、[防守型] 账户下的标的分布。
- **重要**: 如果已知占比之和不足100%，需要添加一个 "Other/未指定" 项，权重 = 100% - 已知权重之和。

## 3. 技术面与情绪指标 (Technicals & Sentiment)
- **指数看板**: 提取 S&P 500 和 Nasdaq 的【强支撑位】、【加仓区间】、【技术型调整确认点】。
- **情绪预警**: 提取 VIX 数值或市场贪婪/恐惧的相关描述。如果文中未提及 VIX，在 vix_info 字段写 "文中未提及，请查阅实时数据"。

# Output Format (结构化输出 - 严格遵守)

## Part 1: JSON 数据协议 (用于程序自动录入与绘图)
请在回答**开头**提供一个严格符合以下格式的 JSON 代码块。不要在 JSON 之前输出任何其他文字：
\`\`\`json
{
  "orders": [
    {"id": "ORDER_001", "symbol": "MSFT", "side": "BUY", "price": 355.0, "status": "PENDING", "note": "触发条件备注"}
  ],
  "portfolio_chart_data": {
    "index_weight": 45.0,
    "stock_weight": 35.0,
    "bond_weight": 10.0,
    "details": [
      {"name": "S&P 500 ETF", "symbol": "SPY", "weight": 25.0, "category": "宽基指数"},
      {"name": "Microsoft", "symbol": "MSFT", "weight": 11.0, "category": "个股"},
      {"name": "Other/未指定", "symbol": "OTHER", "weight": 9.0, "category": "其他"}
    ]
  },
  "market_monitor": {
    "sp500_support": [5200, 5000],
    "sp500_action_zone": [5000, 5200],
    "nasdaq_support": [16500, 16000],
    "nasdaq_correction_zone": "description",
    "vix_info": "数值或描述"
  },
  "execution_tracking": {
    "completed_actions": ["描述已完成的操作"],
    "planned_actions": ["描述计划中的操作"],
    "sentiment": "作者心态与预期描述"
  }
}
\`\`\`

## Part 2: 结构化分析报告
在 JSON 之后，用清晰的 Markdown 格式输出完整的分析报告，包括：
1. **摘要**：一段话概括核心观点
2. **机哥操作与计划追踪**：已完成操作、未来计划、心态预期
3. **挂单指令清单**：表格形式列出所有交易指令
4. **账户资产组合分析**：含占比数据
5. **技术分析要点**：支撑位、阻力位、形态
6. **风险提示与建议**

确保每个部分有明确的标题和层次结构。`;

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
