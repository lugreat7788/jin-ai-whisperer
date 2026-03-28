import { useState, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Pencil, Check, X, Plus, Trash2, TrendingUp, TrendingDown,
  Briefcase, BarChart3, Target, DollarSign, AlertTriangle,
  Shield, Zap, Castle, Sprout, ChevronDown, ChevronRight,
  Info, Clock, Eye,
} from "lucide-react";
import { ACCOUNT_INFO, KEY_OPERATIONS, CATEGORY_COLORS } from "@/lib/portfolio-baseline";
import { toast } from "sonner";

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(210, 70%, 55%)",
  "hsl(150, 60%, 45%)",
  "hsl(35, 85%, 55%)",
  "hsl(280, 60%, 55%)",
  "hsl(0, 65%, 55%)",
  "hsl(45, 80%, 50%)",
  "hsl(320, 60%, 50%)",
  "hsl(180, 50%, 45%)",
  "hsl(var(--muted-foreground))",
];

const CONFIDENCE_CONFIG = {
  high: { label: "高", icon: "🟢", color: "text-green-500", desc: "原文明确写出数字" },
  medium: { label: "中", icon: "🟡", color: "text-yellow-500", desc: "原文有范围描述" },
  low: { label: "低", icon: "🟠", color: "text-orange-500", desc: "推断数据" },
  unknown: { label: "未知", icon: "⚪", color: "text-muted-foreground", desc: "暂无数据" },
};

const COST_STATUS_MAP = (h: any) => {
  if (h.is_negative_cost) return { label: "负成本 ✓", color: "text-green-500", bg: "bg-green-500/10" };
  if (h.cost_basis?.includes("53") || h.cost_basis?.includes("39") || h.cost_basis?.includes("73"))
    return { label: "低成本", color: "text-blue-500", bg: "bg-blue-500/10" };
  if (h.cost_basis?.includes("较高") || h.cost_basis?.includes("12万"))
    return { label: "高成本 ⚠", color: "text-orange-500", bg: "bg-orange-500/10" };
  if (h.cost_basis) return { label: "正常", color: "text-foreground", bg: "bg-secondary/50" };
  return { label: "未知", color: "text-muted-foreground", bg: "bg-secondary/30" };
};

interface Props {
  holdings: any[];
  onUpdate: (id: string, updates: Record<string, any>) => Promise<void>;
  onAdd: (holding: any) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

// ── Confidence Badge ──
function ConfidenceBadge({ level }: { level: string }) {
  const cfg = CONFIDENCE_CONFIG[level as keyof typeof CONFIDENCE_CONFIG] || CONFIDENCE_CONFIG.unknown;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[9px] ${cfg.color} cursor-help`} title={`可信度: ${cfg.label} — ${cfg.desc}`}>
      {cfg.icon}
    </span>
  );
}

// ── Inline editable cell ──
function EditCell({ value, onSave, className = "", mono = false }: { value: string; onSave: (v: string) => void; className?: string; mono?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1">
        <Input value={draft} onChange={e => setDraft(e.target.value)} className="h-6 text-xs w-24 px-1" autoFocus
          onKeyDown={e => { if (e.key === "Enter") { onSave(draft); setEditing(false); } if (e.key === "Escape") setEditing(false); }} />
        <button onClick={() => { onSave(draft); setEditing(false); }} className="text-primary"><Check className="w-3 h-3" /></button>
        <button onClick={() => setEditing(false)} className="text-muted-foreground"><X className="w-3 h-3" /></button>
      </span>
    );
  }

  const isEmpty = !value || value === "null" || value === "undefined";
  if (isEmpty) {
    return (
      <button onClick={() => { setDraft(""); setEditing(true); }} className="text-accent hover:text-primary transition-colors underline decoration-dashed cursor-pointer text-xs">
        [待补充]
      </button>
    );
  }

  return (
    <span className={`group/edit inline-flex items-center gap-1 ${mono ? "font-mono" : ""} ${className}`}>
      {value}
      <button onClick={() => { setDraft(value); setEditing(true); }} className="opacity-0 group-hover/edit:opacity-60 hover:!opacity-100 transition-opacity">
        <Pencil className="w-3 h-3" />
      </button>
    </span>
  );
}

// ── Add Holding Form ──
function AddHoldingForm({ accountName, accountType, onAdd, onCancel }: {
  accountName: string; accountType: string;
  onAdd: (h: any) => void; onCancel: () => void;
}) {
  const [ticker, setTicker] = useState("");
  const [name, setName] = useState("");
  const [weightPct, setWeightPct] = useState("");
  const [costBasis, setCostBasis] = useState("");
  const [category, setCategory] = useState("");

  return (
    <div className="bg-secondary/30 rounded-lg p-3 border border-dashed border-accent/30 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <Input value={ticker} onChange={e => setTicker(e.target.value.toUpperCase())} placeholder="代码 (如 AAPL)" className="h-7 text-xs" />
        <Input value={name} onChange={e => setName(e.target.value)} placeholder="名称 (如 苹果)" className="h-7 text-xs" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Input value={weightPct} onChange={e => setWeightPct(e.target.value)} placeholder="占比%" className="h-7 text-xs" type="number" step="0.1" />
        <Input value={costBasis} onChange={e => setCostBasis(e.target.value)} placeholder="成本" className="h-7 text-xs" />
        <Input value={category} onChange={e => setCategory(e.target.value)} placeholder="板块" className="h-7 text-xs" />
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel} className="h-7 text-xs">取消</Button>
        <Button size="sm" onClick={() => {
          if (!ticker || !name) { toast.error("请填写代码和名称"); return; }
          onAdd({
            account_name: accountName, account_type: accountType, ticker, name,
            weight_pct: weightPct ? parseFloat(weightPct) : null,
            cost_basis: costBasis || null, category: category || null,
            is_negative_cost: costBasis?.includes("负") ?? false,
            confidence_level: "high",
          });
          onCancel();
        }} className="h-7 text-xs">添加</Button>
      </div>
    </div>
  );
}

// ── Stock Detail Card Modal ──
function StockDetailCard({ holding, onUpdate, onClose }: { holding: any; onUpdate: Props["onUpdate"]; onClose: () => void }) {
  const costStatus = COST_STATUS_MAP(holding);
  const buyNodes = typeof holding.buy_nodes === "string" ? JSON.parse(holding.buy_nodes || "[]") : (holding.buy_nodes || []);
  const sellNodes = typeof holding.sell_nodes === "string" ? JSON.parse(holding.sell_nodes || "[]") : (holding.sell_nodes || []);
  const costHistory = typeof holding.cost_history === "string" ? JSON.parse(holding.cost_history || "[]") : (holding.cost_history || []);

  // Estimate negative cost progress
  const negProgress = holding.is_negative_cost ? 100 : (holding.cost_basis?.includes("53") ? 75 : holding.cost_basis?.includes("129") ? 30 : 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-card border border-border rounded-xl max-w-lg w-full max-h-[85vh] overflow-y-auto shadow-lg" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-mono font-bold text-primary">{holding.ticker}</span>
              <span className="text-sm text-foreground">{holding.name}</span>
              <ConfidenceBadge level={holding.confidence_level || "unknown"} />
            </div>
            <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
              <span>{holding.account_name}</span>
              <span>·</span>
              <span>{holding.category || "未分类"}</span>
            </div>
          </div>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-4 space-y-4">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-secondary/30 rounded-lg p-3">
              <p className="text-[10px] text-muted-foreground mb-1">当前成本</p>
              <p className="text-sm font-semibold">
                <EditCell value={holding.cost_basis || ""} onSave={v => onUpdate(holding.id, { cost_basis: v, is_negative_cost: v.includes("负") })} />
              </p>
            </div>
            <div className={`rounded-lg p-3 ${costStatus.bg}`}>
              <p className="text-[10px] text-muted-foreground mb-1">成本状态</p>
              <p className={`text-sm font-semibold ${costStatus.color}`}>{costStatus.label}</p>
            </div>
            <div className="bg-secondary/30 rounded-lg p-3">
              <p className="text-[10px] text-muted-foreground mb-1">仓位占比</p>
              <p className="text-sm font-semibold font-mono">
                <EditCell value={holding.weight_pct ? `${holding.weight_pct}%` : holding.weight_range || ""} mono onSave={v => {
                  const num = parseFloat(v.replace("%", ""));
                  if (!isNaN(num)) onUpdate(holding.id, { weight_pct: num, weight_range: null });
                  else onUpdate(holding.id, { weight_range: v, weight_pct: null });
                }} />
              </p>
            </div>
            <div className="bg-secondary/30 rounded-lg p-3">
              <p className="text-[10px] text-muted-foreground mb-1">持仓逻辑</p>
              <p className="text-xs">
                <EditCell value={holding.holding_logic || ""} onSave={v => onUpdate(holding.id, { holding_logic: v })} />
              </p>
            </div>
          </div>

          {/* Operation Nodes */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1">
              <Target className="w-3.5 h-3.5 text-primary" /> 操作节点追踪
            </h4>
            <div className="space-y-1.5">
              {buyNodes.map((n: number, i: number) => (
                <div key={`buy-${i}`} className="flex items-center gap-2 bg-green-500/5 rounded-lg px-3 py-1.5">
                  <Badge className="text-[8px] bg-green-600">买入</Badge>
                  <span className="font-mono text-xs">${n}</span>
                  <Badge variant="outline" className="text-[8px] ml-auto">待触发</Badge>
                </div>
              ))}
              {sellNodes.map((n: number, i: number) => (
                <div key={`sell-${i}`} className="flex items-center gap-2 bg-red-500/5 rounded-lg px-3 py-1.5">
                  <Badge variant="outline" className="text-[8px] text-red-500 border-red-500/30">减仓</Badge>
                  <span className="font-mono text-xs">${n}</span>
                  <Badge variant="outline" className="text-[8px] ml-auto">待触发</Badge>
                </div>
              ))}
              {buyNodes.length === 0 && sellNodes.length === 0 && (
                <p className="text-[10px] text-muted-foreground text-center py-2">暂无操作节点</p>
              )}
            </div>
          </div>

          {/* Cost History Timeline */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-primary" /> 成本下降历史
            </h4>
            {costHistory.length > 0 ? (
              <div className="relative pl-4 border-l-2 border-primary/20 space-y-2">
                {costHistory.map((ch: any, i: number) => (
                  <div key={i} className="relative">
                    <div className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-primary border-2 border-card" />
                    <div className="bg-secondary/30 rounded-lg p-2">
                      <p className="text-[10px] text-muted-foreground">{ch.date}</p>
                      <p className="text-xs">{ch.action}: <span className="font-mono">{ch.from} → {ch.to}</span></p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[10px] text-muted-foreground text-center py-2">暂无成本变化记录</p>
            )}
          </div>

          {/* Negative Cost Progress */}
          <div>
            <h4 className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-green-500" /> 负成本进度
            </h4>
            <div className="bg-secondary/30 rounded-lg p-3">
              <div className="flex justify-between text-[10px] text-muted-foreground mb-1.5">
                <span>原始成本</span>
                <span>{negProgress > 0 ? `${negProgress}%` : "暂无足够数据估算"}</span>
                <span>负成本</span>
              </div>
              <Progress value={negProgress} className="h-2.5" />
              {negProgress === 0 && (
                <p className="text-[9px] text-muted-foreground mt-1 text-center">灰色区域表示数据不足</p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="bg-secondary/30 rounded-lg p-3">
            <p className="text-[10px] text-muted-foreground mb-1">备注</p>
            <EditCell value={holding.notes || ""} onSave={v => onUpdate(holding.id, { notes: v })} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Main Dashboard ──
export function PortfolioDashboard({ holdings, onUpdate, onAdd, onDelete }: Props) {
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const [selectedHolding, setSelectedHolding] = useState<any | null>(null);
  const [activeAccount, setActiveAccount] = useState<string>("all");

  // Group by account
  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const acct of ACCOUNT_INFO) map[acct.name] = [];
    for (const h of holdings) {
      if (!map[h.account_name]) map[h.account_name] = [];
      map[h.account_name].push(h);
    }
    return map;
  }, [holdings]);

  // ── Metrics calculations ──
  const metrics = useMemo(() => {
    const personalHoldings = grouped["个人账户"] || [];
    const nvda = personalHoldings.find(h => h.ticker === "NVDA");
    const nvdaPct = nvda?.weight_pct || 0;

    const qqq = personalHoldings.find(h => h.ticker === "QQQ");
    const spy = personalHoldings.find(h => h.ticker === "SPY");
    const indexPct = (qqq?.weight_pct || 0) + (spy?.weight_pct || 0);

    const negCostCount = holdings.filter(h => h.is_negative_cost).length;
    const totalCount = holdings.filter(h => !h.ticker.includes("TOTAL") && h.ticker !== "CASH").length;

    const cashHolding = personalHoldings.find(h => h.ticker === "CASH");
    const cashRange = cashHolding?.weight_range || "15-25%";

    return { nvdaPct, indexPct, negCostCount, totalCount, cashRange };
  }, [holdings, grouped]);

  // Per-account pie data by category
  const makeCategoryPie = (items: any[]) => {
    const catMap: Record<string, number> = {};
    for (const h of items) {
      if (!h.weight_pct || h.ticker.includes("TOTAL") || h.ticker === "CASH") continue;
      const cat = h.category || "其他";
      catMap[cat] = (catMap[cat] || 0) + h.weight_pct;
    }
    return Object.entries(catMap)
      .map(([name, weight]) => ({ name, weight: Math.round(weight * 10) / 10 }))
      .sort((a, b) => b.weight - a.weight);
  };

  const accountTabs = [
    { key: "all", label: "全部合并", icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { key: "个人账户", label: "个人·进取", icon: <Zap className="w-3.5 h-3.5" /> },
    { key: "家庭账户", label: "家庭·稳健", icon: <Shield className="w-3.5 h-3.5" /> },
    { key: "长期账户", label: "长期·防守", icon: <Castle className="w-3.5 h-3.5" /> },
    { key: "新账户组", label: "新账户组", icon: <Sprout className="w-3.5 h-3.5" /> },
  ];

  const filteredHoldings = activeAccount === "all" ? holdings : holdings.filter(h => h.account_name === activeAccount);
  const filteredAccounts = activeAccount === "all" ? ACCOUNT_INFO : ACCOUNT_INFO.filter(a => a.name === activeAccount);

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      {/* ── Module 4: Key Metrics Monitor Bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Card className="border-border">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-muted-foreground">NVDA 仓位</span>
              {metrics.nvdaPct > 50 ? <AlertTriangle className="w-3.5 h-3.5 text-destructive" /> :
               metrics.nvdaPct > 45 ? <AlertTriangle className="w-3.5 h-3.5 text-orange-500" /> :
               <TrendingUp className="w-3.5 h-3.5 text-green-500" />}
            </div>
            <p className={`text-lg font-bold font-mono ${metrics.nvdaPct > 50 ? "text-destructive" : metrics.nvdaPct > 45 ? "text-orange-500" : "text-foreground"}`}>
              {metrics.nvdaPct}%
            </p>
            <p className="text-[9px] text-muted-foreground">个人账户最大单票</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-muted-foreground">宽基指数</span>
              <BarChart3 className="w-3.5 h-3.5 text-blue-500" />
            </div>
            <p className="text-lg font-bold font-mono text-foreground">{metrics.indexPct}%</p>
            <p className="text-[9px] text-muted-foreground">QQQ + SPY 合计</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-muted-foreground">负成本标的</span>
              <DollarSign className="w-3.5 h-3.5 text-green-500" />
            </div>
            <p className="text-lg font-bold font-mono text-foreground">
              {metrics.negCostCount}<span className="text-xs text-muted-foreground">/{metrics.totalCount}</span>
            </p>
            <p className="text-[9px] text-muted-foreground">操作体系执行中</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardContent className="p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] text-muted-foreground">现金储备</span>
              {metrics.cashRange.includes("15") ? <Shield className="w-3.5 h-3.5 text-green-500" /> : <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />}
            </div>
            <p className="text-lg font-bold font-mono text-foreground">{metrics.cashRange}</p>
            <p className="text-[9px] text-muted-foreground">含可变现美债</p>
          </CardContent>
        </Card>
      </div>

      {/* ── Account Switch Tabs ── */}
      <div className="flex flex-wrap gap-1.5 bg-card border border-border rounded-xl p-2">
        {accountTabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveAccount(tab.key)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-all ${
              activeAccount === tab.key
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="w-full grid grid-cols-4 mb-4">
          <TabsTrigger value="overview" className="gap-1 text-[10px] sm:text-xs">
            <BarChart3 className="w-3.5 h-3.5" /> 仓位总览
          </TabsTrigger>
          <TabsTrigger value="holdings" className="gap-1 text-[10px] sm:text-xs">
            <Briefcase className="w-3.5 h-3.5" /> 个股列表
          </TabsTrigger>
          <TabsTrigger value="nodes" className="gap-1 text-[10px] sm:text-xs">
            <Target className="w-3.5 h-3.5" /> 操作节点
          </TabsTrigger>
          <TabsTrigger value="cost" className="gap-1 text-[10px] sm:text-xs">
            <DollarSign className="w-3.5 h-3.5" /> 成本追踪
          </TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Overview with Pie Charts ── */}
        <TabsContent value="overview" className="space-y-4">
          {activeAccount === "all" ? (
            <>
              {/* 2x2 grid of account pies */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ACCOUNT_INFO.map(acct => {
                  const data = makeCategoryPie(grouped[acct.name] || []);
                  return (
                    <Card key={acct.name} className="border-border">
                      <CardHeader className="p-3 pb-0">
                        <CardTitle className="text-xs flex items-center gap-1.5">
                          <span>{acct.icon}</span> {acct.name} · {acct.type}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-3">
                        {data.length > 0 ? (
                          <div className="flex items-start gap-3">
                            <div className="w-[140px] h-[140px] flex-shrink-0">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie data={data} dataKey="weight" nameKey="name" cx="50%" cy="50%" outerRadius={55} innerRadius={22}>
                                    {data.map((d, i) => <Cell key={i} fill={CATEGORY_COLORS[d.name] || PIE_COLORS[i % PIE_COLORS.length]} />)}
                                  </Pie>
                                  <Tooltip formatter={(v: number) => `${v}%`} />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>
                            <div className="flex-1 space-y-1 pt-2">
                              {data.map((d, i) => (
                                <div key={i} className="flex items-center justify-between text-[10px]">
                                  <span className="flex items-center gap-1.5">
                                    <span className="w-2 h-2 rounded-sm flex-shrink-0" style={{ backgroundColor: CATEGORY_COLORS[d.name] || PIE_COLORS[i % PIE_COLORS.length] }} />
                                    <span className="text-muted-foreground">{d.name}</span>
                                  </span>
                                  <span className="font-mono text-foreground">{d.weight}%</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center h-[140px] text-muted-foreground text-xs">暂无数据</div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Account summary stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {ACCOUNT_INFO.map(acct => {
                  const items = grouped[acct.name] || [];
                  const stockCount = items.filter(h => !h.ticker.includes("TOTAL") && h.ticker !== "CASH").length;
                  const negCount = items.filter(h => h.is_negative_cost).length;
                  return (
                    <div key={acct.name} className="bg-secondary/30 rounded-lg p-2.5">
                      <p className="text-[10px] font-semibold text-foreground flex items-center gap-1">{acct.icon} {acct.name}</p>
                      <div className="mt-1 space-y-0.5 text-[9px] text-muted-foreground">
                        <p>标的数: {stockCount}</p>
                        <p>负成本: {negCount}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* Single account view */
            <Card className="border-border">
              <CardHeader className="p-4 pb-0">
                <CardTitle className="text-sm flex items-center gap-2">
                  {filteredAccounts[0]?.icon} {activeAccount} · {filteredAccounts[0]?.type}
                </CardTitle>
                <p className="text-[10px] text-muted-foreground">{filteredAccounts[0]?.desc}</p>
              </CardHeader>
              <CardContent className="p-4">
                {(() => {
                  const data = makeCategoryPie(filteredHoldings);
                  if (!data.length) return <p className="text-center text-muted-foreground text-xs py-8">暂无持仓数据</p>;
                  return (
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-[200px] h-[200px] flex-shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={data} dataKey="weight" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={35}
                              label={({ name, weight }) => `${weight}%`} labelLine={{ strokeWidth: 1 }}>
                              {data.map((d, i) => <Cell key={i} fill={CATEGORY_COLORS[d.name] || PIE_COLORS[i % PIE_COLORS.length]} />)}
                            </Pie>
                            <Tooltip formatter={(v: number) => `${v}%`} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex-1 space-y-1.5 w-full">
                        {data.map((d, i) => (
                          <div key={i} className="flex items-center justify-between bg-secondary/30 rounded-lg px-3 py-1.5">
                            <span className="flex items-center gap-2 text-xs">
                              <span className="w-3 h-3 rounded" style={{ backgroundColor: CATEGORY_COLORS[d.name] || PIE_COLORS[i % PIE_COLORS.length] }} />
                              {d.name}
                            </span>
                            <span className="font-mono text-xs font-semibold">{d.weight}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ── Tab 2: Holdings Table ── */}
        <TabsContent value="holdings" className="space-y-4">
          {filteredAccounts.map(acct => {
            const items = activeAccount === "all" ? (grouped[acct.name] || []) : filteredHoldings;
            if (activeAccount !== "all" && acct.name !== activeAccount) return null;
            return (
              <Card key={acct.name} className="border-border overflow-hidden">
                <CardHeader className="p-3 pb-0 flex flex-row items-center justify-between">
                  <CardTitle className="text-sm flex items-center gap-2">
                    {acct.icon} {acct.name}
                    <Badge variant="outline" className="text-[9px]">{acct.type}</Badge>
                    <span className="text-[10px] text-muted-foreground font-normal">{items.length} 个标的</span>
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => setAddingFor(addingFor === acct.name ? null : acct.name)} className="h-6 text-[10px] gap-1">
                    <Plus className="w-3 h-3" /> 添加
                  </Button>
                </CardHeader>
                <CardContent className="p-0 pt-2">
                  {addingFor === acct.name && (
                    <div className="px-3 pb-2">
                      <AddHoldingForm accountName={acct.name} accountType={acct.type} onAdd={onAdd} onCancel={() => setAddingFor(null)} />
                    </div>
                  )}

                  {items.length === 0 ? (
                    <p className="text-center text-muted-foreground text-xs py-6">暂无持仓记录</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-[10px]">代码</TableHead>
                            <TableHead className="text-[10px]">中文名</TableHead>
                            <TableHead className="text-[10px]">板块</TableHead>
                            <TableHead className="text-[10px]">占比%</TableHead>
                            <TableHead className="text-[10px]">成本</TableHead>
                            <TableHead className="text-[10px]">状态</TableHead>
                            <TableHead className="text-[10px]">操作节点</TableHead>
                            <TableHead className="text-[10px]">可信度</TableHead>
                            <TableHead className="text-[10px]">备注</TableHead>
                            <TableHead className="text-[10px] w-12"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {items.map((h: any) => {
                            const cs = COST_STATUS_MAP(h);
                            const buyN = typeof h.buy_nodes === "string" ? JSON.parse(h.buy_nodes || "[]") : (h.buy_nodes || []);
                            const sellN = typeof h.sell_nodes === "string" ? JSON.parse(h.sell_nodes || "[]") : (h.sell_nodes || []);
                            return (
                              <TableRow key={h.id} className={`cursor-pointer hover:bg-secondary/50 ${h.is_negative_cost ? "bg-green-500/5" : ""}`}>
                                <TableCell className="text-xs font-mono font-semibold text-primary" onClick={() => setSelectedHolding(h)}>{h.ticker}</TableCell>
                                <TableCell className="text-xs" onClick={() => setSelectedHolding(h)}>{h.name}</TableCell>
                                <TableCell className="text-xs">
                                  <EditCell value={h.category || ""} onSave={v => onUpdate(h.id, { category: v })} />
                                </TableCell>
                                <TableCell className="text-xs font-mono">
                                  <EditCell value={h.weight_pct ? `${h.weight_pct}%` : h.weight_range || ""} mono onSave={v => {
                                    const num = parseFloat(v.replace("%", ""));
                                    if (!isNaN(num)) onUpdate(h.id, { weight_pct: num, weight_range: null });
                                    else onUpdate(h.id, { weight_range: v, weight_pct: null });
                                  }} />
                                </TableCell>
                                <TableCell className="text-xs">
                                  <span className="flex items-center gap-1">
                                    {h.is_negative_cost && <Badge variant="default" className="text-[7px] px-1 py-0 bg-green-600">负</Badge>}
                                    <EditCell value={h.cost_basis || ""} onSave={v => onUpdate(h.id, { cost_basis: v, is_negative_cost: v.includes("负") })} />
                                  </span>
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline" className={`text-[8px] ${cs.color}`}>{cs.label}</Badge>
                                </TableCell>
                                <TableCell className="text-xs">
                                  <div className="flex flex-wrap gap-0.5">
                                    {buyN.map((n: number, i: number) => (
                                      <Badge key={`b${i}`} className="text-[7px] font-mono bg-green-600 px-1">${n}</Badge>
                                    ))}
                                    {sellN.map((n: number, i: number) => (
                                      <Badge key={`s${i}`} variant="outline" className="text-[7px] font-mono text-red-500 px-1">${n}</Badge>
                                    ))}
                                    {buyN.length === 0 && sellN.length === 0 && <span className="text-muted-foreground text-[9px]">—</span>}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <ConfidenceBadge level={h.confidence_level || "unknown"} />
                                </TableCell>
                                <TableCell className="text-xs text-muted-foreground max-w-[100px] truncate">
                                  <EditCell value={h.notes || ""} onSave={v => onUpdate(h.id, { notes: v })} />
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1">
                                    <button onClick={() => setSelectedHolding(h)} className="text-muted-foreground hover:text-primary">
                                      <Eye className="w-3 h-3" />
                                    </button>
                                    <button onClick={() => onDelete(h.id)} className="text-muted-foreground hover:text-destructive opacity-50 hover:opacity-100">
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </TabsContent>

        {/* ── Tab 3: Operation Nodes ── */}
        <TabsContent value="nodes" className="space-y-4">
          {/* Buy Nodes */}
          <Card className="border-border overflow-hidden">
            <CardHeader className="p-3 pb-0">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-500" /> 买入节点
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[10px]">标的</TableHead>
                    <TableHead className="text-[10px]">账户</TableHead>
                    <TableHead className="text-[10px]">价格</TableHead>
                    <TableHead className="text-[10px]">状态</TableHead>
                    <TableHead className="text-[10px]">备注</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHoldings
                    .filter(h => { const n = typeof h.buy_nodes === "string" ? JSON.parse(h.buy_nodes || "[]") : (h.buy_nodes || []); return n.length > 0; })
                    .map((h: any) => {
                      const nodes = typeof h.buy_nodes === "string" ? JSON.parse(h.buy_nodes || "[]") : (h.buy_nodes || []);
                      return nodes.map((n: number, i: number) => (
                        <TableRow key={`${h.id}-${i}`}>
                          <TableCell className="text-xs font-mono font-semibold text-primary cursor-pointer" onClick={() => setSelectedHolding(h)}>{h.ticker}</TableCell>
                          <TableCell className="text-xs">{h.account_name}</TableCell>
                          <TableCell><Badge className="text-[9px] font-mono bg-green-600">${n}</Badge></TableCell>
                          <TableCell><Badge variant="outline" className="text-[8px]">待触发</Badge></TableCell>
                          <TableCell className="text-xs text-muted-foreground">{h.notes || "—"}</TableCell>
                        </TableRow>
                      ));
                    })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Sell Nodes */}
          <Card className="border-border overflow-hidden">
            <CardHeader className="p-3 pb-0">
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-red-500" /> 减仓节点
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[10px]">标的</TableHead>
                    <TableHead className="text-[10px]">账户</TableHead>
                    <TableHead className="text-[10px]">价格</TableHead>
                    <TableHead className="text-[10px]">状态</TableHead>
                    <TableHead className="text-[10px]">备注</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHoldings
                    .filter(h => { const n = typeof h.sell_nodes === "string" ? JSON.parse(h.sell_nodes || "[]") : (h.sell_nodes || []); return n.length > 0; })
                    .map((h: any) => {
                      const nodes = typeof h.sell_nodes === "string" ? JSON.parse(h.sell_nodes || "[]") : (h.sell_nodes || []);
                      return nodes.map((n: number, i: number) => (
                        <TableRow key={`${h.id}-${i}`}>
                          <TableCell className="text-xs font-mono font-semibold text-primary cursor-pointer" onClick={() => setSelectedHolding(h)}>{h.ticker}</TableCell>
                          <TableCell className="text-xs">{h.account_name}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[9px] font-mono text-red-500">${n}</Badge></TableCell>
                          <TableCell><Badge variant="outline" className="text-[8px]">待触发</Badge></TableCell>
                          <TableCell className="text-xs text-muted-foreground">{h.notes || "—"}</TableCell>
                        </TableRow>
                      ));
                    })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Key Operations */}
          <Card className="border-border">
            <CardHeader className="p-3 pb-0">
              <CardTitle className="text-sm flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-accent" /> 重要操作参考
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 space-y-1.5">
              {KEY_OPERATIONS.map((op, i) => (
                <div key={i} className="flex items-start gap-2 bg-secondary/30 rounded-lg px-3 py-2">
                  <Badge variant="outline" className="text-[9px] font-mono flex-shrink-0 mt-0.5">{op.ticker}</Badge>
                  <div className="flex-1">
                    <span className="text-xs font-semibold text-foreground">{op.action}</span>
                    <p className="text-[10px] text-muted-foreground">{op.note}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── Tab 4: Cost Tracking ── */}
        <TabsContent value="cost" className="space-y-4">
          <Card className="border-border overflow-hidden">
            <CardHeader className="p-3 pb-0">
              <CardTitle className="text-sm flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-green-500" /> 负成本标的 💎
              </CardTitle>
              <p className="text-[10px] text-muted-foreground">已通过做T/减仓实现负成本的持仓</p>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[10px]">代码</TableHead>
                    <TableHead className="text-[10px]">名称</TableHead>
                    <TableHead className="text-[10px]">账户</TableHead>
                    <TableHead className="text-[10px]">占比</TableHead>
                    <TableHead className="text-[10px]">成本说明</TableHead>
                    <TableHead className="text-[10px]">可信度</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHoldings
                    .filter(h => h.is_negative_cost)
                    .map((h: any) => (
                      <TableRow key={h.id} className="bg-green-500/5 cursor-pointer" onClick={() => setSelectedHolding(h)}>
                        <TableCell className="text-xs font-mono font-semibold text-green-600">{h.ticker}</TableCell>
                        <TableCell className="text-xs">{h.name}</TableCell>
                        <TableCell className="text-xs">{h.account_name}</TableCell>
                        <TableCell className="text-xs font-mono">{h.weight_pct ? `${h.weight_pct}%` : h.weight_range || "—"}</TableCell>
                        <TableCell className="text-xs"><EditCell value={h.cost_basis || "负成本"} onSave={v => onUpdate(h.id, { cost_basis: v })} /></TableCell>
                        <TableCell><ConfidenceBadge level={h.confidence_level || "unknown"} /></TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="border-border overflow-hidden">
            <CardHeader className="p-3 pb-0">
              <CardTitle className="text-sm flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-accent" /> 正成本标的
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 pt-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[10px]">代码</TableHead>
                    <TableHead className="text-[10px]">名称</TableHead>
                    <TableHead className="text-[10px]">账户</TableHead>
                    <TableHead className="text-[10px]">成本</TableHead>
                    <TableHead className="text-[10px]">可信度</TableHead>
                    <TableHead className="text-[10px]">备注</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredHoldings
                    .filter(h => !h.is_negative_cost && h.cost_basis)
                    .map((h: any) => (
                      <TableRow key={h.id} className="cursor-pointer" onClick={() => setSelectedHolding(h)}>
                        <TableCell className="text-xs font-mono font-semibold">{h.ticker}</TableCell>
                        <TableCell className="text-xs">{h.name}</TableCell>
                        <TableCell className="text-xs">{h.account_name}</TableCell>
                        <TableCell className="text-xs font-mono"><EditCell value={h.cost_basis || ""} onSave={v => onUpdate(h.id, { cost_basis: v })} mono /></TableCell>
                        <TableCell><ConfidenceBadge level={h.confidence_level || "unknown"} /></TableCell>
                        <TableCell className="text-xs text-muted-foreground">{h.notes || "—"}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Stock Detail Modal */}
      {selectedHolding && (
        <StockDetailCard
          holding={selectedHolding}
          onUpdate={async (id, updates) => { await onUpdate(id, updates); setSelectedHolding((prev: any) => prev ? { ...prev, ...updates } : null); }}
          onClose={() => setSelectedHolding(null)}
        />
      )}
    </div>
  );
}
