import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Clock, ArrowRight, Undo2, ChevronDown, ChevronRight,
  FileText, Calendar, Activity, Loader2,
} from "lucide-react";

interface TimelineNode {
  id: string;
  date: string;
  title: string;
  type: "import" | "manual";
  statsNew: number;
  statsUpdated: number;
  isUndone: boolean;
  changes?: any[];
}

interface ChangeLogEntry {
  date: string;
  source: string;
  field: string;
  old_value: any;
  new_value: any;
  change_reason: string;
  updated_by: string;
}

interface Props {
  importLogs: TimelineNode[];
  holdings: any[];
  selectedTicker?: string;
  onUndoImport?: (logId: string) => Promise<void>;
  onSelectTimePoint?: (date: string) => void;
}

export function PortfolioTimeline({ importLogs, holdings, selectedTicker, onUndoImport, onSelectTimePoint }: Props) {
  const [expandedLog, setExpandedLog] = useState<string | null>(null);
  const [undoing, setUndoing] = useState<string | null>(null);

  // Recent changes summary (last 7 days)
  const recentSummary = useMemo(() => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return importLogs
      .filter(l => !l.isUndone && new Date(l.date) >= weekAgo)
      .slice(0, 5);
  }, [importLogs]);

  // Per-ticker changelog
  const tickerChangelog = useMemo(() => {
    if (!selectedTicker) return [];
    const holding = holdings.find(h => h.ticker === selectedTicker);
    if (!holding) return [];
    const history = typeof holding.cost_history === "string"
      ? JSON.parse(holding.cost_history || "[]")
      : (holding.cost_history || []);
    return history.sort((a: any, b: any) => (b.date || "").localeCompare(a.date || ""));
  }, [selectedTicker, holdings]);

  const handleUndo = async (logId: string) => {
    if (!onUndoImport) return;
    setUndoing(logId);
    await onUndoImport(logId);
    setUndoing(null);
  };

  return (
    <div className="space-y-4">
      {/* Recent Changes Summary */}
      {recentSummary.length > 0 && (
        <Card className="border-border">
          <CardHeader className="p-3 pb-0">
            <CardTitle className="text-xs flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-primary" /> 最近变化摘要
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3 space-y-1.5">
            {recentSummary.map(log => (
              <div key={log.id} className="flex items-center gap-2 bg-secondary/30 rounded-lg px-3 py-2">
                <Calendar className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium truncate">{log.title || "导入记录"}</p>
                  <p className="text-[9px] text-muted-foreground">
                    {log.date} · 新增{log.statsNew} · 更新{log.statsUpdated}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Timeline */}
      <Card className="border-border">
        <CardHeader className="p-3 pb-0">
          <CardTitle className="text-xs flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-primary" /> 持仓演变时间线
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3">
          {importLogs.length === 0 ? (
            <p className="text-center text-muted-foreground text-xs py-4">暂无导入记录</p>
          ) : (
            <div className="relative pl-4 border-l-2 border-primary/20 space-y-3 max-h-[400px] overflow-y-auto">
              {importLogs.map(log => (
                <div key={log.id} className="relative">
                  <div className={`absolute -left-[21px] top-2 w-2.5 h-2.5 rounded-full border-2 border-card ${log.isUndone ? "bg-muted-foreground" : "bg-primary"}`} />
                  <div
                    className={`rounded-lg p-2.5 cursor-pointer transition-colors ${log.isUndone ? "bg-secondary/20 opacity-60" : "bg-secondary/30 hover:bg-secondary/50"}`}
                    onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          {expandedLog === log.id ? <ChevronDown className="w-3 h-3 text-muted-foreground" /> : <ChevronRight className="w-3 h-3 text-muted-foreground" />}
                          <span className="text-xs font-medium truncate">{log.title || "导入"}</span>
                          {log.isUndone && <Badge variant="outline" className="text-[7px]">已撤销</Badge>}
                        </div>
                        <p className="text-[9px] text-muted-foreground mt-0.5 pl-4">
                          {log.date} · {log.type === "manual" ? "手动" : "文章导入"} · +{log.statsNew} ↑{log.statsUpdated}
                        </p>
                      </div>
                      {!log.isUndone && onUndoImport && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-[9px] gap-1 text-muted-foreground hover:text-destructive"
                          onClick={e => { e.stopPropagation(); handleUndo(log.id); }}
                          disabled={undoing === log.id}
                        >
                          {undoing === log.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Undo2 className="w-3 h-3" />}
                          撤销
                        </Button>
                      )}
                    </div>

                    {expandedLog === log.id && log.changes && (
                      <div className="mt-2 space-y-1 pl-4">
                        {(log.changes as any[]).slice(0, 10).map((ch: any, i: number) => (
                          <div key={i} className="flex items-center gap-1.5 text-[10px]">
                            <span className="font-mono text-primary">{ch.ticker}</span>
                            <span className="text-muted-foreground">{ch.field || ch.type}:</span>
                            {ch.oldValue !== undefined && (
                              <>
                                <span className="text-muted-foreground">{String(ch.oldValue)}</span>
                                <ArrowRight className="w-2 h-2 text-muted-foreground" />
                              </>
                            )}
                            <span className="text-foreground">{String(ch.newValue ?? ch.name ?? "新增")}</span>
                          </div>
                        ))}
                        {(log.changes as any[]).length > 10 && (
                          <p className="text-[9px] text-muted-foreground">...还有 {(log.changes as any[]).length - 10} 条变更</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Per-ticker Changelog */}
      {selectedTicker && (
        <Card className="border-border">
          <CardHeader className="p-3 pb-0">
            <CardTitle className="text-xs flex items-center gap-2">
              <FileText className="w-3.5 h-3.5 text-primary" /> {selectedTicker} 变更日志
            </CardTitle>
          </CardHeader>
          <CardContent className="p-3">
            {tickerChangelog.length === 0 ? (
              <p className="text-center text-muted-foreground text-xs py-4">暂无变更记录</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[10px]">日期</TableHead>
                    <TableHead className="text-[10px]">来源</TableHead>
                    <TableHead className="text-[10px]">变更</TableHead>
                    <TableHead className="text-[10px]">可信度</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tickerChangelog.map((ch: any, i: number) => (
                    <TableRow key={i}>
                      <TableCell className="text-[10px]">{ch.date}</TableCell>
                      <TableCell className="text-[10px]">
                        <Badge variant="outline" className="text-[8px]">
                          {ch.updated_by === "manual" ? "手动" : ch.source || "文章"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-[10px]">
                        {ch.action || ch.change_reason || `${ch.from} → ${ch.to}`}
                      </TableCell>
                      <TableCell className="text-[10px]">
                        {ch.confidence === "high" ? "🟢" : ch.confidence === "medium" ? "🟡" : "🟠"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
