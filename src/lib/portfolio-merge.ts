/**
 * Portfolio data merge, dedup, and conflict detection logic.
 * Core rules:
 * - Unique key: (ticker + account_name)
 * - Newer source_date overwrites, but empty fields don't clear existing
 * - Same date = dedup check
 * - Older date = history backfill
 * - manual_override fields are never auto-overwritten
 */

export interface ImportChange {
  type: "new" | "update" | "conflict" | "skip" | "backfill";
  ticker: string;
  account_name: string;
  name?: string;
  field?: string;
  oldValue?: any;
  newValue?: any;
  sourceDate?: string;
  sourceText?: string;
  confidence?: string;
  existingId?: string;
  fullNew?: Record<string, any>;
  fullExisting?: Record<string, any>;
  resolution?: "accept" | "reject" | "manual";
  manualValue?: any;
}

export interface QualityWarning {
  type: "high_position" | "sum_exceeds" | "negative_abs" | "date_future" | "date_too_old" | "unknown_ticker" | "intra_conflict" | "no_source_text";
  message: string;
  severity: "error" | "warning";
  ticker?: string;
}

// Quality checks per spec section 6
export function runQualityChecks(
  items: Record<string, any>[],
  existingHoldings: Record<string, any>[],
  articleDate?: string
): QualityWarning[] {
  const warnings: QualityWarning[] = [];

  // Check future date
  if (articleDate) {
    const d = new Date(articleDate);
    if (d > new Date()) {
      warnings.push({ type: "date_future", message: `文章日期 ${articleDate} 为未来日期，不允许导入`, severity: "error" });
    }
    // Check if > 3 years before earliest existing
    const earliest = existingHoldings.reduce((min, h) => {
      if (h.source_date && (!min || h.source_date < min)) return h.source_date;
      return min;
    }, "" as string);
    if (earliest && d < new Date(new Date(earliest).getTime() - 3 * 365 * 86400000)) {
      warnings.push({ type: "date_too_old", message: `文章日期 ${articleDate} 早于已有最早记录3年以上，请确认`, severity: "warning" });
    }
  }

  // Per-item checks
  const accountSums: Record<string, number> = {};
  for (const item of items) {
    const pct = item.weight_pct || item.position_pct;
    if (pct && pct > 60) {
      warnings.push({ type: "high_position", message: `${item.ticker} 仓位占比 ${pct}% > 60%，疑似解析错误`, severity: "warning", ticker: item.ticker });
    }
    if (pct) {
      const acct = item.account_name || item.account || "unknown";
      accountSums[acct] = (accountSums[acct] || 0) + pct;
    }
    if (item.cost_basis && typeof item.cost_basis === "number" && item.cost_basis < -500) {
      warnings.push({ type: "negative_abs", message: `${item.ticker} 成本 ${item.cost_basis}，请确认是否为负成本或解析错误`, severity: "warning", ticker: item.ticker });
    }
    if (!item.source_text) {
      warnings.push({ type: "no_source_text", message: `${item.ticker} 解析到数值但无对应原文片段，可信度设为低`, severity: "warning", ticker: item.ticker });
    }
  }

  for (const [acct, sum] of Object.entries(accountSums)) {
    if (sum > 120) {
      warnings.push({ type: "sum_exceeds", message: `${acct} 所有标的仓位之和 ${sum.toFixed(1)}% > 120%，可能存在重复`, severity: "warning" });
    }
  }

  // Intra-article conflict: same ticker appears twice with different values
  const seen: Record<string, any> = {};
  for (const item of items) {
    const key = `${item.ticker}_${item.account_name || item.account || ""}`;
    if (seen[key]) {
      const old = seen[key];
      if ((old.weight_pct || old.position_pct) !== (item.weight_pct || item.position_pct)) {
        warnings.push({
          type: "intra_conflict",
          message: `同一文章中 ${item.ticker} 出现两种不同仓位占比`,
          severity: "warning",
          ticker: item.ticker,
        });
      }
    }
    seen[key] = item;
  }

  return warnings;
}

// Core dedup/merge logic per spec section 2
export function computeChanges(
  newItems: Record<string, any>[],
  existingHoldings: Record<string, any>[],
  articleDate: string
): ImportChange[] {
  const changes: ImportChange[] = [];

  // Build lookup map for existing: key = ticker_accountName
  const existMap = new Map<string, Record<string, any>>();
  for (const h of existingHoldings) {
    existMap.set(`${h.ticker}_${h.account_name}`, h);
  }

  for (const item of newItems) {
    const accountName = mapAccountName(item.account || item.account_name);
    const ticker = (item.ticker || item.symbol || "").toUpperCase();
    if (!ticker) continue;

    const key = `${ticker}_${accountName}`;
    const existing = existMap.get(key);

    if (!existing) {
      // New holding
      changes.push({
        type: "new",
        ticker,
        account_name: accountName,
        name: item.name,
        sourceDate: articleDate,
        sourceText: item.source_text,
        confidence: item.confidence || "medium",
        fullNew: { ...item, ticker, account_name: accountName },
      });
      continue;
    }

    const existDate = existing.source_date || "";

    if (articleDate > existDate) {
      // Situation A: Update (newer data)
      const fields = getChangedFields(existing, item);
      if (fields.length === 0) {
        changes.push({ type: "skip", ticker, account_name: accountName, existingId: existing.id });
        continue;
      }
      for (const f of fields) {
        if (existing.manual_override && isOverriddenField(f.field)) {
          changes.push({
            type: "skip",
            ticker,
            account_name: accountName,
            field: f.field,
            oldValue: f.oldValue,
            newValue: f.newValue,
            existingId: existing.id,
            sourceDate: articleDate,
          });
        } else {
          // Check for >5% divergence on numeric fields
          const diverges = typeof f.oldValue === "number" && typeof f.newValue === "number" &&
            Math.abs(f.newValue - f.oldValue) / Math.max(Math.abs(f.oldValue), 1) > 0.05;

          changes.push({
            type: diverges ? "conflict" : "update",
            ticker,
            account_name: accountName,
            field: f.field,
            oldValue: f.oldValue,
            newValue: f.newValue,
            existingId: existing.id,
            sourceDate: articleDate,
            sourceText: item.source_text,
            fullExisting: existing,
            fullNew: item,
          });
        }
      }
    } else if (articleDate === existDate) {
      // Situation B: Same date - dedup
      const fields = getChangedFields(existing, item);
      if (fields.length === 0) {
        changes.push({ type: "skip", ticker, account_name: accountName, existingId: existing.id });
      } else {
        for (const f of fields) {
          changes.push({
            type: "conflict",
            ticker,
            account_name: accountName,
            field: f.field,
            oldValue: f.oldValue,
            newValue: f.newValue,
            existingId: existing.id,
            sourceDate: articleDate,
            sourceText: item.source_text,
            fullExisting: existing,
            fullNew: item,
          });
        }
      }
    } else {
      // Situation C: Backfill (older data)
      changes.push({
        type: "backfill",
        ticker,
        account_name: accountName,
        sourceDate: articleDate,
        sourceText: item.source_text,
        existingId: existing.id,
        fullNew: item,
        fullExisting: existing,
      });
    }
  }

  return changes;
}

function mapAccountName(account: string): string {
  if (!account) return "个人账户";
  const map: Record<string, string> = {
    personal: "个人账户", family: "家庭账户", longterm: "长期账户", new: "新账户组",
    "个人": "个人账户", "家庭": "家庭账户", "长期": "长期账户", "新": "新账户组",
  };
  return map[account] || account;
}

function isOverriddenField(field: string): boolean {
  return ["weight_pct", "cost_basis", "is_negative_cost", "holding_logic", "notes"].includes(field);
}

interface FieldChange {
  field: string;
  oldValue: any;
  newValue: any;
}

function getChangedFields(existing: Record<string, any>, newItem: Record<string, any>): FieldChange[] {
  const changes: FieldChange[] = [];
  const fields = [
    { key: "weight_pct", newKey: "position_pct" },
    { key: "weight_range", newKey: "position_pct_range" },
    { key: "cost_basis", newKey: "cost_basis" },
    { key: "is_negative_cost", newKey: "is_negative_cost" },
    { key: "holding_logic", newKey: "holding_logic" },
    { key: "category", newKey: "sector" },
    { key: "notes", newKey: "notes" },
  ];

  for (const { key, newKey } of fields) {
    const nv = newItem[newKey] ?? newItem[key];
    if (nv === undefined || nv === null || nv === "") continue; // empty doesn't override
    const ov = existing[key];
    if (JSON.stringify(ov) !== JSON.stringify(nv)) {
      changes.push({ field: key, oldValue: ov, newValue: nv });
    }
  }

  // Special: buy/sell nodes are append-only
  const newBuy = newItem.buy_nodes || newItem.buy_ladder || [];
  const newSell = newItem.sell_nodes || [];
  if (newBuy.length > 0) {
    const existBuy = parseNodes(existing.buy_nodes);
    const merged = [...new Set([...existBuy, ...newBuy])];
    if (merged.length > existBuy.length) {
      changes.push({ field: "buy_nodes", oldValue: existBuy, newValue: merged });
    }
  }
  if (newSell.length > 0) {
    const existSell = parseNodes(existing.sell_nodes);
    const merged = [...new Set([...existSell, ...newSell])];
    if (merged.length > existSell.length) {
      changes.push({ field: "sell_nodes", oldValue: existSell, newValue: merged });
    }
  }

  return changes;
}

function parseNodes(val: any): number[] {
  if (!val) return [];
  if (typeof val === "string") {
    try { return JSON.parse(val); } catch { return []; }
  }
  return Array.isArray(val) ? val : [];
}

// Build the update history entry
export function buildHistoryEntry(
  field: string,
  oldValue: any,
  newValue: any,
  sourceDate: string,
  source: string
) {
  return {
    date: sourceDate,
    source,
    field,
    old_value: oldValue,
    new_value: newValue,
    change_reason: `文章解析更新`,
    updated_by: source.startsWith("manual") ? "manual" : "article_import",
  };
}
