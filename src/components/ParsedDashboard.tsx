import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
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
import { Button } from "@/components/ui/button";
import {
  TrendingUp, TrendingDown, AlertTriangle, BarChart3,
  ListOrdered, Activity, Briefcase, Grid3X3, Globe, Pencil, Check, X,
  Zap, BookOpen, FileText, Layers, Clock, Plus, Trash2,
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
  account_type?: string;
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

// ── Clickable placeholder ──────────────────────────────
// Shows "[待补充]" and allows click to enter a value

function ClickablePlaceholder({ value, onSave, className = "" }: { value: string | number | undefined | null; onSave: (v: string) => void; className?: string }) {
  const isPlaceholder = value === undefined || value === null || value === "" || String(value).includes("待补充") || String(value) === "0" || String(value) === "N/A";
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(isPlaceholder ? "" : String(value));

  useEffect(() => {
    const v = value;
    const ip = v === undefined || v === null || v === "" || String(v).includes("待补充") || String(v) === "0" || String(v) === "N/A";
    setDraft(ip ? "" : String(v));
  }, [value]);

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} className="h-6 text-xs w-28 px-1" autoFocus
          onKeyDown={(e) => { if (e.key === "Enter") { onSave(draft); setEditing(false); } if (e.key === "Escape") setEditing(false); }} />
        <button onClick={() => { onSave(draft); setEditing(false); }} className="text-primary"><Check className="w-3 h-3" /></button>
        <button onClick={() => setEditing(false)} className="text-muted-foreground"><X className="w-3 h-3" /></button>
      </span>
    );
  }

  if (isPlaceholder) {
    return (
      <button onClick={() => setEditing(true)} className={`text-accent hover:text-primary transition-colors underline decoration-dashed cursor-pointer text-xs ${className}`}>
        [待补充]
      </button>
    );
  }

  return (
    <span className={`group/edit inline-flex items-center gap-1 ${className}`}>
      {String(value)}
      <button onClick={() => { setDraft(String(value)); setEditing(true); }} className="opacity-0 group-hover/edit:opacity-60 hover:!opacity-100 transition-opacity">
        <Pencil className="w-3 h-3" />
      </button>
    </span>
  );
}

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
        const mergedLadder = Array.from(new Set([...(existing.buy_ladder || []), ...(item.buy_ladder || [])])).sort((a, b) => b - a);
        // Deduplicate active orders by price+side
        const orderKey = (o: { price: number; side: string }) => `${o.price}_${o.side}`;
        const orderMap = new Map<string, typeof existing.active_orders extends (infer T)[] ? T : never>();
        for (const o of [...(existing.active_orders || []), ...(item.active_orders || [])]) {
          orderMap.set(orderKey(o), o);
        }
        map.set(key, {
          ...existing,
          ...item,
          ticker: key,
          buy_ladder: mergedLadder,
          active_orders: Array.from(orderMap.values()),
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
      const existing = map.get(key);
      if (!existing) {
        map.set(key, { ...d });
      } else {
        // Latest weight wins, merge notes
        map.set(key, { ...existing, ...d, note: d.note || existing.note });
      }
    }
  }
  return Array.from(map.values());
}

// ── Sub-components ─────────────────────────────────────

const ACCOUNT_TYPES = [
  { key: "稳健账户", label: "稳健账户", icon: "🛡️" },
  { key: "进取账户", label: "进取账户", icon: "🚀" },
  { key: "防守账户", label: "防守账户", icon: "🏰" },
];

function categorizeByAccount(details: PortfolioDetail[]) {
  const groups: Record<string, PortfolioDetail[]> = { "稳健账户": [], "进取账户": [], "防守账户": [], "其他": [] };
  for (const d of details) {
    if (d.symbol === "OTHER" || d.name === "Other/未指定") continue;
    const acct = d.account_type || d.category || "";
    if (acct.includes("稳健")) groups["稳健账户"].push(d);
    else if (acct.includes("进取")) groups["进取账户"].push(d);
    else if (acct.includes("防守")) groups["防守账户"].push(d);
    else groups["其他"].push(d);
  }
  return groups;
}

function AccountPieChart({ title, icon, data }: { title: string; icon: string; data: { name: string; weight: number }[] }) {
  if (!data.length) return (
    <div className="bg-secondary/30 rounded-xl p-4 flex flex-col items-center justify-center min-h-[200px]">
      <span className="text-2xl mb-2">{icon}</span>
      <p className="text-xs text-muted-foreground">{title}</p>
      <p className="text-[10px] text-muted-foreground mt-1">暂无数据</p>
    </div>
  );
  return (
    <div className="bg-card border border-border rounded-xl p-3">
      <p className="text-xs font-semibold text-foreground text-center mb-1 flex items-center justify-center gap-1">
        <span>{icon}</span> {title}
      </p>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="weight" nameKey="name" cx="50%" cy="50%" outerRadius={55} innerRadius={25}
              label={({ name, weight }) => `${name} ${weight}%`} labelLine={{ strokeWidth: 1 }}>
              {data.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
            </Pie>
            <Tooltip formatter={(v: number) => `${v}%`} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="flex flex-wrap gap-1 justify-center mt-1">
        {data.map((d, i) => (
          <span key={i} className="flex items-center gap-1 text-[9px] text-muted-foreground">
            <span className="w-2 h-2 rounded-sm inline-block" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
            {d.name}
          </span>
        ))}
      </div>
    </div>
  );
}

function AssetMatrixContent({ assetMatrix, pieData, chartData, setAssetMatrix }: {
  assetMatrix: AssetMatrixItem[];
  pieData: { name: string; weight: number; category?: string }[];
  chartData: ParsedData["portfolio_chart_data"] | undefined;
  setAssetMatrix?: (fn: (prev: AssetMatrixItem[]) => AssetMatrixItem[]) => void;
}) {
  const details = chartData?.details || [];
  const groups = categorizeByAccount(details);

  // Build per-account pie data
  const makeAccountPie = (items: PortfolioDetail[]) =>
    items.map(d => ({ name: d.symbol || d.name, weight: d.weight }));

  return (
    <div className="space-y-4">
      {chartData && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" /> 全局配置比例
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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

      {/* 4 Pie Charts: 3 accounts + summary */}
      {(pieData.length > 0 || details.length > 0) && (
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" /> 资产配置占比
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {ACCOUNT_TYPES.map(acct => (
              <AccountPieChart key={acct.key} title={acct.label} icon={acct.icon} data={makeAccountPie(groups[acct.key])} />
            ))}
            <AccountPieChart title="汇总" icon="📊" data={pieData.map(d => ({ name: d.name, weight: d.weight }))} />
          </div>
        </div>
      )}

      {/* Holdings table grouped by account */}
      {details.length > 0 && (
        <div className="space-y-3">
          {ACCOUNT_TYPES.map(acct => {
            const items = groups[acct.key];
            if (!items.length) return null;
            return (
              <div key={acct.key} className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <span>{acct.icon}</span> {acct.label} · 持仓细分
                  </h3>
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
                    {items.map((d, i) => {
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
                          <TableCell className="text-xs text-muted-foreground">
                            <ClickablePlaceholder value={d.note || d.category} onSave={() => {}} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            );
          })}
          {/* Uncategorized */}
          {groups["其他"].length > 0 && (
            <div className="bg-card border border-border rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  📋 未分类 · 持仓细分
                </h3>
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
                  {groups["其他"].map((d, i) => {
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
                        <TableCell className="text-xs text-muted-foreground">
                          <ClickablePlaceholder value={d.note || d.category} onSave={() => {}} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      )}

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

      {!pieData.length && !assetMatrix.length && !details.length && (
        <p className="text-center text-muted-foreground text-sm py-8">未解析到仓位数据</p>
      )}
    </div>
  );
}

// ── Strategy Vault with CRUD ───────────────────────────

function StrategyVaultContent({ strategy, executionSentiment, editable = false, onUpdate }: {
  strategy: StrategyVault | undefined;
  executionSentiment?: string;
  editable?: boolean;
  onUpdate?: (updated: StrategyVault) => void;
}) {
  const [rules, setRules] = useState<IfThenRule[]>(strategy?.if_then_rules || []);
  const [prefs, setPrefs] = useState<string[]>(strategy?.author_preferences || []);
  const [sentiment, setSentiment] = useState(strategy?.sentiment || executionSentiment || "");
  const [addingRule, setAddingRule] = useState(false);
  const [newCondition, setNewCondition] = useState("");
  const [newAction, setNewAction] = useState("");
  const [newTicker, setNewTicker] = useState("");
  const [addingPref, setAddingPref] = useState(false);
  const [newPref, setNewPref] = useState("");
  const [editingRuleIdx, setEditingRuleIdx] = useState<number | null>(null);
  const [editRuleCondition, setEditRuleCondition] = useState("");
  const [editRuleAction, setEditRuleAction] = useState("");
  const [editRuleTicker, setEditRuleTicker] = useState("");

  useEffect(() => {
    setRules(strategy?.if_then_rules || []);
    setPrefs(strategy?.author_preferences || []);
    setSentiment(strategy?.sentiment || executionSentiment || "");
  }, [strategy, executionSentiment]);

  const fireUpdate = (r: IfThenRule[], p: string[], s: string) => {
    onUpdate?.({ if_then_rules: r, author_preferences: p, sentiment: s || undefined });
  };

  const addRule = () => {
    if (!newCondition.trim() || !newAction.trim()) return;
    const updated = [...rules, { condition: newCondition.trim(), action: newAction.trim(), ticker: newTicker.trim() || undefined }];
    setRules(updated);
    setNewCondition(""); setNewAction(""); setNewTicker("");
    setAddingRule(false);
    fireUpdate(updated, prefs, sentiment);
    toast.success("已添加条件触发规则");
  };

  const deleteRule = (idx: number) => {
    const updated = rules.filter((_, i) => i !== idx);
    setRules(updated);
    fireUpdate(updated, prefs, sentiment);
    toast.success("已删除规则");
  };

  const startEditRule = (idx: number) => {
    setEditingRuleIdx(idx);
    setEditRuleCondition(rules[idx].condition);
    setEditRuleAction(rules[idx].action);
    setEditRuleTicker(rules[idx].ticker || "");
  };

  const saveEditRule = () => {
    if (editingRuleIdx === null) return;
    const updated = rules.map((r, i) => i === editingRuleIdx ? { condition: editRuleCondition, action: editRuleAction, ticker: editRuleTicker || undefined } : r);
    setRules(updated);
    setEditingRuleIdx(null);
    fireUpdate(updated, prefs, sentiment);
    toast.success("规则已更新");
  };

  const addPref = () => {
    if (!newPref.trim()) return;
    const updated = [...prefs, newPref.trim()];
    setPrefs(updated);
    setNewPref("");
    setAddingPref(false);
    fireUpdate(rules, updated, sentiment);
    toast.success("已添加作者偏好");
  };

  const deletePref = (idx: number) => {
    const updated = prefs.filter((_, i) => i !== idx);
    setPrefs(updated);
    fireUpdate(rules, updated, sentiment);
    toast.success("已删除偏好");
  };

  return (
    <div className="space-y-4">
      {/* If-Then Rules */}
      <div className="bg-card border border-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Zap className="w-4 h-4 text-accent" /> 条件触发记录 (If → Then)
          </h3>
          {editable && (
            <Button variant="ghost" size="sm" onClick={() => setAddingRule(true)} className="h-7 text-xs gap-1">
              <Plus className="w-3 h-3" /> 新增
            </Button>
          )}
        </div>

        {addingRule && (
          <div className="bg-secondary/30 rounded-lg p-3 mb-3 space-y-2 border border-dashed border-accent/30">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold text-accent bg-accent/10 rounded px-1.5 py-0.5">IF</span>
              <Input value={newCondition} onChange={(e) => setNewCondition(e.target.value)} placeholder="例：VIX > 30 / 美联储加息 / 大盘跌幅超过15%" className="h-7 text-xs flex-1" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-semibold text-primary bg-primary/10 rounded px-1.5 py-0.5">THEN</span>
              <Input value={newAction} onChange={(e) => setNewAction(e.target.value)} placeholder="例：全线开启加仓模式 / 暂停新增仓位" className="h-7 text-xs flex-1" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground">标的(可选)</span>
              <Input value={newTicker} onChange={(e) => setNewTicker(e.target.value)} placeholder="例：TSLA / ALL" className="h-7 text-xs w-24" />
              <Button size="sm" onClick={addRule} className="h-7 text-xs">确认</Button>
              <Button size="sm" variant="ghost" onClick={() => setAddingRule(false)} className="h-7 text-xs">取消</Button>
            </div>
          </div>
        )}

        {rules.length ? (
          <div className="space-y-2">
            {rules.map((rule, i) => (
              <div key={i} className="bg-secondary/30 rounded-lg p-3 border-l-3 border-accent/50 group/rule relative">
                {editingRuleIdx === i ? (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold text-accent bg-accent/10 rounded px-1.5 py-0.5">IF</span>
                      <Input value={editRuleCondition} onChange={(e) => setEditRuleCondition(e.target.value)} className="h-7 text-xs flex-1" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold text-primary bg-primary/10 rounded px-1.5 py-0.5">THEN</span>
                      <Input value={editRuleAction} onChange={(e) => setEditRuleAction(e.target.value)} className="h-7 text-xs flex-1" />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">标的</span>
                      <Input value={editRuleTicker} onChange={(e) => setEditRuleTicker(e.target.value)} className="h-7 text-xs w-24" />
                      <Button size="sm" onClick={saveEditRule} className="h-7 text-xs">保存</Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingRuleIdx(null)} className="h-7 text-xs">取消</Button>
                    </div>
                  </div>
                ) : (
                  <>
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
                    {editable && (
                      <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover/rule:opacity-100 transition-opacity">
                        <button onClick={() => startEditRule(i)} className="text-muted-foreground hover:text-foreground"><Pencil className="w-3 h-3" /></button>
                        <button onClick={() => deleteRule(i)} className="text-muted-foreground hover:text-destructive"><Trash2 className="w-3 h-3" /></button>
                      </div>
                    )}
                  </>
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
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" /> 作者偏好总结
          </h3>
          {editable && (
            <Button variant="ghost" size="sm" onClick={() => setAddingPref(true)} className="h-7 text-xs gap-1">
              <Plus className="w-3 h-3" /> 新增
            </Button>
          )}
        </div>

        {addingPref && (
          <div className="flex items-center gap-2 mb-3">
            <Input value={newPref} onChange={(e) => setNewPref(e.target.value)} placeholder="例：永不满仓，永远给自己留机会" className="h-7 text-xs flex-1"
              onKeyDown={(e) => { if (e.key === "Enter") addPref(); }} />
            <Button size="sm" onClick={addPref} className="h-7 text-xs">确认</Button>
            <Button size="sm" variant="ghost" onClick={() => setAddingPref(false)} className="h-7 text-xs">取消</Button>
          </div>
        )}

        {prefs.length ? (
          <ul className="space-y-1.5">
            {prefs.map((pref, i) => (
              <li key={i} className="text-xs text-foreground bg-secondary/30 rounded px-2.5 py-2 flex items-start gap-2 group/pref">
                <span className="text-muted-foreground flex-shrink-0">💎</span>
                <span className="flex-1">{pref}</span>
                {editable && (
                  <button onClick={() => deletePref(i)} className="opacity-0 group-hover/pref:opacity-100 text-muted-foreground hover:text-destructive transition-opacity flex-shrink-0">
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">未解析到作者偏好</p>
        )}
      </div>

      {/* Sentiment */}
      <div className="bg-card border border-border rounded-xl p-4">
        <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
          💭 心态与预期
        </h3>
        {editable ? (
          <Textarea
            value={sentiment}
            onChange={(e) => { setSentiment(e.target.value); fireUpdate(rules, prefs, e.target.value); }}
            placeholder="录入作者对大盘的回撤预期百分比、心理价位等..."
            rows={2}
            className="text-xs bg-secondary/30 border-border"
          />
        ) : (
          sentiment ? (
            <p className="text-xs text-foreground bg-secondary/20 rounded p-3 border-l-2 border-primary/30">{sentiment}</p>
          ) : (
            <p className="text-xs text-muted-foreground">未解析到心态预期数据</p>
          )
        )}
      </div>
    </div>
  );
}

// ── Main Dashboard ─────────────────────────────────────

export function ParsedDashboard({ markdown, parsedJson, noteId, userId }: Props) {
  const [orders, setOrders] = useState<Order[]>(parsedJson?.orders || []);
  const [assetMatrix, setAssetMatrix] = useState<AssetMatrixItem[]>(parsedJson?.asset_matrix || []);
  const [macroNotes, setMacroNotes] = useState(parsedJson?.market_data_supplement?.macro_notes || "");
  const [marketOverrides, setMarketOverrides] = useState<Record<string, string>>({});
  const data = parsedJson;

  // Strategy vault local state for current parse edits
  const [localStrategy, setLocalStrategy] = useState<StrategyVault | undefined>(parsedJson?.strategy_vault);

  // Aggregated data from history
  const [aggAssetMatrix, setAggAssetMatrix] = useState<AssetMatrixItem[]>([]);
  const [aggStrategy, setAggStrategy] = useState<StrategyVault | undefined>();
  const [aggPieData, setAggPieData] = useState<{ name: string; weight: number; category?: string }[]>([]);
  const [aggChartData, setAggChartData] = useState<ParsedData["portfolio_chart_data"] | undefined>();
  const [aggLoading, setAggLoading] = useState(false);
  const [aggLoaded, setAggLoaded] = useState(false);

  useEffect(() => {
    if (parsedJson?.orders) setOrders(parsedJson.orders);
    if (parsedJson?.asset_matrix) setAssetMatrix(parsedJson.asset_matrix);
    if (parsedJson?.market_data_supplement?.macro_notes) setMacroNotes(parsedJson.market_data_supplement.macro_notes);
    if (parsedJson?.strategy_vault) setLocalStrategy(parsedJson.strategy_vault);
  }, [parsedJson]);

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
        let latestChartData: ParsedData["portfolio_chart_data"] | undefined;

        for (const n of notes) {
          const json = n.parsed_json as ParsedData | null;
          if (!json) continue;
          if (json.asset_matrix?.length) allMatrices.push(json.asset_matrix);
          if (json.strategy_vault) allStrategies.push(json.strategy_vault);
          if (json.portfolio_chart_data?.details?.length) {
            allPortfolioDetails.push(json.portfolio_chart_data.details);
            latestChartData = json.portfolio_chart_data;
          }
        }

        // Include current parse data
        if (parsedJson?.asset_matrix?.length) allMatrices.push(parsedJson.asset_matrix);
        if (parsedJson?.strategy_vault) allStrategies.push(parsedJson.strategy_vault);
        if (parsedJson?.portfolio_chart_data?.details?.length) {
          allPortfolioDetails.push(parsedJson.portfolio_chart_data.details);
          latestChartData = parsedJson.portfolio_chart_data;
        }

        setAggAssetMatrix(mergeAssetMatrices(allMatrices));
        setAggStrategy(allStrategies.length ? mergeStrategyVaults(allStrategies) : undefined);
        setAggChartData(latestChartData);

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
  const chartData = data?.portfolio_chart_data;

  const getMarketVal = (key: string, original: string | number | undefined | null) => {
    return marketOverrides[key] !== undefined ? marketOverrides[key] : original;
  };

  const setMarketVal = (key: string, val: string) => {
    setMarketOverrides(prev => ({ ...prev, [key]: val }));
  };

  // Sub-tab switcher
  const SubTabSwitcher = ({ currentTab, onTabChange, onLoadAggregate }: {
    currentTab: "current" | "aggregate";
    onTabChange: (t: "current" | "aggregate") => void;
    onLoadAggregate: () => void;
  }) => (
    <div className="flex items-center gap-1.5 mb-4 bg-secondary/30 rounded-lg p-1">
      <button onClick={() => onTabChange("current")}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentTab === "current" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
        <Clock className="w-3.5 h-3.5" /> 本次解析
      </button>
      <button onClick={() => { onTabChange("aggregate"); onLoadAggregate(); }}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${currentTab === "aggregate" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
        <Layers className="w-3.5 h-3.5" /> 汇总版
      </button>
    </div>
  );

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

      {/* ── Tab 1: Market Environment (fixed: 核心指数看板 + 情绪监测) ── */}
      <TabsContent value="market" className="space-y-4">
        {/* 情绪监测 - always first */}
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-accent" /> 情绪监测
          </h3>
          {marketData?.market_mood && (
            <div className="flex items-center gap-3 mb-3 bg-secondary/30 rounded-lg p-3">
              <span className="text-2xl">{MOOD_ICONS[marketData.market_mood] || "⚪"}</span>
              <div>
                <p className="text-[10px] text-muted-foreground">当前市场情绪</p>
                <p className="text-sm font-semibold text-foreground">{marketData.market_mood}</p>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-secondary/50 rounded-lg p-3">
              <p className="text-[10px] text-muted-foreground mb-1">VIX 恐慌指数</p>
              <p className="text-lg font-mono font-bold text-foreground">
                <ClickablePlaceholder value={getMarketVal("vix", marketData?.vix?.value)} onSave={(v) => setMarketVal("vix", v)} />
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">5日均值: <ClickablePlaceholder value={getMarketVal("vix_avg", marketData?.vix?.five_day_avg)} onSave={(v) => setMarketVal("vix_avg", v)} /></p>
              {(marketData?.vix?.status || getMarketVal("vix_status", undefined)) && (
                <Badge variant={String(getMarketVal("vix_status", marketData?.vix?.status)).includes("Panic") ? "destructive" : "secondary"} className="text-[9px] mt-1">
                  {getMarketVal("vix_status", marketData?.vix?.status) as string}
                </Badge>
              )}
            </div>
            <div className="bg-secondary/50 rounded-lg p-3">
              <p className="text-[10px] text-muted-foreground mb-1">贪婪恐惧指数</p>
              <p className="text-lg font-mono font-bold text-foreground">
                <ClickablePlaceholder value={getMarketVal("fg_val", marketData?.fear_greed?.value)} onSave={(v) => setMarketVal("fg_val", v)} />
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                <ClickablePlaceholder value={getMarketVal("fg_label", marketData?.fear_greed?.label)} onSave={(v) => setMarketVal("fg_label", v)} />
              </p>
            </div>
          </div>
          {marketData?.vix?.impact_note && (
            <p className="text-xs text-muted-foreground mt-3 bg-secondary/20 rounded p-2 border-l-2 border-accent/30">
              📊 {marketData.vix.impact_note}
            </p>
          )}
        </div>

        {/* 核心指数看板 - always second */}
        <div className="bg-card border border-border rounded-xl p-4">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" /> 核心指数看板
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-secondary/50 rounded-lg p-3 space-y-1">
              <p className="text-[10px] text-muted-foreground mb-1">S&P 500</p>
              <p className="text-sm font-mono font-semibold text-foreground flex items-center gap-1">
                当前: <ClickablePlaceholder value={getMarketVal("sp_price", marketData?.sp500?.current_price)} onSave={(v) => setMarketVal("sp_price", v)} />
              </p>
              <p className="text-[10px] text-muted-foreground">支撑位: {formatSupport(marketData?.sp500?.support)}</p>
              <p className="text-[10px] text-muted-foreground">加仓区间: {formatSupport(marketData?.sp500?.action_zone)}</p>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                回撤: <ClickablePlaceholder value={getMarketVal("sp_drawdown", marketData?.sp500?.current_drawdown_pct)} onSave={(v) => setMarketVal("sp_drawdown", v)} />
              </p>
            </div>
            <div className="bg-secondary/50 rounded-lg p-3 space-y-1">
              <p className="text-[10px] text-muted-foreground mb-1">Nasdaq 100</p>
              <p className="text-sm font-mono font-semibold text-foreground flex items-center gap-1">
                当前: <ClickablePlaceholder value={getMarketVal("nq_price", marketData?.nasdaq?.current_price)} onSave={(v) => setMarketVal("nq_price", v)} />
              </p>
              <p className="text-[10px] text-muted-foreground">支撑位: {formatSupport(marketData?.nasdaq?.support)}</p>
              <p className="text-[10px] text-muted-foreground">修正区: {marketData?.nasdaq?.correction_zone ?? "N/A"}</p>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                回撤: <ClickablePlaceholder value={getMarketVal("nq_drawdown", marketData?.nasdaq?.current_drawdown_pct)} onSave={(v) => setMarketVal("nq_drawdown", v)} />
              </p>
            </div>
          </div>
        </div>

        {/* Legacy market support */}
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
            <Pencil className="w-4 h-4 text-muted-foreground" /> 宏观信息手动补充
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

      {/* ── Tab 2: Asset Matrix ── */}
      <TabsContent value="matrix">
        <SubTabSwitcher currentTab={matrixSubTab} onTabChange={setMatrixSubTab} onLoadAggregate={loadAggregateData} />
        {matrixSubTab === "current" ? (
          <AssetMatrixContent assetMatrix={assetMatrix} pieData={pieData} chartData={chartData} setAssetMatrix={setAssetMatrix} />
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
                <p className="text-[10px] text-muted-foreground">合并所有历史解析记录，去重后展示最新全局仓位（含配置占比、标的、买入阶梯、挂单）</p>
              </div>
            </div>
            <AssetMatrixContent assetMatrix={aggAssetMatrix} pieData={aggPieData} chartData={aggChartData} />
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
                    <TableCell className="text-xs">
                      <ClickablePlaceholder value={h.account_type} onSave={() => {}} />
                    </TableCell>
                    <TableCell className="text-xs font-mono">
                      <ClickablePlaceholder value={h.cost_range} onSave={() => {}} />
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[120px] truncate">
                      <ClickablePlaceholder value={h.note} onSave={() => {}} />
                    </TableCell>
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
                    <TableCell className="text-xs text-muted-foreground max-w-[120px]">
                      <ClickablePlaceholder value={o.note} onSave={(v) => updateOrderField(o.id, "note", v)} />
                    </TableCell>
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

      {/* ── Tab 4: Strategy Vault with sub-tabs + CRUD ── */}
      <TabsContent value="strategy">
        <SubTabSwitcher currentTab={strategySubTab} onTabChange={setStrategySubTab} onLoadAggregate={loadAggregateData} />
        {strategySubTab === "current" ? (
          <StrategyVaultContent
            strategy={localStrategy}
            executionSentiment={data?.execution_tracking?.sentiment}
            editable
            onUpdate={(updated) => setLocalStrategy(updated)}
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
            <StrategyVaultContent strategy={aggStrategy} editable={false} />
          </div>
        )}
      </TabsContent>

      {/* ── Tab 5: Report with charts ── */}
      <TabsContent value="report" className="space-y-4">
        {/* Holdings Pie Chart in Report */}
        {pieData.length > 0 && (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" /> 持仓分布概览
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

        {/* Orders Status Chart */}
        {orders.length > 0 && (() => {
          const statusCounts = orders.reduce((acc, o) => {
            acc[o.status] = (acc[o.status] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          const orderChartData = Object.entries(statusCounts).map(([status, count]) => ({
            name: STATUS_LABELS[status]?.label || status,
            数量: count,
          }));
          const sideCounts = orders.reduce((acc, o) => {
            acc[o.side === "BUY" ? "加仓" : "减仓"] = (acc[o.side === "BUY" ? "加仓" : "减仓"] || 0) + 1;
            return acc;
          }, {} as Record<string, number>);
          const sideChartData = Object.entries(sideCounts).map(([side, count]) => ({
            name: side,
            数量: count,
          }));
          return (
            <div className="bg-card border border-border rounded-xl p-4">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <ListOrdered className="w-4 h-4 text-primary" /> 挂单统计
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] text-muted-foreground mb-2 text-center">按状态分布</p>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={orderChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                        <Tooltip />
                        <Bar dataKey="数量" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground mb-2 text-center">按方向分布</p>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={sideChartData} dataKey="数量" nameKey="name" cx="50%" cy="50%" outerRadius={60}
                          label={({ name, 数量 }) => `${name}: ${数量}`}>
                          <Cell fill="hsl(var(--primary))" />
                          <Cell fill="hsl(0, 65%, 55%)" />
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Markdown Report */}
        <div className="chat-markdown text-sm bg-card border border-border rounded-xl p-5">
          <ReactMarkdown>{markdown}</ReactMarkdown>
        </div>
      </TabsContent>
    </Tabs>
  );
}
