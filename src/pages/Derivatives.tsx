import { useEffect, useState } from 'react'
import { ConnectNotice, LiveBadge } from '@/components/PageBits'
import { Card, Change, Chip, EmptyState, PageHeader, Segmented } from '@/components/ui'
import { apiGainersLosers, apiOIBuildup, apiPutCallRatio } from '@/lib/api'
import { jwtFromSession } from '@/lib/angel'
import { compact, inr, toNum } from '@/lib/format'
import { useLiveStore } from '@/store/liveStore'

type Buildup = 'Long Built Up' | 'Short Built Up' | 'Short Covering' | 'Long Unwinding'
type Movers = 'PercPriceGainers' | 'PercPriceLosers' | 'PercOIGainers' | 'PercOILosers'

const buildupHelp: Record<Buildup, string> = {
  'Long Built Up': 'Price up, open interest up: fresh buying',
  'Short Built Up': 'Price down, open interest up: fresh selling',
  'Short Covering': 'Price up, open interest down: sellers exiting',
  'Long Unwinding': 'Price down, open interest down: buyers exiting',
}

function rowsOf(res: any): any[] {
  return Array.isArray(res?.data?.data) ? res.data.data : []
}

function FnoTable({ rows, empty }: { rows: any[]; empty: string }) {
  if (!rows.length) return <EmptyState title={empty} description="Angel One publishes this data during market hours." />
  return (
    <div className="scroll-x">
      <table className="table">
        <thead>
          <tr>
            <th>Contract</th>
            <th className="num">Price</th>
            <th className="num">Change</th>
            <th className="num">Open interest</th>
            <th className="num hidden sm:table-cell">OI change</th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 25).map((r, i) => (
            <tr key={`${r.tradingSymbol}-${i}`}>
              <td className="font-medium">{r.tradingSymbol}</td>
              <td className="num mono">{inr(toNum(r.ltp))}</td>
              <td className="num">
                <Change pctValue={toNum(r.percentChange)} />
              </td>
              <td className="num mono">{compact(toNum(r.opnInterest))}</td>
              <td className={`num mono hidden sm:table-cell ${toNum(r.netChangeOpnInterest) >= 0 ? 'up' : 'down'}`}>
                {compact(Math.abs(toNum(r.netChangeOpnInterest)))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function DerivativesPage() {
  const connected = useLiveStore((s) => s.connected)
  const [pcr, setPcr] = useState<any[]>([])
  const [buildup, setBuildup] = useState<Buildup>('Long Built Up')
  const [buildRows, setBuildRows] = useState<any[]>([])
  const [movers, setMovers] = useState<Movers>('PercPriceGainers')
  const [moverRows, setMoverRows] = useState<any[]>([])
  const [expiry, setExpiry] = useState<'NEAR' | 'NEXT' | 'FAR'>('NEAR')
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => document.visibilityState === 'visible' && setTick((t) => t + 1), 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const jwt = jwtFromSession()
    if (!jwt) return
    apiPutCallRatio(jwt).then((r) => setPcr(rowsOf(r)))
  }, [connected, tick])

  useEffect(() => {
    const jwt = jwtFromSession()
    if (!jwt) return
    apiOIBuildup(jwt, buildup, expiry).then((r) => setBuildRows(rowsOf(r)))
  }, [connected, buildup, expiry, tick])

  useEffect(() => {
    const jwt = jwtFromSession()
    if (!jwt) return
    apiGainersLosers(jwt, movers, expiry).then((r) => setMoverRows(rowsOf(r)))
  }, [connected, movers, expiry, tick])

  const key = pcr.filter((p) => /^(NIFTY|BANKNIFTY|FINNIFTY|MIDCPNIFTY)\d/.test(String(p.tradingSymbol)))
  const others = pcr.filter((p) => !key.includes(p)).sort((a, b) => toNum(b.pcr) - toNum(a.pcr))

  return (
    <div className="space-y-5">
      <PageHeader
        title="Derivatives"
        subtitle="Futures and options sentiment from Angel One."
        actions={
          <>
            <Segmented
              value={expiry}
              onChange={setExpiry}
              options={[
                { id: 'NEAR', label: 'Near' },
                { id: 'NEXT', label: 'Next' },
                { id: 'FAR', label: 'Far' },
              ]}
            />
            <LiveBadge />
          </>
        }
      />
      <ConnectNotice message="Connect Angel One to see F&O data." />

      <Card title="Put/call ratio" subtitle="Above 1 means more puts than calls, often read as cautious or contrarian bullish">
        {pcr.length ? (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {(key.length ? key : others.slice(0, 4)).map((p) => {
                const v = toNum(p.pcr)
                return (
                  <div key={p.tradingSymbol} className="rounded-xl p-3" style={{ background: 'var(--surface-2)' }}>
                    <div className="truncate ty-footnote font-medium" style={{ color: 'var(--text-muted)' }}>
                      {String(p.tradingSymbol).replace(/\d.*$/, '')}
                    </div>
                    <div className="stat-value">{v.toFixed(2)}</div>
                    <Chip tone={v > 1.2 ? 'buy' : v < 0.8 ? 'sell' : 'default'} className="mt-1.5">
                      {v > 1.2 ? 'Put heavy' : v < 0.8 ? 'Call heavy' : 'Balanced'}
                    </Chip>
                  </div>
                )
              })}
            </div>
            {others.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {others.slice(0, 30).map((p) => (
                  <span key={p.tradingSymbol} className="chip">
                    {String(p.tradingSymbol).replace(/\d.*$/, '')} <span className="mono">{toNum(p.pcr).toFixed(2)}</span>
                  </span>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <EmptyState title="No put/call data yet" description="Available during market hours once Angel One is connected." />
        )}
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card
          title="Open interest buildup"
          subtitle={buildupHelp[buildup]}
          action={
            <select className="field !w-auto !py-1.5 text-[13px]" value={buildup} onChange={(e) => setBuildup(e.target.value as Buildup)}>
              {Object.keys(buildupHelp).map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          }
          bodyClassName="!pt-0"
        >
          <FnoTable rows={buildRows} empty="No buildup data" />
        </Card>

        <Card
          title="F&O movers"
          action={
            <select className="field !w-auto !py-1.5 text-[13px]" value={movers} onChange={(e) => setMovers(e.target.value as Movers)}>
              <option value="PercPriceGainers">Price gainers</option>
              <option value="PercPriceLosers">Price losers</option>
              <option value="PercOIGainers">OI gainers</option>
              <option value="PercOILosers">OI losers</option>
            </select>
          }
          bodyClassName="!pt-0"
        >
          <FnoTable rows={moverRows} empty="No movers data" />
        </Card>
      </div>
    </div>
  )
}
