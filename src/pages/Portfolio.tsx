import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { AuthDialog } from "@/components/AuthDialog";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { PortfolioDashboard } from "@/components/PortfolioDashboard";
import { BASELINE_HOLDINGS, ACCOUNT_INFO } from "@/lib/portfolio-baseline";
import {
  TrendingUp, ClipboardList, Loader2, Briefcase, RefreshCw,
} from "lucide-react";

export default function Portfolio() {
  const { user, signIn, signUp } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);
  const [holdings, setHoldings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [initializing, setInitializing] = useState(false);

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
      // First time: seed baseline data
      await seedBaseline();
    }
    setLoading(false);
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

  useEffect(() => { loadHoldings(); }, [loadHoldings]);

  const handleAuth = async (email: string, password: string, isSignUp: boolean) => {
    if (isSignUp) await signUp(email, password);
    else await signIn(email, password);
  };

  const handleUpdate = async (id: string, updates: Record<string, any>) => {
    const { error } = await (supabase as any)
      .from("portfolio_holdings")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) {
      toast.error("更新失败");
      return;
    }
    setHoldings(prev => prev.map(h => h.id === id ? { ...h, ...updates } : h));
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
    const { error } = await (supabase as any)
      .from("portfolio_holdings")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("删除失败");
      return;
    }
    setHoldings(prev => prev.filter(h => h.id !== id));
    toast.success("已删除");
  };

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
              onClick={loadHoldings}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              title="刷新数据"
            >
              <RefreshCw className="w-3.5 h-3.5" />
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
            <PortfolioDashboard
              holdings={holdings}
              onUpdate={handleUpdate}
              onAdd={handleAdd}
              onDelete={handleDelete}
            />
          )}
        </div>
      </div>
      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} onAuth={handleAuth} />
    </>
  );
}
