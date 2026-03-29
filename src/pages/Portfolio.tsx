import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { AuthDialog } from "@/components/AuthDialog";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PortfolioDashboard } from "@/components/PortfolioDashboard";
import { PortfolioTimeline } from "@/components/PortfolioTimeline";
import { BASELINE_HOLDINGS, ACCOUNT_INFO } from "@/lib/portfolio-baseline";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp, ClipboardList, Loader2, Briefcase, RefreshCw,
  Clock, FileText,
} from "lucide-react";

export default function Portfolio() {
  const { user, signIn, signUp } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [holdings, setHoldings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);
  const [importLogs, setImportLogs] = useState<any[]>([]);

  const loadHoldings = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    const { data, error } = await supabase
      .from("portfolio_holdings" as any)
      .select("*")
      .eq("user_id", user.id)
      .order("account_name")
      .order("weight_pct", { ascending: false, nullsFirst: false });

    if (error) {
      console.error("Load holdings error:", error);
      toast.error("加载持仓数据失败");
    } else if (data && data.length > 0) {
      setHoldings(data);
    } else {
      await seedBaseline();
    }
    setLoading(false);
  }, [user]);

  const loadImportLogs = useCallback(async () => {
    if (!user) return;
    const { data } = await (supabase as any)
      .from("import_logs")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);
    if (data) {
      setImportLogs(data.map((l: any) => ({
        id: l.id,
        date: l.article_date || l.created_at?.slice(0, 10),
        title: l.article_title || l.source_filename || "导入记录",
        type: l.import_type === "manual" ? "manual" : "import",
        statsNew: l.stats_new || 0,
        statsUpdated: l.stats_updated || 0,
        isUndone: l.is_undone || false,
        changes: l.changes || [],
      })));
    }
  }, [user]);

  const seedBaseline = async () => {
    if (!user) return;
    setInitializing(true);
    const rows = BASELINE_HOLDINGS.map(h => ({
      user_id: user.id,
      account_name: h.account_name,
      account_type: h.account_type,
      ticker: h.ticker,
      name: h.name,
      weight_pct: h.weight_pct ?? null,
      weight_range: h.weight_range ?? null,
      cost_basis: h.cost_basis ?? null,
      buy_nodes: h.buy_nodes ? JSON.stringify(h.buy_nodes) : "[]",
      sell_nodes: h.sell_nodes ? JSON.stringify(h.sell_nodes) : "[]",
      notes: h.notes ?? null,
      category: h.category ?? null,
      is_negative_cost: h.is_negative_cost ?? false,
      confidence_level: h.confidence_level ?? "unknown",
      source_date: h.source_date ?? null,
      holding_logic: h.holding_logic ?? null,
      cost_history: h.cost_history ? JSON.stringify(h.cost_history) : "[]",
    }));

    const { data, error } = await (supabase as any)
      .from("portfolio_holdings")
      .insert(rows)
      .select("*");

    if (error) {
      console.error("Seed baseline error:", error);
      toast.error("初始化基线数据失败");
    } else {
      setHoldings(data || []);
      toast.success("已初始化金渐成持仓基线数据");
    }
    setInitializing(false);
  };

  useEffect(() => { loadHoldings(); loadImportLogs(); }, [loadHoldings, loadImportLogs]);

  const handleAuth = async (email: string, password: string, isSignUp: boolean) => {
    if (isSignUp) await signUp(email, password);
    else await signIn(email, password);
  };

  const handleUpdate = async (id: string, updates: Record<string, any>) => {
    // If manual edit, mark override and add to history
    const existing = holdings.find(h => h.id === id);
    const historyEntry = existing ? {
      date: new Date().toISOString().slice(0, 10),
      source: "manual",
      field: Object.keys(updates)[0],
      old_value: existing[Object.keys(updates)[0]],
      new_value: Object.values(updates)[0],
      change_reason: "手动修正",
      updated_by: "manual",
    } : null;

    const existHistory = existing?.cost_history
      ? (typeof existing.cost_history === "string" ? JSON.parse(existing.cost_history) : existing.cost_history)
      : [];

    const finalUpdates: any = {
      ...updates,
      updated_at: new Date().toISOString(),
      manual_override: true,
    };
    if (historyEntry) {
      finalUpdates.cost_history = JSON.stringify([...existHistory, historyEntry]);
    }

    const { error } = await (supabase as any)
      .from("portfolio_holdings")
      .update(finalUpdates)
      .eq("id", id);

    if (error) {
      toast.error("更新失败");
      return;
    }
    setHoldings(prev => prev.map(h => h.id === id ? { ...h, ...finalUpdates } : h));
  };

  const handleAdd = async (holding: any) => {
    if (!user) return;
    const { data, error } = await (supabase as any)
      .from("portfolio_holdings")
      .insert({ ...holding, user_id: user.id })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") toast.error("该账户下已存在此标的");
      else toast.error("添加失败");
      return;
    }
    setHoldings(prev => [...prev, data]);
    toast.success(`已添加 ${holding.ticker}`);
  };

  const handleDelete = async (id: string) => {
    // Soft delete - mark as cleared instead of hard delete
    const { error } = await (supabase as any)
      .from("portfolio_holdings")
      .update({ status: "cleared", updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      toast.error("操作失败");
      return;
    }
    setHoldings(prev => prev.map(h => h.id === id ? { ...h, status: "cleared" } : h));
    toast.success("已标记为已清仓（可在筛选器中恢复）");
  };

  const handleUndoImport = async (logId: string) => {
    const log = importLogs.find(l => l.id === logId);
    if (!log) return;

    // Mark as undone
    await (supabase as any)
      .from("import_logs")
      .update({ is_undone: true, undo_at: new Date().toISOString() })
      .eq("id", logId);

    toast.success("已撤销该次导入");
    loadImportLogs();
    loadHoldings();
  };

  // Filter out cleared holdings unless showing them
  const [showCleared, setShowCleared] = useState(false);
  const visibleHoldings = showCleared ? holdings : holdings.filter(h => h.status !== "cleared");

  return (
    <>
      <div className="flex flex-col h-screen max-h-screen overflow-hidden w-full">
        <header className="flex-shrink-0 border-b border-border px-4 py-3 flex items-center justify-between bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
            <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-base font-semibold font-display text-foreground">金渐成 · 持仓看板</h1>
              <p className="text-xs text-muted-foreground">18年美股实战持仓跟踪 · 学习工具</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => { loadHoldings(); loadImportLogs(); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              title="刷新数据"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setShowCleared(!showCleared)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors ${showCleared ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary"}`}
            >
              {showCleared ? "隐藏已清仓" : "显示已清仓"}
            </button>
            <Link to="/" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <TrendingUp className="w-3.5 h-3.5" /> 投资助手
            </Link>
            <Link to="/note-parser" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
              <ClipboardList className="w-3.5 h-3.5" /> 笔记解析
            </Link>
            {!user && (
              <button onClick={() => setAuthOpen(true)} className="px-3 py-1.5 rounded-lg text-xs bg-primary text-primary-foreground hover:opacity-90 transition-opacity">
                登录
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6">
          {!user ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Briefcase className="w-12 h-12 text-muted-foreground mb-4" />
              <h2 className="text-lg font-semibold text-foreground mb-2">请先登录</h2>
              <p className="text-sm text-muted-foreground mb-4">登录后可查看和管理金渐成持仓看板</p>
              <button onClick={() => setAuthOpen(true)} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:opacity-90">
                登录 / 注册
              </button>
            </div>
          ) : loading || initializing ? (
            <div className="flex flex-col items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-primary mb-3" />
              <p className="text-sm text-muted-foreground">{initializing ? "正在初始化基线持仓数据..." : "加载中..."}</p>
            </div>
          ) : (
            <Tabs defaultValue="dashboard" className="w-full">
              <TabsList className="w-full grid grid-cols-2 mb-4">
                <TabsTrigger value="dashboard" className="gap-1 text-xs">
                  <Briefcase className="w-3.5 h-3.5" /> 持仓看板
                </TabsTrigger>
                <TabsTrigger value="timeline" className="gap-1 text-xs">
                  <Clock className="w-3.5 h-3.5" /> 时间线与日志
                </TabsTrigger>
              </TabsList>

              <TabsContent value="dashboard">
                <PortfolioDashboard
                  holdings={visibleHoldings}
                  onUpdate={handleUpdate}
                  onAdd={handleAdd}
                  onDelete={handleDelete}
                />
              </TabsContent>

              <TabsContent value="timeline">
                <PortfolioTimeline
                  importLogs={importLogs}
                  holdings={visibleHoldings}
                  onUndoImport={handleUndoImport}
                />
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} onAuth={handleAuth} />
    </>
  );
}
