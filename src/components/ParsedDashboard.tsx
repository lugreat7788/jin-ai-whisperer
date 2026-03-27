import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  TrendingUp, TrendingDown, AlertTriangle, BarChart3,
  ListOrdered, Activity, Briefcase, Grid3X3, Globe, Pencil, Check, X,
  Zap, BookOpen, FileText, Layers, Clock,
} from "lucide-react";

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
  "hsl(210, 70%, 55%)",
  "hsl(150, 60%, 45%)",
  "hsl(35, 85%, 55%)",
  "hsl(280, 60%, 55%)",
  "hsl(0, 65%, 55%)",
  "hsl(var(--muted-foreground))",
];

// ── Types ──────────────────────────────────────────────

interface Order {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  price: number;
  status: "PENDING" | "TRIGGERED" | "SUGGESTED";
  note?: string;
}

interface HoldingSummary {
  asset: string;
  weight: string;
  account_type?: string;
  cost_range?: string;
  note?: string;
}

interface AssetMatrixItem {
  ticker: string;
  name?: string;
  current_pos?: string;
  target_pos?: string;
  cost_range?: string;
  buy_ladder?: number[];
  active_orders?: { id: string; price: number; side: string; status: string; note?: string }[];
  logic_note?: string;
}

interface PortfolioDetail {
  name: string;
  symbol?: string;
  weight: number;
  target_weight?: number;
  category?: string;
  note?: string;
}

interface IfThenRule {
  condition: string;
  action: string;
  ticker?: string;
}

interface StrategyVault {
  if_then_rules?: IfThenRule[];
  author_preferences?: string[];
  sentiment?: string;
}

interface ParsedData {
  current_session_id?: string;
  master_portfolio?: {
    ji_ge_daily_ops?: string[];
    holdings_summary?: HoldingSummary[];
    pending_plans?: string[];
  };
  asset_matrix?: AssetMatrixItem[];
  orders?: Order[];
  portfolio_chart_data?: {
    index_weight?: number;
    stock_weight?: number;
    bond_weight?: number;
    cash_weight?: number;
    details?: PortfolioDetail[];
  };
  market_data_supplement?: {
    vix?: { source?: string; value?: number; five_day_avg?: number; status?: string; impact_note?: string };
    sp500?: { current_price?: string; support?: number[]; action_zone?: number[]; current_drawdown_pct?: string };
    nasdaq?: { current_price?: string; support?: number[]; correction_zone?: string; current_drawdown_pct?: string };
    fear_greed?: { value?: string; label?: string };
    market_mood?: string;
    macro_notes?: string;
  };
  market_monitor?: {
    sp500_support?: number | number[];
    sp500_action_zone?: number[] | string;
    nasdaq_support?: number | number[];
    nasdaq_correction_zone?: string;
    vix_info?: string;
  };
  strategy_vault?: StrategyVault;
  execution_tracking?: {
    completed_actions?: string[];
    planned_actions?: string[];
    sentiment?: string;
  };
}

interface Props {
  markdown: string;
  parsedJson: ParsedData | null;
  noteId?: string;
  userId?: string;
}

const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDING: { label: "待触发", variant: "outline" },
  TRIGGERED: { label: "已成交", variant: "default" },
  SUGGESTED: { label: "建议中", variant: "secondary" },
};

const MOOD_ICONS: Record<string, string> = {
  "贪婪": "🟢",
  "恐惧": "🔴",
  "观望": "🟡",
};

// ── Editable Cell ──────────────────────────────────────

function EditableCell({ value, onSave, className = "" }: { value: string; onSave: (v: string) => void; className?: string }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (!editing) {
    return (
      <span className={`group/edit inline-flex items-center gap-1 ${className}`}>
        {value}
        <button onClick={() => { setDraft(value); setEditing(true); }} className="opacity-0 group-hover/edit:opacity-60 hover:!opacity-100 transition-opacity">
          <Pencil className="w-3 h-3" />
        </button>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1">
      <Input value={draft} onChange={(e) => setDraft(e.target.value)} className="h-6 text-xs w-24 px-1" autoFocus />
      <button onClick={() => { onSave(draft); setEditing(false); }} className="text-primary"><Check className="w-3 h-3" /></button>
      <button onClick={() => setEditing(false)} className="text-muted-foreground"><X className="w-3 h-3" /></button>
    </span>
  );
}

// ── Aggregate helpers ──────────────────────────────────

function mergeAssetMatrices(all: AssetMatrixItem[][]): AssetMatrixItem[] {
  const map = new Map<string, AssetMatrixItem>();
  for (const list of all) {
    for (const item of list) {
      const key = item.ticker?.toUpperCase();
      if (!key) continue;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { ...item, ticker: key });
      } else {
        // Merge: latest values win, merge buy_ladder and orders
        map.set(key, {
          ...existing,
          ...item,
          ticker: key,
          buy_ladder: Array.from(new Set([...(existing.buy_ladder || []), ...(item.buy_ladder || [])])).sort((a, b) => b - a),
          active_orders: [...(existing.active_orders || []), ...(item.active_orders || [])],
          logic_note: item.logic_note || existing.logic_note,
        });
      }
    }
  }
  return Array.from(map.values());
}

function mergeStrategyVaults(all: StrategyVault[]): StrategyVault {
  const rulesMap = new Map<string, IfThenRule>();
  const prefsSet = new Set<string>();
  const sentiments: string[] = [];

  for (const sv of all) {
    for (const rule of sv.if_then_rules || []) {
      const key = `${rule.condition}|||${rule.action}`;
      if (!rulesMap.has(key)) rulesMap.set(key, rule);
    }
    for (const pref of sv.author_preferences || []) {
      prefsSet.add(pref);
    }
    if (sv.sentiment) sentiments.push(sv.sentiment);
  }

  return {
    if_then_rules: Array.from(rulesMap.values()),
    author_preferences: Array.from(prefsSet),
    sentiment: sentiments[sentiments.length - 1] || undefined,
  };
}

function mergePortfolioDetails(all: PortfolioDetail[][]): PortfolioDetail[] {
  const map = new Map<string, PortfolioDetail>();
  for (const list of all) {
    for (const d of list) {
      const key = d.symbol || d.name;
      if (!key || key === "OTHER") continue;
      map.set(key, { ...d });
    }
  }
  return Array.from(map.values());
}

// ── Sub-components for content sections ────────────────

function AssetMatrixContent({ assetMatrix, pieData, chartData, setAssetMatrix }: {
  assetMatrix: AssetMatrixItem[];
  pieData: { name: string; weight: number; category?: string }[];
  chartData: ParsedData["portfolio_chart_data"] | undefined;
  setAssetMatrix?: (fn: (prev: AssetMatrixItem[]) => AssetMatrixItem[]) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Global Allocation */}
      {chartData && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" /> 全局配置比例
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
            {[
              { label: "宽基指数", value: chartData.index_weight },
              { label: "个股", value: chartData.stock_weight },
              { label: "债券", value: chartData.bond_weight },
              { label: "现金", value: chartData.cash_weight },
            ].map((item) => (
              <div key={item.label} className="bg-secondary/50 rounded-lg p-2.5 text-center">
                <p className="text-[10px] text-muted-foreground">{item.label}</p>
                <p className="text-sm font-mono font-bold text-foreground">{item.value ?? "—"}%</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pie Chart */}
      {pieData.length > 0 && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" /> 资产配置占比
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="weight" nameKey="name" cx="50%" cy="50%" outerRadius={90}
                  label={({ name, weight }) => `${name} ${weight}%`} labelLine>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => `${v}%`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Asset Details Table */}
      {chartData?.details && chartData.details.length > 0 && (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">标的持仓细分 [Editable]</h3>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">标的</TableHead>
                <TableHead className="text-xs">当前占比</TableHead>
                <TableHead className="text-xs">目标</TableHead>
                <TableHead className="text-xs">差值</TableHead>
                <TableHead className="text-xs">备注</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {chartData.details.filter(d => d.symbol !== "OTHER" && d.name !== "Other/未指定").map((d, i) => {
                const diff = d.target_weight != null ? (d.target_weight - d.weight) : null;
                return (
                  <TableRow key={i}>
                    <TableCell className="text-xs font-semibold">{d.symbol || d.name}</TableCell>
                    <TableCell className="text-xs font-mono">{d.weight}%</TableCell>
                    <TableCell className="text-xs font-mono">{d.target_weight != null ? `${d.target_weight}%` : "—"}</TableCell>
                    <TableCell className="text-xs font-mono">
                      {diff != null ? (
                        <span className={diff > 0 ? "text-green-500" : diff < 0 ? "text-red-500" : ""}>
                          {diff > 0 ? "+" : ""}{diff.toFixed(1)}%
                        </span>
                      ) : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{d.note || d.category || "—"}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Per-Asset Matrix Cards */}
      {assetMatrix.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 px-1">
            <Grid3X3 className="w-4 h-4 text-primary" /> 标的看板
          </h3>
          {assetMatrix.map((asset, idx) => (
            <div key={idx} className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <span className="font-mono text-primary">{asset.ticker}</span>
                  {asset.name && <span className="text-muted-foreground font-normal text-xs">· {asset.name}</span>}
                </h3>
                <div className="flex items-center gap-1.5">
                  {asset.current_pos && <Badge variant="outline" className="text-[10px]">持仓 {asset.current_pos}</Badge>}
                  {asset.target_pos && <Badge variant="secondary" className="text-[10px]">目标 {asset.target_pos}</Badge>}
                </div>
              </div>
              <div className="p-4 space-y-3">
                {asset.cost_range && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground">成本区间:</span>
                    {setAssetMatrix ? (
                      <EditableCell value={asset.cost_range} onSave={(v) => {
                        setAssetMatrix((prev) => prev.map((a, i) => i === idx ? { ...a, cost_range: v } : a));
                      }} className="font-mono" />
                    ) : (
                      <span className="font-mono">{asset.cost_range}</span>
                    )}
                  </div>
                )}
                {asset.buy_ladder?.length ? (
                  <div className="flex items-center gap-2 text-xs flex-wrap">
                    <span className="text-muted-foreground">买入阶梯:</span>
                    {asset.buy_ladder.map((p, i) => (
                      <Badge key={i} variant="secondary" className="text-[10px] font-mono">${p}</Badge>
                    ))}
                  </div>
                ) : null}
                {asset.active_orders?.length ? (
                  <div>
                    <p className="text-[10px] text-muted-foreground mb-1.5 font-semibold">挂单状态</p>
                    <div className="space-y-1">
                      {asset.active_orders.map((ao, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs bg-secondary/30 rounded px-2 py-1">
                          <span className="font-mono">${ao.price}</span>
                          <Badge variant={ao.side === "BUY" ? "default" : "destructive"} className="text-[9px]">{ao.side === "BUY" ? "加仓" : "减仓"}</Badge>
                          <Badge variant={STATUS_LABELS[ao.status]?.variant || "outline"} className="text-[9px]">{STATUS_LABELS[ao.status]?.label || ao.status}</Badge>
                          {ao.note && <span className="text-muted-foreground truncate">{ao.note}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
                {asset.logic_note && (
                  <div className="text-xs text-muted-foreground bg-secondary/20 rounded p-2 border-l-2 border-primary/30">
                    💡 {asset.logic_note}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {!pieData.length && !assetMatrix.length && (
        <p className="text-center text-muted-foreground text-sm py-8">未解析到仓位数据</p>
      )}
    </div>
  );
}

function StrategyVaultContent({ strategy, executionSentiment }: {
  strategy: StrategyVault | undefined;
  executionSentiment?: string;
}) {
  return (
    <div className="space-y-4">
      {/* If-Then Rules */}
      <div className="bg-card border border-border rounded-xl p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <Zap className="w-4 h-4 text-accent" /> 条件触发记录 (If → Then)
        </h3>
        {strategy?.if_then_rules?.length ? (
          <div className="space-y-2">
            {strategy.if_then_rules.map((rule, i) => (
              <div key={i} className="bg-secondary/30 rounded-lg p-3 border-l-3 border-accent/50">
                <div className="flex items-start gap-2">
                  <span className="text-[10px] font-semibold text-accent bg-accent/10 rounded px-1.5 py-0.5 flex-shrink-0 mt-0.5">IF</span>
                  <p className="text-xs text-foreground flex-1">{rule.condition}</p>
                </div>
                <div className="flex items-start gap-2 mt-1.5">
                  <span className="text-[10px] font-semibold text-primary bg-primary/10 rounded px-1.5 py-0.5 flex-shrink-0 mt-0.5">THEN</span>
                  <p className="text-xs text-foreground flex-1">{rule.action}</p>
                </div>
                {rule.ticker && rule.ticker !== "ALL" && (
                  <Badge variant="outline" className="text-[9px] mt-2 ml-8">{rule.ticker}</Badge>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">未解析到条件触发规则</p>
        )}
      </div>

      {/* Author Preferences */}
      <div className="bg-card border border-border rounded-xl p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-primary" /> 作者偏好总结
        </h3>
        {strategy?.author_preferences?.length ? (
          <ul className="space-y-1.5">
            {strategy.author_preferences.map((pref, i) => (
              <li key={i} className="text-xs text-foreground bg-secondary/30 rounded px-2.5 py-2 flex items-start gap-2">
                <span className="text-muted-foreground flex-shrink-0">💎</span>
                {pref}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">未解析到作者偏好</p>
        )}
      </div>

      {/* Sentiment */}
      {(strategy?.sentiment || executionSentiment) && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
            💭 心态与预期
          </h3>
          <p className="text-xs text-foreground bg-secondary/20 rounded p-3 border-l-2 border-primary/30">
            {strategy?.sentiment || executionSentiment}
          </p>
        </div>
      )}

      {!strategy?.if_then_rules?.length && !strategy?.author_preferences?.length && !strategy?.sentiment && !executionSentiment && (
        <p className="text-center text-muted-foreground text-sm py-8">未解析到策略逻辑数据</p>
      )}
    </div>
  );
}

// ── Main Dashboard ─────────────────────────────────────

export function ParsedDashboard({ markdown, parsedJson, noteId, userId }: Props) {
  const [orders, setOrders] = useState<Order[]>(parsedJson?.orders || []);
  const [assetMatrix, setAssetMatrix] = useState<AssetMatrixItem[]>(parsedJson?.asset_matrix || []);
  const [macroNotes, setMacroNotes] = useState(parsedJson?.market_data_supplement?.macro_notes || "");
  const data = parsedJson;

  // Aggregated data from history
  const [aggAssetMatrix, setAggAssetMatrix] = useState<AssetMatrixItem[]>([]);
  const [aggStrategy, setAggStrategy] = useState<StrategyVault | undefined>();
  const [aggPieData, setAggPieData] = useState<{ name: string; weight: number; category?: string }[]>([]);
  const [aggLoading, setAggLoading] = useState(false);
  const [aggLoaded, setAggLoaded] = useState(false);

  useEffect(() => {
    if (parsedJson?.orders) setOrders(parsedJson.orders);
    if (parsedJson?.asset_matrix) setAssetMatrix(parsedJson.asset_matrix);
    if (parsedJson?.market_data_supplement?.macro_notes) setMacroNotes(parsedJson.market_data_supplement.macro_notes);
  }, [parsedJson]);

  // Load aggregate data from all historical notes
  const loadAggregateData = useCallback(async () => {
    if (!userId || aggLoaded) return;
    setAggLoading(true);
    try {
      const { data: notes } = await supabase
        .from("parsed_notes")
        .select("parsed_json")
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .limit(100);

      if (notes?.length) {
        const allMatrices: AssetMatrixItem[][] = [];
        const allStrategies: StrategyVault[] = [];
        const allPortfolioDetails: PortfolioDetail[][] = [];

        for (const n of notes) {
          const json = n.parsed_json as ParsedData | null;
          if (!json) continue;
          if (json.asset_matrix?.length) allMatrices.push(json.asset_matrix);
          if (json.strategy_vault) allStrategies.push(json.strategy_vault);
          if (json.portfolio_chart_data?.details?.length) allPortfolioDetails.push(json.portfolio_chart_data.details);
        }

        // Include current parse data too
        if (parsedJson?.asset_matrix?.length) allMatrices.push(parsedJson.asset_matrix);
        if (parsedJson?.strategy_vault) allStrategies.push(parsedJson.strategy_vault);
        if (parsedJson?.portfolio_chart_data?.details?.length) allPortfolioDetails.push(parsedJson.portfolio_chart_data.details);

        setAggAssetMatrix(mergeAssetMatrices(allMatrices));
        setAggStrategy(allStrategies.length ? mergeStrategyVaults(allStrategies) : undefined);

        const mergedDetails = mergePortfolioDetails(allPortfolioDetails);
        const total = mergedDetails.reduce((s, d) => s + (d.weight || 0), 0);
        const items = [...mergedDetails];
        if (total < 100 && total > 0) items.push({ name: "Other/未指定", weight: Math.round((100 - total) * 100) / 100, category: "其他" });
        setAggPieData(items);
      }
    } catch (err) {
      console.error("Load aggregate error:", err);
    }
    setAggLoading(false);
    setAggLoaded(true);
  }, [userId, aggLoaded, parsedJson]);

  const saveOrdersToDB = async (updatedOrders: Order[]) => {
    if (!noteId || !userId) return;
    await (supabase as any).from("parsed_orders").delete().eq("note_id", noteId);
    const rows = updatedOrders.map((o) => ({
      note_id: noteId, user_id: userId, order_id: o.id, symbol: o.symbol,
      side: o.side, trigger_price: o.price, status: o.status, notes: o.note || null,
    }));
    if (rows.length) {
      const { error } = await (supabase as any).from("parsed_orders").insert(rows);
      if (error) console.error("Save orders error:", error);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const updated = orders.map((o) => o.id === orderId ? { ...o, status: newStatus as Order["status"] } : o);
    setOrders(updated);
    await saveOrdersToDB(updated);
    toast.success(`订单 ${orderId} 状态已更新为 ${STATUS_LABELS[newStatus]?.label}`);
  };

  const updateOrderField = (orderId: string, field: keyof Order, value: any) => {
    setOrders((prev) => prev.map((o) => o.id === orderId ? { ...o, [field]: value } : o));
  };

  // Pie chart data for current parse
  const pieData = (() => {
    const details = data?.portfolio_chart_data?.details || [];
    if (!details.length) return [];
    const total = details.reduce((s, d) => s + (d.weight || 0), 0);
    const items = details.filter((d) => d.symbol !== "OTHER" && d.name !== "Other/未指定");
    if (total < 100) items.push({ name: "Other/未指定", weight: Math.round((100 - total) * 100) / 100, category: "其他" });
    return items;
  })();

  const formatSupport = (v: number | number[] | string | undefined): string => {
    if (v === undefined || v === null) return "N/A";
    if (Array.isArray(v)) return v.join(", ");
    return String(v);
  };

  const marketData = data?.market_data_supplement;
  const legacyMarket = data?.market_monitor;
  const strategy = data?.strategy_vault;
  const chartData = data?.portfolio_chart_data;

  // Sub-tab switcher component
  const SubTabSwitcher = ({ currentTab, onTabChange, onLoadAggregate }: {
    currentTab: "current" | "aggregate";
    onTabChange: (t: "current" | "aggregate") => void;
    onLoadAggregate: () => void;
  }) => (
    <div className="flex items-center gap-1.5 mb-4 bg-secondary/30 rounded-lg p-1">
      <button
        onClick={() => onTabChange("current")}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
          currentTab === "current" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Clock className="w-3.5 h-3.5" /> 本次解析
      </button>
      <button
        onClick={() => { onTabChange("aggregate"); onLoadAggregate(); }}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
          currentTab === "aggregate" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Layers className="w-3.5 h-3.5" /> 汇总版
      </button>
    </div>
  );

  // State for sub-tabs
  const [matrixSubTab, setMatrixSubTab] = useState<"current" | "aggregate">("current");
  const [strategySubTab, setStrategySubTab] = useState<"current" | "aggregate">("current");

  return (
    <Tabs defaultValue="market" className="w-full">
      <TabsList className="w-full grid grid-cols-5 mb-4">
        <TabsTrigger value="market" className="gap-1 text-[10px] sm:text-xs">
          <Globe className="w-3.5 h-3.5" /> 市场环境
        </TabsTrigger>
        <TabsTrigger value="matrix" className="gap-1 text-[10px] sm:text-xs">
          <Grid3X3 className="w-3.5 h-3.5" /> 仓位矩阵
        </TabsTrigger>
        <TabsTrigger value="action" className="gap-1 text-[10px] sm:text-xs">
          <Briefcase className="w-3.5 h-3.5" /> 行动中枢
        </TabsTrigger>
        <TabsTrigger value="strategy" className="gap-1 text-[10px] sm:text-xs">
          <Zap className="w-3.5 h-3.5" /> 策略库
        </TabsTrigger>
        <TabsTrigger value="report" className="gap-1 text-[10px] sm:text-xs">
          <FileText className="w-3.5 h-3.5" /> 报告
        </TabsTrigger>
      </TabsList>

      {/* ── Tab 1: Market Environment ── */}
      <TabsContent value="market" className="space-y-4">
        {marketData?.market_mood && (
          <div className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
            <span className="text-2xl">{MOOD_ICONS[marketData.market_mood] || "⚪"}</span>
            <div>
              <p className="text-xs text-muted-foreground">当前市场情绪</p>
              <p className="text-lg font-semibold text-foreground">{marketData.market_mood}</p>
            </div>
          </div>
        )}

        {marketData && (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-accent" /> 情绪监测
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1">VIX 恐慌指数</p>
                <p className="text-lg font-mono font-bold text-foreground">{marketData.vix?.value ?? "[待补充]"}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">5日均值: {marketData.vix?.five_day_avg ?? "[待补充]"}</p>
                {marketData.vix?.status && (
                  <Badge variant={marketData.vix.status.includes("Panic") || marketData.vix.status.includes("恐慌") ? "destructive" : "secondary"} className="text-[9px] mt-1">
                    {marketData.vix.status}
                  </Badge>
                )}
              </div>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1">贪婪恐惧指数</p>
                <p className="text-lg font-mono font-bold text-foreground">{marketData.fear_greed?.value ?? "[待补充]"}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{marketData.fear_greed?.label ?? "[待补充]"}</p>
              </div>
            </div>
            {marketData.vix?.impact_note && (
              <p className="text-xs text-muted-foreground mt-3 bg-secondary/20 rounded p-2 border-l-2 border-accent/30">
                📊 {marketData.vix.impact_note}
              </p>
            )}
          </div>
        )}

        {marketData && (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> 核心指数看板
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1">S&P 500</p>
                <p className="text-sm font-mono font-semibold text-foreground">当前: {marketData.sp500?.current_price ?? "[待补充]"}</p>
                <p className="text-[10px] text-muted-foreground mt-1">支撑位: {formatSupport(marketData.sp500?.support)}</p>
                <p className="text-[10px] text-muted-foreground">加仓区间: {formatSupport(marketData.sp500?.action_zone)}</p>
                <p className="text-[10px] text-muted-foreground">回撤: {marketData.sp500?.current_drawdown_pct ?? "[待补充]"}</p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1">Nasdaq 100</p>
                <p className="text-sm font-mono font-semibold text-foreground">当前: {marketData.nasdaq?.current_price ?? "[待补充]"}</p>
                <p className="text-[10px] text-muted-foreground mt-1">支撑位: {formatSupport(marketData.nasdaq?.support)}</p>
                <p className="text-[10px] text-muted-foreground">修正区: {marketData.nasdaq?.correction_zone ?? "N/A"}</p>
                <p className="text-[10px] text-muted-foreground">回撤: {marketData.nasdaq?.current_drawdown_pct ?? "[待补充]"}</p>
              </div>
            </div>
          </div>
        )}

        {!marketData && legacyMarket && (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-accent" /> 市场监控
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1">S&P 500 支撑位</p>
                <p className="text-sm font-mono font-semibold text-foreground">{formatSupport(legacyMarket.sp500_support)}</p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1 flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> VIX</p>
                <p className="text-sm font-semibold text-foreground">{legacyMarket.vix_info || "N/A"}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
            <Pencil className="w-4 h-4 text-muted-foreground" /> 宏观信息手动补充 [Editable]
          </h3>
          <Textarea
            value={macroNotes}
            onChange={(e) => setMacroNotes(e.target.value)}
            placeholder="在此录入当日突发宏观信息、政策变化等..."
            rows={3}
            className="text-xs bg-secondary/30 border-border"
          />
        </div>
      </TabsContent>

      {/* ── Tab 2: Asset Matrix with sub-tabs ── */}
      <TabsContent value="matrix">
        <SubTabSwitcher
          currentTab={matrixSubTab}
          onTabChange={setMatrixSubTab}
          onLoadAggregate={loadAggregateData}
        />
        {matrixSubTab === "current" ? (
          <AssetMatrixContent
            assetMatrix={assetMatrix}
            pieData={pieData}
            chartData={chartData}
            setAssetMatrix={setAssetMatrix}
          />
        ) : aggLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />
            <span className="ml-2 text-xs text-muted-foreground">加载历史数据...</span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-accent/5 border border-accent/20 rounded-xl p-3 flex items-start gap-2">
              <Layers className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-foreground">汇总视图</p>
                <p className="text-[10px] text-muted-foreground">合并所有历史解析记录，展示最新的全局仓位状态</p>
              </div>
            </div>
            <AssetMatrixContent
              assetMatrix={aggAssetMatrix}
              pieData={aggPieData}
              chartData={undefined}
            />
          </div>
        )}
      </TabsContent>

      {/* ── Tab 3: Action Hub ── */}
      <TabsContent value="action" className="space-y-4">
        {data?.master_portfolio?.ji_ge_daily_ops?.length ? (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> 当日操作总结
            </h3>
            <ul className="space-y-1.5">
              {data.master_portfolio.ji_ge_daily_ops.map((op, i) => (
                <li key={i} className="text-xs text-foreground bg-secondary/30 rounded px-2.5 py-1.5">{op}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {data?.master_portfolio?.holdings_summary?.length ? (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-primary" /> 实时持仓状态 [Editable]
              </h3>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">标的</TableHead>
                  <TableHead className="text-xs">占比</TableHead>
                  <TableHead className="text-xs">账户</TableHead>
                  <TableHead className="text-xs">成本区间</TableHead>
                  <TableHead className="text-xs">备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.master_portfolio.holdings_summary.map((h, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-xs font-semibold">{h.asset}</TableCell>
                    <TableCell className="text-xs font-mono">
                      <EditableCell value={h.weight} onSave={() => {}} />
                    </TableCell>
                    <TableCell className="text-xs">{h.account_type || "-"}</TableCell>
                    <TableCell className="text-xs font-mono">{h.cost_range || "-"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[120px] truncate">{h.note || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : null}

        {data?.master_portfolio?.pending_plans?.length ? (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              📋 待执行计划池
            </h3>
            <ul className="space-y-1.5">
              {data.master_portfolio.pending_plans.map((p, i) => (
                <li key={i} className="text-xs text-foreground bg-accent/10 rounded px-2.5 py-1.5">{p}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-primary" /> 挂单指令清单
            </h3>
            <span className="text-[10px] text-muted-foreground">共 {orders.length} 条</span>
          </div>
          {orders.length === 0 ? (
            <p className="text-center text-muted-foreground text-sm py-8">未解析到交易指令</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">ID</TableHead>
                  <TableHead className="text-xs">标的</TableHead>
                  <TableHead className="text-xs">动作</TableHead>
                  <TableHead className="text-xs">价格</TableHead>
                  <TableHead className="text-xs">状态</TableHead>
                  <TableHead className="text-xs">备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="text-xs font-mono">{o.id}</TableCell>
                    <TableCell className="text-xs font-semibold">
                      <EditableCell value={o.symbol} onSave={(v) => updateOrderField(o.id, "symbol", v)} />
                    </TableCell>
                    <TableCell>
                      <Select value={o.side} onValueChange={(v) => updateOrderField(o.id, "side", v)}>
                        <SelectTrigger className="h-7 w-20 text-[10px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="BUY" className="text-xs">
                            <span className="flex items-center gap-1"><TrendingUp className="w-3 h-3" /> 加仓</span>
                          </SelectItem>
                          <SelectItem value="SELL" className="text-xs">
                            <span className="flex items-center gap-1"><TrendingDown className="w-3 h-3" /> 减仓</span>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      <EditableCell value={`$${o.price}`} onSave={(v) => {
                        const num = parseFloat(v.replace("$", ""));
                        if (!isNaN(num)) updateOrderField(o.id, "price", num);
                      }} />
                    </TableCell>
                    <TableCell>
                      <Select value={o.status} onValueChange={(v) => updateOrderStatus(o.id, v)}>
                        <SelectTrigger className="h-7 w-24 text-[10px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PENDING" className="text-xs">待触发</SelectItem>
                          <SelectItem value="TRIGGERED" className="text-xs">已成交</SelectItem>
                          <SelectItem value="SUGGESTED" className="text-xs">建议中</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[120px] truncate">{o.note || "-"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {data?.execution_tracking && (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" /> 操作追踪
            </h3>
            <div className="space-y-3">
              {data.execution_tracking.completed_actions?.length ? (
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1.5 font-semibold">✅ 已完成操作</p>
                  <ul className="space-y-1">
                    {data.execution_tracking.completed_actions.map((a, i) => (
                      <li key={i} className="text-xs text-foreground bg-secondary/30 rounded px-2 py-1">{a}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {data.execution_tracking.planned_actions?.length ? (
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1.5 font-semibold">📋 计划中操作</p>
                  <ul className="space-y-1">
                    {data.execution_tracking.planned_actions.map((a, i) => (
                      <li key={i} className="text-xs text-foreground bg-accent/10 rounded px-2 py-1">{a}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </TabsContent>

      {/* ── Tab 4: Strategy Vault with sub-tabs ── */}
      <TabsContent value="strategy">
        <SubTabSwitcher
          currentTab={strategySubTab}
          onTabChange={setStrategySubTab}
          onLoadAggregate={loadAggregateData}
        />
        {strategySubTab === "current" ? (
          <StrategyVaultContent
            strategy={strategy}
            executionSentiment={data?.execution_tracking?.sentiment}
          />
        ) : aggLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />
            <span className="ml-2 text-xs text-muted-foreground">加载历史数据...</span>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-accent/5 border border-accent/20 rounded-xl p-3 flex items-start gap-2">
              <Layers className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-foreground">汇总视图</p>
                <p className="text-[10px] text-muted-foreground">合并所有历史解析记录的策略规则与作者偏好，去重后展示</p>
              </div>
            </div>
            <StrategyVaultContent strategy={aggStrategy} />
          </div>
        )}
      </TabsContent>

      {/* ── Tab 5: Report ── */}
      <TabsContent value="report">
        <div className="chat-markdown text-sm bg-card border border-border rounded-xl p-5">
          <ReactMarkdown>{markdown}</ReactMarkdown>
        </div>
      </TabsContent>
    </Tabs>
  );
}
