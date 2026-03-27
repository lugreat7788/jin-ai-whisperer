import { useState, useEffect } from "react";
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
import { TrendingUp, TrendingDown, AlertTriangle, BarChart3, ListOrdered, Activity } from "lucide-react";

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

interface Order {
  id: string;
  symbol: string;
  side: "BUY" | "SELL";
  price: number;
  status: "PENDING" | "TRIGGERED" | "SUGGESTED";
  note?: string;
}

interface PortfolioDetail {
  name: string;
  symbol?: string;
  weight: number;
  category?: string;
}

interface ParsedData {
  orders?: Order[];
  portfolio_chart_data?: {
    index_weight?: number;
    stock_weight?: number;
    bond_weight?: number;
    details?: PortfolioDetail[];
  };
  market_monitor?: {
    sp500_support?: number | number[];
    sp500_action_zone?: number[] | string;
    nasdaq_support?: number | number[];
    nasdaq_correction_zone?: string;
    vix_info?: string;
  };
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

export function ParsedDashboard({ markdown, parsedJson, noteId, userId }: Props) {
  const [orders, setOrders] = useState<Order[]>(parsedJson?.orders || []);
  const data = parsedJson;

  useEffect(() => {
    if (parsedJson?.orders) setOrders(parsedJson.orders);
  }, [parsedJson]);

  // Save orders to DB
  const saveOrdersToDB = async (updatedOrders: Order[]) => {
    if (!noteId || !userId) return;
    // Delete existing then re-insert
    await (supabase as any).from("parsed_orders").delete().eq("note_id", noteId);
    const rows = updatedOrders.map((o) => ({
      note_id: noteId,
      user_id: userId,
      order_id: o.id,
      symbol: o.symbol,
      side: o.side,
      trigger_price: o.price,
      status: o.status,
      notes: o.note || null,
    }));
    if (rows.length) {
      const { error } = await (supabase as any).from("parsed_orders").insert(rows);
      if (error) console.error("Save orders error:", error);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    const updated = orders.map((o) =>
      o.id === orderId ? { ...o, status: newStatus as Order["status"] } : o
    );
    setOrders(updated);
    await saveOrdersToDB(updated);
    toast.success(`订单 ${orderId} 状态已更新为 ${STATUS_LABELS[newStatus]?.label}`);
  };

  // Build pie chart data with "Other" fill
  const pieData = (() => {
    const details = data?.portfolio_chart_data?.details || [];
    if (!details.length) return [];
    const total = details.reduce((s, d) => s + (d.weight || 0), 0);
    const items = details.filter((d) => d.symbol !== "OTHER" && d.name !== "Other/未指定");
    if (total < 100) {
      items.push({ name: "Other/未指定", weight: Math.round((100 - total) * 100) / 100, category: "其他" });
    }
    return items;
  })();

  const formatSupport = (v: number | number[] | string | undefined): string => {
    if (v === undefined || v === null) return "N/A";
    if (Array.isArray(v)) return v.join(", ");
    return String(v);
  };

  return (
    <Tabs defaultValue="dashboard" className="w-full">
      <TabsList className="w-full grid grid-cols-3 mb-4">
        <TabsTrigger value="dashboard" className="gap-1.5 text-xs">
          <BarChart3 className="w-3.5 h-3.5" /> 看板
        </TabsTrigger>
        <TabsTrigger value="orders" className="gap-1.5 text-xs">
          <ListOrdered className="w-3.5 h-3.5" /> 挂单
        </TabsTrigger>
        <TabsTrigger value="report" className="gap-1.5 text-xs">
          <Activity className="w-3.5 h-3.5" /> 报告
        </TabsTrigger>
      </TabsList>

      {/* Dashboard Tab */}
      <TabsContent value="dashboard" className="space-y-4">
        {/* Portfolio Pie Chart */}
        {pieData.length > 0 && (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-primary" /> 资产配置占比
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="weight"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ name, weight }) => `${name} ${weight}%`}
                    labelLine={true}
                  >
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => `${v}%`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Market Monitor */}
        {data?.market_monitor && (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Activity className="w-4 h-4 text-accent" /> 市场监控
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1">S&P 500 支撑位</p>
                <p className="text-sm font-mono font-semibold text-foreground">
                  {formatSupport(data.market_monitor.sp500_support)}
                </p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1">S&P 500 加仓区间</p>
                <p className="text-sm font-mono font-semibold text-foreground">
                  {formatSupport(data.market_monitor.sp500_action_zone)}
                </p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1">Nasdaq 支撑位</p>
                <p className="text-sm font-mono font-semibold text-foreground">
                  {formatSupport(data.market_monitor.nasdaq_support)}
                </p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-[10px] text-muted-foreground mb-1 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> VIX / 情绪
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {data.market_monitor.vix_info || "N/A"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Execution Tracking */}
        {data?.execution_tracking && (
          <div className="bg-card border border-border rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> 机哥操作追踪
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
              {data.execution_tracking.sentiment && (
                <div>
                  <p className="text-[10px] text-muted-foreground mb-1.5 font-semibold">💭 心态与预期</p>
                  <p className="text-xs text-foreground bg-secondary/30 rounded px-2 py-1">
                    {data.execution_tracking.sentiment}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </TabsContent>

      {/* Orders Tab */}
      <TabsContent value="orders">
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ListOrdered className="w-4 h-4 text-primary" /> 交易指令清单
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
                  <TableHead className="text-xs">方向</TableHead>
                  <TableHead className="text-xs">触发价</TableHead>
                  <TableHead className="text-xs">状态</TableHead>
                  <TableHead className="text-xs">备注</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="text-xs font-mono">{o.id}</TableCell>
                    <TableCell className="text-xs font-semibold">{o.symbol}</TableCell>
                    <TableCell>
                      <Badge variant={o.side === "BUY" ? "default" : "destructive"} className="text-[10px]">
                        {o.side === "BUY" ? (
                          <><TrendingUp className="w-3 h-3 mr-0.5" /> 加仓</>
                        ) : (
                          <><TrendingDown className="w-3 h-3 mr-0.5" /> 减仓</>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs font-mono">${o.price}</TableCell>
                    <TableCell>
                      <Select
                        value={o.status}
                        onValueChange={(v) => updateOrderStatus(o.id, v)}
                      >
                        <SelectTrigger className="h-7 w-24 text-[10px]">
                          <SelectValue />
                        </SelectTrigger>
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
      </TabsContent>

      {/* Report Tab */}
      <TabsContent value="report">
        <div className="chat-markdown text-sm bg-card border border-border rounded-xl p-5">
          <ReactMarkdown>{markdown}</ReactMarkdown>
        </div>
      </TabsContent>
    </Tabs>
  );
}
