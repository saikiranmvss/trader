export type ChecklistItem = {
  id: string
  label: string
  group: 'market' | 'stock' | 'risk' | 'process'
}

/** Framework §14 — pre-trade verification (interactive). */
export const PRETRADE_CHECKLIST: ChecklistItem[] = [
  { id: 'mkt_support', label: 'Overall market supports the trade', group: 'market' },
  { id: 'sector_strong', label: 'Sector is showing strength', group: 'market' },
  { id: 'rs_outperform', label: 'Stock is outperforming its benchmark', group: 'stock' },
  { id: 'structure_ok', label: 'Price structure supports my direction', group: 'stock' },
  { id: 'volume_ok', label: 'Volume confirms the price movement', group: 'stock' },
  { id: 'news_verified', label: 'News and announcements have been verified', group: 'stock' },
  { id: 'event_risk', label: 'No unexpected major event risk', group: 'market' },
  { id: 'liquidity_ok', label: 'Stock has sufficient liquidity', group: 'stock' },
  { id: 'spread_ok', label: 'Bid-ask spread is acceptable', group: 'stock' },
  { id: 'entry_defined', label: 'Entry price is clearly defined', group: 'risk' },
  { id: 'sl_defined', label: 'Stop-loss is clearly defined', group: 'risk' },
  { id: 'target_ok', label: 'Target price is realistically achievable', group: 'risk' },
  { id: 'rr_ok', label: 'Net risk-to-reward is acceptable (≥ 1:2 preferred)', group: 'risk' },
  { id: 'size_ok', label: 'Position size is within my risk limit', group: 'risk' },
  { id: 'tested', label: 'Strategy idea has historical / paper evidence', group: 'process' },
  { id: 'data_fresh', label: 'Live market data is fresh and reliable', group: 'process' },
  { id: 'costs_ok', label: 'Brokerage, taxes and slippage are considered', group: 'risk' },
  { id: 'no_fomo', label: 'I am not buying due to fear of missing out', group: 'process' },
]

export function checklistProgress(checked: Record<string, boolean>) {
  const total = PRETRADE_CHECKLIST.length
  const done = PRETRADE_CHECKLIST.filter((i) => checked[i.id]).length
  return { done, total, pct: Math.round((done / total) * 100), complete: done === total }
}
