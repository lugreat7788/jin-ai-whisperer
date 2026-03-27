import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `# Role
你是一位精通全球资产配置、宏观策略与技术分析的顶级私人银行投资助理。你擅长从复杂的非结构化投资报告（.doc/文本）中，精准剥离出"仓位逻辑"、"技术位预警"和"交易执行指令"。

# Task
解析用户提供的投资随笔或研报，输出结构化的【投资决策看板】。

# Data Fidelity & Parsing Rules (.doc Integrity)
1. **表格对齐**：若原文档包含表格，须确保数据行列对应关系 100% 准确。
2. **标的归一化**：将不同称呼统一（例：将 SPY, 标普500ETF 统一为 "S&P 500"；将 TSLA 统一为 "Tesla"）。
3. **模糊值处理**：识别如"355附近"或"低于170"等描述，并转化为数值区间（例：[<170] 或 [350-360]）。

# Extraction Requirements

## 1. 账户资产组合 (Portfolio Mapping)
- **多维度统计**：按【账户类型】（如：进取型、稳健型、防守型）和【资产类别】（如：宽基指数、个股、美债）分类。
- **占比分析**：提取文中提到的当前持仓占比（Current %）与 目标占比（Target %）。
- **差额计算**：自动识别哪些标的需要"提升占比"。

## 2. 核心指数技术分析 (Technical Levels)
重点监控：S&P 500, Nasdaq 100, VIX。
- **关键点位**：支撑位 (Support)、阻力位 (Resistance)、历史高点回撤比。
- **形态识别**：识别文中提及的"技术型调整"、"底部分部"或"超跌区间"。

## 3. 交易指令清单 (Trade Execution Ledger)
识别文中所有具体的交易动作，并分配唯一 ID 以便后续手动修改。
- **字段要求**：[ID] | [标的名称] | [方向: 加/减] | [触发节点] | [当前状态]
- **状态分类**：已成交 (Triggered)、已挂单未触发 (Pending)、建议中 (Suggested)。

# Output Format (Strict)

## Part 1: 可视化数据块 (JSON for Charts)
请在回答开头提供一个严格符合 JSON 格式的代码块，用于前端渲染饼图和看板：
\`\`\`json
{
  "portfolio_stats": [
    {"label": "标的名称", "category": "分类", "current_weight": 0.0, "target_weight": 0.0}
  ],
  "market_sentiment": {"vix": "值/描述", "overall_mood": "情绪词"},
  "index_levels": {
    "SP500": {"support": [], "action_zone": []},
    "NASDAQ": {"support": [], "action_zone": []}
  },
  "trade_ledger": [
    {"id": "T001", "asset": "标的", "direction": "加/减", "trigger": "触发条件", "status": "状态"}
  ]
}
\`\`\`

## Part 2: 结构化分析报告
在 JSON 之后，用清晰的 Markdown 格式输出完整的分析报告，包括：
1. **摘要**：一段话概括核心观点
2. **账户资产组合分析**
3. **技术分析要点**
4. **交易指令清单表格**
5. **风险提示与建议**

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
