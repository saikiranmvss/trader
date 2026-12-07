import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Card, EmptyState, ListRow, PageHeader, StatCard } from '@/components/ui'
import { money, signedMoney, toNum } from '@/lib/format'
import { entryPnl, entryR, useJournalStore } from '@/store/journalStore'
import { useLiveStore } from '@/store/liveStore'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function EquityCurve({ points }: { points: number[] }) {
  if (points.length < 2) return null
  const min = Math.min(0, ...points)
  const max = Math.max(0, ...points)
  const span = max - min || 1
  const xy = points.map((v, i) => `${(i / (points.length - 1)) * 100},${100 - ((v - min) / span) * 100}`)
  const zero = 100 - ((0 - min) / span) * 100
  const up = points[points.length - 1] >= 0
  const color = up ? 'var(--buy)' : 'var(--sell)'
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-48 w-full">
      <line x1="0" x2="100" y1={zero} y2={zero} stroke="var(--border-strong)" strokeDasharray="1 1" vectorEffect="non-scaling-stroke" />
      <polyline points={xy.join(' ')} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  )
}

export function AnalyticsPage() {
  const entries = useJournalStore((s) => s.entries)
  const trades = useLiveStore((s) => s.trades)

  const stats = useMemo(() => {
    const closed = entries
      .filter((e) => e.exit !== undefined)
      .sort((a, b) => new Date(a.exitDate ?? a.date).getTime() - new Date(b.exitDate ?? b.date).getTime())
    const pnls = closed.map((e) => entryPnl(e) ?? 0)
    const wins = pnls.filter((p) => p > 0)
    const losses = pnls.filter((p) => p < 0)
    const grossWin = wins.reduce((a, b) => a + b, 0)
    const grossLoss = Math.abs(losses.reduce((a, b) => a + b, 0))
    const winRate = closed.length ? wins.length / closed.length : 0
    const avgWin = wins.length ? grossWin / wins.length : 0
    const avgLoss = losses.length ? grossLoss / losses.length : 0
    const expectancy = winRate * avgWin - (1 - winRate) * avgLoss
    let run = 0
    let peak = 0
    let maxDd = 0
    const curve = pnls.map((p) => {
      run += p
      peak = Math.max(peak, run)
      maxDd = Math.max(maxDd, peak - run)
      return run
    })
    const byDay = DAYS.map((d, i) => ({
      day: d,
      pnl: closed.filter((e) => new Date(e.exitDate ?? e.date).getDay() === i).reduce((s, e) => s + (entryPnl(e) ?? 0), 0),
      n: closed.filter((e) => new Date(e.exitDate ?? e.date).getDay() === i).length,
    })).filter((d) => d.n)
    const tagMap = new Map<string, { pnl: number; n: number }>()
    for (const e of closed) for (const t of e.tags) {
      const g = tagMap.get(t) ?? { pnl: 0, n: 0 }
      g.pnl += entryPnl(e) ?? 0
      g.n += 1
      tagMap.set(t, g)
    }
    const withStop = entries.length ? entries.filter((e) => e.stop > 0).length / entries.length : 0
    const followed = closed.length ? closed.filter((e) => e.followedPlan).length / closed.length : 0
    const rs = closed.map(entryR).filter((r): r is number => r !== null)
    const bigLoss = rs.length ? rs.filter((r) => r < -1.2).length / rs.length : 0
    const discipline = Math.round(withStop * 40 + followed * 40 + (1 - bigLoss) * 20)
    return {
      closed,
      winRate,
      avgWin,
      avgLoss,
      expectancy,
      profitFactor: grossLoss ? grossWin / grossLoss : grossWin ? Infinity : 0,
      maxDd,
      curve,
      net: run,
      byDay,
      tags: [...tagMap.entries()].sort((a, b) => b[1].pnl - a[1].pnl),
      withStop,
      followed,
      discipline,
      best: Math.max(0, ...pnls),
      worst: Math.min(0, ...pnls),
    }
  }, [entries])

  const fills = trades.length
  const turnover = trades.reduce((s: number, t: any) => s + toNum(t.fillprice) * toNum(t.fillsize), 0)

  return (
    <div className="space-y-5">
      <PageHeader title="Analytics" subtitle="How your trading is actually performing, based on your journal." />

      {!stats.closed.length ? (
        <Card>
          <EmptyState
            title="Not enough data yet"
            description="Close a few trades in your journal and your performance stats will appear here."
            action={
              <Link to="/journal" className="btn btn-sm btn-primary">
                Open journal
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="Net P&L" value={signedMoney(stats.net, 0)} tone={stats.net >= 0 ? 'up' : 'down'} foot={`${stats.closed.length} closed trades`} />
            <StatCard label="Win rate" value={`${(stats.winRate * 100).toFixed(0)}%`} />
            <StatCard
              label="Expectancy"
              value={signedMoney(stats.expectancy, 0)}
              tone={stats.expectancy >= 0 ? 'up' : 'down'}
              foot="Average result per trade"
            />
            <StatCard
              label="Profit factor"
              value={Number.isFinite(stats.profitFactor) ? stats.profitFactor.toFixed(2) : '∞'}
              foot="Gross profit ÷ gross loss"
            />
          </div>

          <Card title="Equity curve" subtitle="Cumulative P&L across closed trades">
            <EquityCurve points={stats.curve} />
          </Card>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Trade quality" bodyClassName="!py-1">
              <ListRow label="Average win">
                <span className="up">{money(stats.avgWin, 0)}</span>
              </ListRow>
              <ListRow label="Average loss">
                <span className="down">{money(stats.avgLoss, 0)}</span>
              </ListRow>
              <ListRow label="Best trade">
                <span className="up">{signedMoney(stats.best, 0)}</span>
              </ListRow>
              <ListRow label="Worst trade">
                <span className="down">{signedMoney(stats.worst, 0)}</span>
              </ListRow>
              <ListRow label="Max drawdown">
                <span className="down">{money(stats.maxDd, 0)}</span>
              </ListRow>
            </Card>

            <Card title="Discipline score" subtitle="Stops used, plan followed, losses contained">
              <div className="stat-value text-[44px]" style={{ color: stats.discipline >= 75 ? 'var(--buy)' : stats.discipline >= 50 ? '#ff9f0a' : 'var(--sell)' }}>
                {stats.discipline}
                <span className="text-[18px]" style={{ color: 'var(--text-soft)' }}>
                  /100
                </span>
              </div>
              <div className="mt-3 space-y-1 ty-footnote" style={{ color: 'var(--text-muted)' }}>
                <div>{(stats.withStop * 100).toFixed(0)}% of trades had a stop-loss</div>
                <div>{(stats.followed * 100).toFixed(0)}% followed the written plan</div>
              </div>
            </Card>

            <Card title="By weekday" bodyClassName="!py-1">
              {stats.byDay.map((d) => (
                <ListRow key={d.day} label={d.day} description={`${d.n} trades`}>
                  <span className={d.pnl >= 0 ? 'up' : 'down'}>{signedMoney(d.pnl, 0)}</span>
                </ListRow>
              ))}
            </Card>
          </div>

          {stats.tags.length ? (
            <Card title="By setup tag" subtitle="Which setups make you money" bodyClassName="!py-1">
              {stats.tags.map(([t, g]) => (
                <ListRow key={t} label={t} description={`${g.n} trades`}>
                  <span className={g.pnl >= 0 ? 'up' : 'down'}>{signedMoney(g.pnl, 0)}</span>
                </ListRow>
              ))}
            </Card>
          ) : null}
        </>
      )}

      <Card title="Today at Angel One" subtitle="From your live trade book" bodyClassName="!py-1">
        <ListRow label="Executed fills">{fills}</ListRow>
        <ListRow label="Turnover">{money(turnover, 0)}</ListRow>
      </Card>
    </div>
  )
}
