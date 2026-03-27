import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Crosshair, TrendingUp, AlertTriangle, Settings2, Zap } from "lucide-react";

interface AdvisoryTemplateProps {
  onInsertTemplate: (text: string) => void;
}

const SENTIMENT_OPTIONS = [
  { value: "extreme_fear", label: "极度恐惧", emoji: "😱", range: "0-25" },
  { value: "fear", label: "恐惧", emoji: "😰", range: "25-45" },
  { value: "neutral", label: "中性/观望", emoji: "😐", range: "45-55" },
  { value: "greed", label: "贪婪", emoji: "🤑", range: "55-75" },
  { value: "extreme_greed", label: "极度贪婪", emoji: "🔥", range: "75-100" },
];

const MARKET_TREND = [
  { value: "bull", label: "上涨趋势" },
  { value: "consolidation", label: "横盘整理" },
  { value: "correction", label: "回调修正" },
  { value: "bear", label: "下跌趋势" },
];

const POPULAR_TICKERS = ["NVDA", "MSFT", "AAPL", "GOOG", "META", "TSLA", "AMZN", "TSM", "AVGO", "QQQ", "SPY"];

export function AdvisoryTemplate({ onInsertTemplate }: AdvisoryTemplateProps) {
  const [open, setOpen] = useState(false);
  const [ticker, setTicker] = useState("");
  const [vix, setVix] = useState("");
  const [sentiment, setSentiment] = useState("");
  const [sp500, setSp500] = useState("");
  const [nasdaq, setNasdaq] = useState("");
  const [marketTrend, setMarketTrend] = useState("");
  const [positionPct, setPositionPct] = useState("");
  const [extraContext, setExtraContext] = useState("");

  const buildTemplate = () => {
    const sentimentObj = SENTIMENT_OPTIONS.find(s => s.value === sentiment);
    const trendObj = MARKET_TREND.find(t => t.value === marketTrend);

    let parts: string[] = [];
    parts.push(`请根据以下市场环境和持仓情况，对【${ticker || "目标标的"}】给出具体的操作建议：`);
    parts.push("");
    parts.push("## 当前市场环境");
    if (vix) parts.push(`- VIX 恐慌指数：${vix}`);
    if (sentimentObj) parts.push(`- 市场情绪：${sentimentObj.emoji} ${sentimentObj.label}（${sentimentObj.range}）`);
    if (sp500) parts.push(`- S&P 500 当前点位：${sp500}`);
    if (nasdaq) parts.push(`- Nasdaq 100 当前点位：${nasdaq}`);
    if (trendObj) parts.push(`- 市场趋势判断：${trendObj.label}`);
    parts.push("");
    parts.push("## 持仓情况");
    if (positionPct) parts.push(`- 当前仓位水平：${positionPct}%`);
    if (ticker) parts.push(`- 分析标的：${ticker}`);
    if (extraContext) {
      parts.push("");
      parts.push("## 补充信息");
      parts.push(extraContext);
    }
    parts.push("");
    parts.push("请结合金渐成的投资体系（金字塔加仓法、倒金字塔减仓法、永不满仓原则），从以下维度给出建议：");
    parts.push("1. **当前是否适合操作**（结合VIX和情绪指数判断）");
    parts.push("2. **具体买入/卖出价位建议**（参考历史支撑位和加仓阶梯）");
    parts.push("3. **仓位管理建议**（建议加减仓比例）");
    parts.push("4. **风险提示**（需要注意的关键风险点）");

    return parts.join("\n");
  };

  const handleInsert = () => {
    const template = buildTemplate();
    onInsertTemplate(template);
    setOpen(false);
  };

  const handleReset = () => {
    setTicker(""); setVix(""); setSentiment(""); setSp500("");
    setNasdaq(""); setMarketTrend(""); setPositionPct(""); setExtraContext("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          title="投资建议模板"
        >
          <Crosshair className="w-3.5 h-3.5" />
          智能建议
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Settings2 className="w-5 h-5 text-primary" />
            投资建议生成器
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            填写当前市场指标，一键生成结构化分析请求
          </p>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Target Ticker */}
          <div>
            <label className="text-xs font-medium text-foreground mb-1.5 block">分析标的</label>
            <div className="flex items-center gap-2">
              <Input
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
                placeholder="例：NVDA"
                className="h-8 text-xs flex-1"
              />
            </div>
            <div className="flex flex-wrap gap-1 mt-1.5">
              {POPULAR_TICKERS.map(t => (
                <button key={t} onClick={() => setTicker(t)}
                  className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${ticker === t ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Market indicators */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" /> VIX
              </label>
              <Input value={vix} onChange={(e) => setVix(e.target.value)} placeholder="例：18.5" className="h-8 text-xs" />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">情绪指数</label>
              <Select value={sentiment} onValueChange={setSentiment}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="选择..." /></SelectTrigger>
                <SelectContent>
                  {SENTIMENT_OPTIONS.map(s => (
                    <SelectItem key={s.value} value={s.value} className="text-xs">
                      {s.emoji} {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">S&P 500</label>
              <Input value={sp500} onChange={(e) => setSp500(e.target.value)} placeholder="例：5450" className="h-8 text-xs" />
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">Nasdaq 100</label>
              <Input value={nasdaq} onChange={(e) => setNasdaq(e.target.value)} placeholder="例：19200" className="h-8 text-xs" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">市场趋势</label>
              <Select value={marketTrend} onValueChange={setMarketTrend}>
                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="选择..." /></SelectTrigger>
                <SelectContent>
                  {MARKET_TREND.map(t => (
                    <SelectItem key={t.value} value={t.value} className="text-xs">{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-medium text-foreground mb-1.5 block">当前仓位 %</label>
              <Input value={positionPct} onChange={(e) => setPositionPct(e.target.value)} placeholder="例：60" className="h-8 text-xs" />
            </div>
          </div>

          {/* Extra context */}
          <div>
            <label className="text-xs font-medium text-foreground mb-1.5 block">补充信息（可选）</label>
            <textarea
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
              placeholder="例：近期有财报发布 / 加息预期 / 持有成本350..."
              rows={2}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-2">
            <Button onClick={handleInsert} className="flex-1 gap-1.5 h-9 text-xs">
              <Zap className="w-3.5 h-3.5" /> 生成并发送
            </Button>
            <Button variant="outline" onClick={handleReset} className="h-9 text-xs">
              重置
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
