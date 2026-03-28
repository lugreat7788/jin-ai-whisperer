import { useState, useMemo } from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Pencil, Check, X, Plus, Trash2, TrendingUp, TrendingDown,
  Briefcase, BarChart3, Target, DollarSign, AlertTriangle,
} from "lucide-react";
import { ACCOUNT_INFO, KEY_OPERATIONS } from "@/lib/portfolio-baseline";
import { toast } from "sonner";

const PIE_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--accent))",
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

interface Props {
  holdings: any[];
  onUpdate: (id: string, updates: Record<string, any>) => Promise<void>;
  onAdd: (holding: any) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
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
            account_name: accountName,
            account_type: accountType,
            ticker, name,
            weight_pct: weightPct ? parseFloat(weightPct) : null,
            cost_basis: costBasis || null,
            category: category || null,
            is_negative_cost: costBasis?.includes("负") ?? false,
          });
          onCancel();
        }} className="h-7 text-xs">添加</Button>
      </div>
    </div>
  );
}

export function PortfolioDashboard({ holdings, onUpdate, onAdd, onDelete }: Props) {
  const [addingFor, setAddingFor] = useState<string | null>(null);

  // Group by account
  const grouped = useMemo(() => {
    const map: Record<string, any[]> = {};
    for (const acct of ACCOUNT_INFO) map[acct.name] = [];
    for (const h of holdings) {
      const key = h.account_name;
      if (!map[key]) map[key] = [];
      map[key].push(h);
    }
    return map;
  }, [holdings]);

  // Per-account pie data (only items with weight_pct)
  const makeAccountPie = (items: any[]) =>
    items
      .filter(h => h.weight_pct && !h.ticker.includes("TOTAL") && h.ticker !== "CASH")
      .map(h => ({ name: h.ticker, weight: h.weight_pct }));

  // Summary pie by category
  const summaryByCategory = useMemo(() => {
    const catMap: Record<string, number> = {};
    for (const h of holdings) {
      if (!h.weight_pct || h.ticker.includes("TOTAL")) continue;
      const cat = h.category || "其他";
      catMap[cat] = (catMap[cat] || 0) + h.weight_pct;
    }
    return Object.entries(catMap)
      .map(([name, weight]) => ({ name, weight: Math.round(weight * 10) / 10 }))
      .sort((a, b) => b.weight - a.weight);
  }, [holdings]);

  // Summary pie by account
  const summaryByAccount = useMemo(() => {
    const accMap: Record<string, number> = {};
    for (const h of holdings) {
      if (!h.weight_pct || h.ticker.includes("TOTAL") || h.ticker === "CASH") continue;
      accMap[h.account_name] = (accMap[h.account_name] || 0) + h.weight_pct;
    }
    return Object.entries(accMap)
      .map(([name, weight]) => ({ name, weight: Math.round(weight * 10) / 10 }))
      .sort((a, b) => b.weight - a.weight);
  }, [holdings]);

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="bg-card border border-border rounded-xl p-4 mb-6">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-foreground">金渐成实时持仓看板</h2>
            <p className="text-[10px] text-muted-foreground">基于公众号文章解析 · 持续更新 · 可手动修正</p>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {ACCOUNT_INFO.map(acct => (
            <div key={acct.name} className="bg-secondary/50 rounded-lg p-2.5 text-center">
              <span className="text-lg">{acct.icon}</span>
              <p className="text-[10px] font-semibold text-foreground mt-0.5">{acct.name}</p>
              <p className="text-[9px] text-muted-foreground">{acct.type}</p>
            </div>
          ))}
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="w-full grid grid-cols-4 mb-4">
          <TabsTrigger value="overview" className="gap-1 text-[10px] sm:text-xs">
            <BarChart3 className="w-3.5 h-3.5" /> 全局概览
          </TabsTrigger>
          <TabsTrigger value="accounts" className="gap-1 text-[10px] sm:text-xs">
            <Briefcase className="w-3.5 h-3.5" /> 分账户持仓
          </TabsTrigger>
          <TabsTrigger value="nodes" className="gap-1 text-[10px] sm:text-xs">
            <Target className="w-3.5 h-3.5" /> 操作节点
          </TabsTrigger>
          <TabsTrigger value="cost" className="gap-1 text-[10px] sm:text-xs">
            <DollarSign className="w-3.5 h-3.5" /> 成本追踪
          </TabsTrigger>
        </TabsList>

        {/* ── Tab 1: Overview ── */}
        <TabsContent value="overview" className="space-y-4">
          {/* Pie Charts Grid */}
          <div className="grid grid-cols-2 gap-3">
            {ACCOUNT_INFO.map(acct => {
              const data = makeAccountPie(grouped[acct.name] || []);
              if (!data.length) return (
                <div key={acct.name} className="bg-secondary/30 rounded-xl p-4 flex flex-col items-center justify-center min-h-[200px]">
                  <span className="text-2xl mb-2">{acct.icon}</span>
                  <p className="text-xs text-muted-foreground">{acct.name}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">暂无持仓数据</p>
                </div>
              );
              return (
                <div key={acct.name} className="bg-card border border-border rounded-xl p-3">
                  <p className="text-xs font-semibold text-foreground text-center mb-1 flex items-center justify-center gap-1">
                    <span>{acct.icon}</span> {acct.name}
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
            })}
          </div>

          {/* Summary Charts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-card border border-border rounded-xl p-3">
              <p className="text-xs font-semibold text-foreground text-center mb-1">📊 按板块汇总</p>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={summaryByCategory} dataKey="weight" nameKey="name" cx="50%" cy="50%" outerRadius={55} innerRadius={25}
                      label={({ name, weight }) => `${name} ${weight}%`} labelLine={{ strokeWidth: 1 }}>
                      {summaryByCategory.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-3">
              <p className="text-xs font-semibold text-foreground text-center mb-1">📊 按账户汇总</p>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={summaryByAccount} dataKey="weight" nameKey="name" cx="50%" cy="50%" outerRadius={55} innerRadius={25}
                      label={({ name, weight }) => `${name} ${weight}%`} labelLine={{ strokeWidth: 1 }}>
                      {summaryByAccount.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* ── Tab 2: Per-Account Holdings ── */}
        <TabsContent value="accounts" className="space-y-4">
          {ACCOUNT_INFO.map(acct => {
            const items = grouped[acct.name] || [];
            return (
              <div key={acct.name} className="bg-card border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                    <span>{acct.icon}</span> {acct.name}
                    <Badge variant="outline" className="text-[9px]">{acct.type}</Badge>
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">{items.length} 个标的</span>
                    <Button variant="ghost" size="sm" onClick={() => setAddingFor(addingFor === acct.name ? null : acct.name)} className="h-6 text-[10px] gap-1">
                      <Plus className="w-3 h-3" /> 添加
                    </Button>
                  </div>
                </div>

                {addingFor === acct.name && (
                  <div className="px-4 py-3 border-b border-border">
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
                          <TableHead className="text-xs">代码</TableHead>
                          <TableHead className="text-xs">名称</TableHead>
                          <TableHead className="text-xs">占比</TableHead>
                          <TableHead className="text-xs">成本</TableHead>
                          <TableHead className="text-xs">板块</TableHead>
                          <TableHead className="text-xs">买入节点</TableHead>
                          <TableHead className="text-xs">减仓节点</TableHead>
                          <TableHead className="text-xs">备注</TableHead>
                          <TableHead className="text-xs w-8"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {items.map((h: any) => (
                          <TableRow key={h.id} className={h.is_negative_cost ? "bg-green-500/5" : ""}>
                            <TableCell className="text-xs font-mono font-semibold text-primary">{h.ticker}</TableCell>
                            <TableCell className="text-xs">{h.name}</TableCell>
                            <TableCell className="text-xs font-mono">
                              <EditCell
                                value={h.weight_pct ? `${h.weight_pct}%` : h.weight_range || ""}
                                mono
                                onSave={v => {
                                  const num = parseFloat(v.replace("%", ""));
                                  if (!isNaN(num)) onUpdate(h.id, { weight_pct: num, weight_range: null });
                                  else onUpdate(h.id, { weight_range: v, weight_pct: null });
                                }}
                              />
                            </TableCell>
                            <TableCell className="text-xs">
                              <span className="flex items-center gap-1">
                                {h.is_negative_cost && <Badge variant="default" className="text-[8px] px-1 py-0 bg-green-600">负</Badge>}
                                <EditCell value={h.cost_basis || ""} onSave={v => onUpdate(h.id, { cost_basis: v, is_negative_cost: v.includes("负") })} />
                              </span>
                            </TableCell>
                            <TableCell className="text-xs">
                              <EditCell value={h.category || ""} onSave={v => onUpdate(h.id, { category: v })} />
                            </TableCell>
                            <TableCell className="text-xs font-mono">
                              {(() => {
                                const nodes = typeof h.buy_nodes === "string" ? JSON.parse(h.buy_nodes || "[]") : (h.buy_nodes || []);
                                return nodes.length ? (
                                  <div className="flex flex-wrap gap-1">
                                    {nodes.map((n: number, i: number) => (
                                      <Badge key={i} variant="secondary" className="text-[9px] font-mono">${n}</Badge>
                                    ))}
                                  </div>
                                ) : <span className="text-muted-foreground text-[10px]">—</span>;
                              })()}
                            </TableCell>
                            <TableCell className="text-xs font-mono">
                              {(() => {
                                const nodes = typeof h.sell_nodes === "string" ? JSON.parse(h.sell_nodes || "[]") : (h.sell_nodes || []);
                                return nodes.length ? (
                                  <div className="flex flex-wrap gap-1">
                                    {nodes.map((n: number, i: number) => (
                                      <Badge key={i} variant="outline" className="text-[9px] font-mono text-red-500">${n}</Badge>
                                    ))}
                                  </div>
                                ) : <span className="text-muted-foreground text-[10px]">—</span>;
                              })()}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground max-w-[150px]">
                              <EditCell value={h.notes || ""} onSave={v => onUpdate(h.id, { notes: v })} />
                            </TableCell>
                            <TableCell>
                              <button onClick={() => onDelete(h.id)} className="text-muted-foreground hover:text-destructive opacity-50 hover:opacity-100 transition-opacity">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            );
          })}
        </TabsContent>

        {/* ── Tab 3: Operation Nodes ── */}
        <TabsContent value="nodes" className="space-y-4">
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" /> 关键操作节点速查
            </h3>
            <p className="text-[10px] text-muted-foreground mb-3">基于文章解析的买入/减仓价格节点，可手动修正</p>
          </div>

          {/* Buy Nodes */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-green-500" /> 买入节点
              </h3>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">标的</TableHead>
                  <TableHead className="text-xs">账户</TableHead>
                  <TableHead className="text-xs">买入价格</TableHead>
                  <TableHead className="text-xs">备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings
                  .filter(h => {
                    const nodes = typeof h.buy_nodes === "string" ? JSON.parse(h.buy_nodes || "[]") : (h.buy_nodes || []);
                    return nodes.length > 0;
                  })
                  .map((h: any) => {
                    const nodes = typeof h.buy_nodes === "string" ? JSON.parse(h.buy_nodes || "[]") : (h.buy_nodes || []);
                    return (
                      <TableRow key={h.id}>
                        <TableCell className="text-xs font-mono font-semibold text-primary">{h.ticker}</TableCell>
                        <TableCell className="text-xs">{h.account_name}</TableCell>
                        <TableCell className="text-xs font-mono">
                          <div className="flex flex-wrap gap-1">
                            {nodes.map((n: number, i: number) => (
                              <Badge key={i} className="text-[9px] font-mono bg-green-600">${n}</Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{h.notes || "—"}</TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>

          {/* Sell Nodes */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-red-500" /> 减仓节点
              </h3>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">标的</TableHead>
                  <TableHead className="text-xs">账户</TableHead>
                  <TableHead className="text-xs">减仓价格</TableHead>
                  <TableHead className="text-xs">备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings
                  .filter(h => {
                    const nodes = typeof h.sell_nodes === "string" ? JSON.parse(h.sell_nodes || "[]") : (h.sell_nodes || []);
                    return nodes.length > 0;
                  })
                  .map((h: any) => {
                    const nodes = typeof h.sell_nodes === "string" ? JSON.parse(h.sell_nodes || "[]") : (h.sell_nodes || []);
                    return (
                      <TableRow key={h.id}>
                        <TableCell className="text-xs font-mono font-semibold text-primary">{h.ticker}</TableCell>
                        <TableCell className="text-xs">{h.account_name}</TableCell>
                        <TableCell className="text-xs font-mono">
                          <div className="flex flex-wrap gap-1">
                            {nodes.map((n: number, i: number) => (
                              <Badge key={i} variant="outline" className="text-[9px] font-mono text-red-500">${n}</Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{h.notes || "—"}</TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>

          {/* Key Operations Reference */}
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-accent" /> 重要操作参考
            </h3>
            <div className="space-y-2">
              {KEY_OPERATIONS.map((op, i) => (
                <div key={i} className="flex items-start gap-2 bg-secondary/30 rounded-lg px-3 py-2">
                  <Badge variant="outline" className="text-[9px] font-mono flex-shrink-0 mt-0.5">{op.ticker}</Badge>
                  <div className="flex-1">
                    <span className="text-xs font-semibold text-foreground">{op.action}</span>
                    <p className="text-[10px] text-muted-foreground">{op.note}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* ── Tab 4: Cost Tracking ── */}
        <TabsContent value="cost" className="space-y-4">
          {/* Negative Cost Holdings */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-green-500" /> 负成本标的 💎
              </h3>
              <p className="text-[10px] text-muted-foreground mt-0.5">已通过做T/减仓实现负成本的持仓</p>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">代码</TableHead>
                  <TableHead className="text-xs">名称</TableHead>
                  <TableHead className="text-xs">账户</TableHead>
                  <TableHead className="text-xs">占比</TableHead>
                  <TableHead className="text-xs">成本说明</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings
                  .filter(h => h.is_negative_cost)
                  .map((h: any) => (
                    <TableRow key={h.id} className="bg-green-500/5">
                      <TableCell className="text-xs font-mono font-semibold text-green-600">{h.ticker}</TableCell>
                      <TableCell className="text-xs">{h.name}</TableCell>
                      <TableCell className="text-xs">{h.account_name}</TableCell>
                      <TableCell className="text-xs font-mono">{h.weight_pct ? `${h.weight_pct}%` : h.weight_range || "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <EditCell value={h.cost_basis || "负成本"} onSave={v => onUpdate(h.id, { cost_basis: v })} />
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>

          {/* Non-negative Cost Holdings */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-accent" /> 正成本标的
              </h3>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">代码</TableHead>
                  <TableHead className="text-xs">名称</TableHead>
                  <TableHead className="text-xs">账户</TableHead>
                  <TableHead className="text-xs">成本</TableHead>
                  <TableHead className="text-xs">备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings
                  .filter(h => !h.is_negative_cost && h.cost_basis)
                  .map((h: any) => (
                    <TableRow key={h.id}>
                      <TableCell className="text-xs font-mono font-semibold">{h.ticker}</TableCell>
                      <TableCell className="text-xs">{h.name}</TableCell>
                      <TableCell className="text-xs">{h.account_name}</TableCell>
                      <TableCell className="text-xs font-mono">
                        <EditCell value={h.cost_basis || ""} onSave={v => onUpdate(h.id, { cost_basis: v })} mono />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{h.notes || "—"}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
