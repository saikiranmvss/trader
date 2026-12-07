import { ConnectNotice, RefreshButton } from '@/components/PageBits'
import { Card, EmptyState, ListRow, PageHeader, StatCard } from '@/components/ui'
import { money, signedMoney, toNum } from '@/lib/format'
import { paperPositions, usePaperStore } from '@/store/paperStore'
import { useLiveStore } from '@/store/liveStore'

const rows: [string, string][] = [
  ['availablecash', 'Cash balance'],
  ['availableintradaypayin', 'Payin today'],
  ['availablelimitmargin', 'Limit margin'],
  ['collateral', 'Collateral (pledged)'],
  ['m2munrealized', 'Unrealised M2M'],
  ['m2mrealized', 'Realised M2M'],
  ['utiliseddebits', 'Total used'],
  ['utilisedspan', 'SPAN margin'],
  ['utilisedexposure', 'Exposure margin'],
  ['utilisedoptionpremium', 'Option premium'],
  ['utilisedholdingsales', 'Holding sales'],
  ['utilisedturnover', 'Turnover'],
  ['utilisedpayout', 'Payout'],
]

export function FundsPage() {
  const { rms, connected, refreshPortfolio, quoteMap } = useLiveStore()
  const { fills, startingCash } = usePaperStore()

  const net = toNum(rms?.net)
  const used = toNum(rms?.utiliseddebits)
  const total = net + used
  const util = total > 0 ? (used / total) * 100 : 0

  const paper = paperPositions(fills)
  const realized = paper.reduce((s, p) => s + p.realized, 0)
  const unrealized = paper.reduce((s, p) => s + (p.netQty ? ((quoteMap[p.symbol]?.ltp ?? p.avgPrice) - p.avgPrice) * p.netQty : 0), 0)
  const deployed = paper.reduce((s, p) => s + Math.abs(p.netQty) * p.avgPrice, 0)

  return (
    <div className="space-y-5">
      <PageHeader title="Funds" subtitle="Margin and cash available in your Angel One account." actions={<RefreshButton onClick={refreshPortfolio} />} />
      <ConnectNotice message="Connect Angel One to see your funds." />

      {rms ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Available to trade" value={money(net, 0)} />
            <StatCard label="Used margin" value={money(used, 0)} />
            <StatCard label="Cash balance" value={money(rms.availablecash, 0)} />
            <StatCard label="Collateral" value={money(rms.collateral, 0)} />
          </div>

          <Card title="Margin utilization" subtitle={`${util.toFixed(1)}% of your margin is in use`}>
            <div className="h-2 overflow-hidden rounded-full" style={{ background: 'var(--surface-2)' }}>
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${Math.min(util, 100)}%`, background: util > 80 ? 'var(--sell)' : util > 50 ? '#ff9f0a' : 'var(--buy)' }}
              />
            </div>
            <p className="ty-footnote mt-3" style={{ color: 'var(--text-muted)' }}>
              {util > 80
                ? 'High utilization. A small adverse move could trigger a margin call.'
                : util > 50
                  ? 'Moderate utilization. Keep a buffer for volatility.'
                  : 'Healthy buffer available.'}
            </p>
          </Card>

          <Card title="Breakdown" bodyClassName="!py-1">
            {rows
              .filter(([k]) => rms[k] !== undefined && rms[k] !== null)
              .map(([k, label]) => (
                <ListRow key={k} label={label}>
                  <span className="mono">{money(rms[k])}</span>
                </ListRow>
              ))}
          </Card>
        </>
      ) : (
        <Card>
          <EmptyState title={connected ? 'Loading funds…' : 'No account data'} description={connected ? undefined : 'Connect Angel One to load your margin details.'} />
        </Card>
      )}

      <Card title="Paper account" subtitle="Simulated money for practice trades" bodyClassName="!py-1">
        <ListRow label="Starting balance">{money(startingCash, 0)}</ListRow>
        <ListRow label="Deployed in open positions">{money(deployed, 0)}</ListRow>
        <ListRow label="Realised P&L">
          <span className={realized >= 0 ? 'up' : 'down'}>{signedMoney(realized)}</span>
        </ListRow>
        <ListRow label="Unrealised P&L">
          <span className={unrealized >= 0 ? 'up' : 'down'}>{signedMoney(unrealized)}</span>
        </ListRow>
        <ListRow label="Available">{money(startingCash + realized - deployed, 0)}</ListRow>
      </Card>
    </div>
  )
}
