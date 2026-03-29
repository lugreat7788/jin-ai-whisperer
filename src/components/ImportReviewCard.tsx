import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Check, X, AlertTriangle, ArrowRight, ChevronDown, ChevronRight,
  FileText, Loader2, CheckCircle, XCircle, Edit3,
} from "lucide-react";
import type { ImportChange, QualityWarning } from "@/lib/portfolio-merge";

interface Props {
  changes: ImportChange[];
  warnings: QualityWarning[];
  articleTitle?: string;
  articleDate?: string;
  mode: "quick" | "batch";
  onSubmit: (accepted: ImportChange[]) => Promise<void>;
  onCancel: () => void;
}

export function ImportReviewCard({ changes, warnings, articleTitle, articleDate, mode, onSubmit, onCancel }: Props) {
  const [decisions, setDecisions] = useState<Record<number, "accept" | "reject" | "manual">>(
    () => {
      const d: Record<number, "accept" | "reject" | "manual"> = {};
      changes.forEach((c, i) => {
        if (c.type === "skip") d[i] = "reject";
        else if (c.type === "conflict") d[i] = "reject"; // force manual
        else d[i] = "accept";
      });
      return d;
    }
  );
  const [manualValues, setManualValues] = useState<Record<number, any>>({});
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const hasConflicts = changes.some(c => c.type === "conflict");
  const blockingWarnings = warnings.filter(w => w.severity === "error");

  const stats = useMemo(() => ({
    new: changes.filter(c => c.type === "new").length,
    update: changes.filter(c => c.type === "update").length,
    conflict: changes.filter(c => c.type === "conflict").length,
    skip: changes.filter(c => c.type === "skip").length,
    backfill: changes.filter(c => c.type === "backfill").length,
  }), [changes]);

  const handleSubmit = async () => {
    setSubmitting(true);
    const accepted = changes.filter((c, i) => decisions[i] === "accept" || decisions[i] === "manual");
    // Apply manual values
    for (const c of accepted) {
      const idx = changes.indexOf(c);
      if (decisions[idx] === "manual" && manualValues[idx] !== undefined) {
        c.manualValue = manualValues[idx];
        c.resolution = "manual";
      } else {
        c.resolution = "accept";
      }
    }
    await onSubmit(accepted);
    setSubmitting(false);
  };

  const acceptAll = () => {
    const d = { ...decisions };
    changes.forEach((c, i) => { if (c.type !== "skip") d[i] = "accept"; });
    setDecisions(d);
  };

  const rejectAll = () => {
    const d = { ...decisions };
    changes.forEach((_, i) => { d[i] = "reject"; });
    setDecisions(d);
  };

  const toggleSection = (key: string) => setExpanded(prev => ({ ...prev, [key]: !prev[key] }));

  const grouped = useMemo(() => {
    const g: Record<string, { changes: ImportChange[]; indices: number[] }> = {
      new: { changes: [], indices: [] },
      update: { changes: [], indices: [] },
      conflict: { changes: [], indices: [] },
      backfill: { changes: [], indices: [] },
      skip: { changes: [], indices: [] },
    };
    changes.forEach((c, i) => {
      g[c.type].changes.push(c);
      g[c.type].indices.push(i);
    });
    return g;
  }, [changes]);

  const sectionConfig = [
    { key: "new", label: "新标的", icon: "🆕", color: "text-green-500" },
    { key: "update", label: "持仓变更", icon: "📊", color: "text-blue-500" },
    { key: "conflict", label: "冲突数据", icon: "⚠️", color: "text-orange-500" },
    { key: "backfill", label: "历史回填", icon: "📅", color: "text-muted-foreground" },
    { key: "skip", label: "已跳过", icon: "⏭️", color: "text-muted-foreground" },
  ];

  if (mode === "quick") {
    return (
      <Card className="border-primary/30 bg-card shadow-lg">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" />
            文章：{articleDate} 《{articleTitle || "投资笔记"}》
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            解析到 {changes.filter(c => c.type !== "skip").length} 条持仓相关信息
          </p>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-2">
          {blockingWarnings.map((w, i) => (
            <div key={i} className="flex items-center gap-2 bg-destructive/10 rounded-lg px-3 py-2 text-xs text-destructive">
              <XCircle className="w-3.5 h-3.5" /> {w.message}
            </div>
          ))}
          {warnings.filter(w => w.severity === "warning").map((w, i) => (
            <div key={i} className="flex items-center gap-2 bg-orange-500/10 rounded-lg px-3 py-1.5 text-[10px] text-orange-600">
              <AlertTriangle className="w-3 h-3" /> {w.message}
            </div>
          ))}

          <div className="space-y-1.5 max-h-[300px] overflow-y-auto">
            {changes.filter(c => c.type !== "skip").map((c, idx) => {
              const realIdx = changes.indexOf(c);
              return (
                <ChangeRow key={realIdx} change={c} index={realIdx} decision={decisions[realIdx]}
                  onDecide={d => setDecisions(prev => ({ ...prev, [realIdx]: d }))}
                  manualValue={manualValues[realIdx]}
                  onManualValue={v => setManualValues(prev => ({ ...prev, [realIdx]: v }))}
                />
              );
            })}
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              onClick={handleSubmit}
              disabled={submitting || blockingWarnings.length > 0 || (hasConflicts && changes.some((c, i) => c.type === "conflict" && decisions[i] === "reject"))}
              className="flex-1 text-xs"
              size="sm"
            >
              {submitting ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Check className="w-3 h-3 mr-1" />}
              {hasConflicts ? "逐条确认后导入" : "一键全部导入"}
            </Button>
            <Button variant="outline" onClick={onCancel} size="sm" className="text-xs">取消</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Batch mode - full review page
  return (
    <div className="space-y-4">
      <Card className="border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm">
            本次导入：共 {changes.length} 条变更
            {articleDate && <span className="text-muted-foreground font-normal ml-2">({articleDate})</span>}
          </CardTitle>
          <div className="flex flex-wrap gap-2 text-xs">
            {stats.new > 0 && <Badge className="bg-green-600">{stats.new} 条新数据</Badge>}
            {stats.update > 0 && <Badge className="bg-blue-600">{stats.update} 条更新</Badge>}
            {stats.conflict > 0 && <Badge className="bg-orange-600">{stats.conflict} 条冲突</Badge>}
            {stats.skip > 0 && <Badge variant="outline">{stats.skip} 条跳过</Badge>}
            {stats.backfill > 0 && <Badge variant="outline">{stats.backfill} 条历史回填</Badge>}
          </div>
        </CardHeader>
        <CardContent className="p-4 pt-0 flex gap-2">
          <Button size="sm" onClick={acceptAll} className="text-xs gap-1">
            <CheckCircle className="w-3 h-3" /> 全部接受
          </Button>
          <Button size="sm" variant="outline" onClick={rejectAll} className="text-xs gap-1">
            <XCircle className="w-3 h-3" /> 全部拒绝
          </Button>
        </CardContent>
      </Card>

      {blockingWarnings.map((w, i) => (
        <div key={i} className="flex items-center gap-2 bg-destructive/10 rounded-lg px-4 py-3 text-sm text-destructive">
          <XCircle className="w-4 h-4" /> {w.message}
        </div>
      ))}

      {sectionConfig.map(sec => {
        const group = grouped[sec.key];
        if (!group || group.changes.length === 0) return null;
        const isOpen = expanded[sec.key] !== false;
        return (
          <Card key={sec.key} className="border-border">
            <CardHeader className="p-3 cursor-pointer" onClick={() => toggleSection(sec.key)}>
              <CardTitle className="text-xs flex items-center gap-2">
                {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                <span>{sec.icon}</span>
                <span className={sec.color}>{sec.label}（{group.changes.length}条）</span>
              </CardTitle>
            </CardHeader>
            {isOpen && (
              <CardContent className="p-3 pt-0 space-y-1.5">
                {group.changes.map((c, i) => {
                  const realIdx = group.indices[i];
                  return (
                    <ChangeRow key={realIdx} change={c} index={realIdx}
                      decision={decisions[realIdx]}
                      onDecide={d => setDecisions(prev => ({ ...prev, [realIdx]: d }))}
                      manualValue={manualValues[realIdx]}
                      onManualValue={v => setManualValues(prev => ({ ...prev, [realIdx]: v }))}
                      showDetail
                    />
                  );
                })}
              </CardContent>
            )}
          </Card>
        );
      })}

      <div className="flex gap-2 sticky bottom-4">
        <Button onClick={handleSubmit} disabled={submitting || blockingWarnings.length > 0} className="flex-1">
          {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Check className="w-4 h-4 mr-2" />}
          提交导入
        </Button>
        <Button variant="outline" onClick={onCancel}>取消</Button>
      </div>
    </div>
  );
}

function ChangeRow({ change, index, decision, onDecide, manualValue, onManualValue, showDetail }: {
  change: ImportChange;
  index: number;
  decision: "accept" | "reject" | "manual";
  onDecide: (d: "accept" | "reject" | "manual") => void;
  manualValue?: any;
  onManualValue?: (v: any) => void;
  showDetail?: boolean;
}) {
  const c = change;

  const renderValue = (v: any) => {
    if (v === null || v === undefined) return <span className="text-muted-foreground">无</span>;
    if (Array.isArray(v)) return <span className="font-mono text-[10px]">{v.map(x => `$${x}`).join(", ")}</span>;
    return <span className="font-mono">{String(v)}</span>;
  };

  const bg = decision === "accept" ? "bg-green-500/5 border-green-500/20" :
    decision === "manual" ? "bg-blue-500/5 border-blue-500/20" :
    decision === "reject" ? "bg-secondary/30 border-border opacity-60" : "border-border";

  return (
    <div className={`rounded-lg border px-3 py-2 ${bg}`}>
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs font-bold text-primary">{c.ticker}</span>
            {c.name && <span className="text-[10px] text-muted-foreground">{c.name}</span>}
            <span className="text-[9px] text-muted-foreground">· {c.account_name}</span>
          </div>
          {c.type === "new" && (
            <p className="text-[10px] text-green-600 mt-0.5">首次出现 — {c.fullNew?.cost_basis || "仓位未知"}</p>
          )}
          {(c.type === "update" || c.type === "conflict") && c.field && (
            <p className="text-[10px] mt-0.5 flex items-center gap-1">
              <span className="text-muted-foreground">{fieldLabel(c.field)}:</span>
              {renderValue(c.oldValue)}
              <ArrowRight className="w-2.5 h-2.5 text-muted-foreground" />
              {renderValue(c.newValue)}
            </p>
          )}
          {c.type === "backfill" && (
            <p className="text-[10px] text-muted-foreground mt-0.5">历史数据 ({c.sourceDate})，已插入时间线</p>
          )}
          {showDetail && c.sourceText && (
            <p className="text-[9px] text-muted-foreground mt-1 italic">原文："{c.sourceText}"</p>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {c.type !== "skip" && (
            <>
              <button
                onClick={() => onDecide("accept")}
                className={`p-1 rounded ${decision === "accept" ? "bg-green-600 text-white" : "text-muted-foreground hover:text-green-600"}`}
                title="接受"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                onClick={() => onDecide("reject")}
                className={`p-1 rounded ${decision === "reject" ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                title="忽略"
              >
                <X className="w-3 h-3" />
              </button>
              {c.type === "conflict" && (
                <button
                  onClick={() => onDecide("manual")}
                  className={`p-1 rounded ${decision === "manual" ? "bg-blue-600 text-white" : "text-muted-foreground hover:text-blue-600"}`}
                  title="手动输入"
                >
                  <Edit3 className="w-3 h-3" />
                </button>
              )}
            </>
          )}
          {c.type === "skip" && <span className="text-[9px] text-muted-foreground">已跳过</span>}
        </div>
      </div>

      {decision === "manual" && (
        <div className="mt-1.5">
          <Input
            value={manualValue ?? ""}
            onChange={e => onManualValue?.(e.target.value)}
            placeholder="输入修正值"
            className="h-6 text-xs"
          />
        </div>
      )}
    </div>
  );
}

function fieldLabel(field: string): string {
  const map: Record<string, string> = {
    weight_pct: "仓位占比",
    weight_range: "仓位区间",
    cost_basis: "成本",
    is_negative_cost: "负成本",
    holding_logic: "持仓逻辑",
    category: "板块",
    notes: "备注",
    buy_nodes: "买入节点",
    sell_nodes: "减仓节点",
  };
  return map[field] || field;
}
