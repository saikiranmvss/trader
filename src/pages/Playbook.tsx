import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { StockSearch } from '@/components/market'
import { Button, Card, Chip, Field, ListRow, Notice, PageHeader, Segmented } from '@/components/ui'
import { PRETRADE_CHECKLIST, checklistProgress } from '@/lib/checklist'
import { loadFundamentals, marginOfSafety, type Fundamentals } from '@/lib/fundamentals'
import { money } from '@/lib/format'
import { marketRegime } from '@/lib/marketRegime'
import { newsFor } from '@/lib/newsIntel'
import { buildScorecard, decisionLabel, type ScoreMode } from '@/lib/scorecard'
import { useTechSignal } from '@/lib/signals'
import { stocksByTier } from '@/lib/instruments'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

export function PlaybookPage() {
  const navigate = useNavigate()
  const selectedSymbol = useAppStore((s) => s.selectedSymbol)
  const setSelectedSymbol = useAppStore((s) => s.setSelectedSymbol)
  const risk = useAppStore((s) => s.risk)
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const news = useLiveStore((s) => s.news)
  const fetchQuotes = useLiveStore((s) => s.fetchQuotes)

  const [mode, setMode] = useState<ScoreMode>('intraday')
  const [symbol, setSymbol] = useState(selectedSymbol || 'RELIANCE')
  const [fund, setFund] = useState<Fundamentals | null>(null)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [entry, setEntry] = useState(0)
  const [stop, setStop] = useState(0)
  const [target, setTarget] = useState(0)
  const [costs, setCosts] = useState(50)

  const q = quoteMap[symbol]
  const nifty = quoteMap.NIFTY
  const { tech } = useTechSignal(symbol, q?.ltp)
  const symNews = useMemo(() => newsFor(symbol, news), [symbol, news])

  const breadth = useMemo(() => {
    let up = 0
    let down = 0
    for (const s of stocksByTier(1)) {
      const qq = quoteMap[s.symbol]
      if (!qq?.ltp) continue
      if (qq.changePct > 0.05) up++
      else if (qq.changePct < -0.05) down++
    }
    return { up, down }
  }, [quoteMap])

  const regime = useMemo(() => marketRegime(quoteMap, breadth.up, breadth.down), [quoteMap, breadth])

  const sectorPct = useMemo(() => {
    // Approximate: average of other Nifty names same day as soft sector proxy when industry map unavailable.
    const peers = stocksByTier(1).filter((s) => s.symbol !== symbol).slice(0, 20)
    const vals = peers.map((s) => quoteMap[s.symbol]?.changePct).filter((x): x is number => typeof x === 'number')
    if (!vals.length) return undefined
    return vals.reduce((a, b) => a + b, 0) / vals.length
  }, [quoteMap, symbol])

  const riskPerShare = entry && stop ? Math.abs(entry - stop) : 0
  const rewardPerShare = entry && target ? Math.abs(target - entry) : 0
  const rr = riskPerShare ? rewardPerShare / riskPerShare : 0
  const capital = 100000
  const riskAmt = (capital * (risk.maxRiskPct || 1)) / 100
  const qty = riskPerShare ? Math.floor(riskAmt / riskPerShare) : 0
  const plannedLoss = qty * riskPerShare + costs
  const plannedProfit = qty * rewardPerShare - costs
  const netRr = plannedLoss > 0 ? plannedProfit / plannedLoss : 0
  const beWin = netRr > 0 ? 1 / (1 + netRr) : 0

  const card = useMemo(
    () =>
      buildScorecard({
        mode,
        quote: q,
        nifty,
        sectorPct,
        tech,
        news: symNews,
        regime,
        fundamentals: fund,
        rr: netRr || rr,
      }),
    [mode, q, nifty, sectorPct, tech, symNews, regime, fund, netRr, rr],
  )

  const progress = checklistProgress(checked)
  const mos = fund?.targetMean && q?.ltp ? marginOfSafety(q.ltp, fund.targetMean) : null

  useEffect(() => {
    setSelectedSymbol(symbol)
    void fetchQuotes([symbol, 'NIFTY', 'BANKNIFTY', 'SENSEX', 'INDIA VIX'])
  }, [symbol, setSelectedSymbol, fetchQuotes])

  useEffect(() => {
    let alive = true
    setFund(null)
    loadFundamentals(symbol).then((f) => {
      if (alive) setFund(f)
    })
    return () => {
      alive = false
    }
  }, [symbol])

  useEffect(() => {
    if (!q?.ltp) return
    if (!entry) setEntry(Number(q.ltp.toFixed(2)))
    if (!stop) setStop(Number((q.ltp * 0.99).toFixed(2)))
    if (!target) setTarget(Number((q.ltp * 1.02).toFixed(2)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q?.ltp, symbol])

  const toggle = (id: string) => setChecked((c) => ({ ...c, [id]: !c[id] }))

  return (
    <div className="space-y-5">
      <PageHeader
        title="Decision playbook"
        subtitle="Multi-layer selection for real money: market → score → setup → risk → 18-point checklist. No guarantee of profit."
        actions={
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { id: 'intraday', label: 'Intraday' },
              { id: 'swing', label: 'Swing / invest' },
            ]}
          />
        }
      />

      <Notice tone="warn" title="Capital protection first">
        A high score is a screening aid, not a buy order. Prefer paper trading until expectancy is proven. SEBI studies show most
        retail intraday traders lose money after costs.
      </Notice>

      <Card title="1. Market regime" subtitle="Check the environment before the stock.">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Chip tone={regime.tone === 'risk_on' ? 'ok' : regime.tone === 'risk_off' ? 'danger' : 'warn'}>{regime.label}</Chip>
          <span className="ty-footnote" style={{ color: 'var(--text-muted)' }}>
            Score {regime.score} · breadth {breadth.up} up / {breadth.down} down (Nifty 50 sample)
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {regime.factors.slice(0, 9).map((f) => (
            <div key={f.name} className="rounded-xl px-3 py-2" style={{ background: 'var(--surface-2)' }}>
              <div className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                {f.name}
              </div>
              <div className="ty-subhead" style={{ color: f.impact >= 0 ? 'var(--buy)' : 'var(--sell)' }}>
                {f.detail}
              </div>
            </div>
          ))}
        </div>
        <p className="ty-footnote mt-3" style={{ color: 'var(--text-muted)' }}>
          GIFT Nifty, FII/DII tables and RBI calendar are not fully automated yet — verify those manually before large risk.
        </p>
      </Card>

      <Card title="Symbol" subtitle={`Selected: ${symbol}`} bodyClassName="!pb-4">
        <StockSearch
          kind="E"
          onSelect={(s) => {
            setSymbol(s.symbol)
            setEntry(0)
            setStop(0)
            setTarget(0)
          }}
        />
        {q?.ltp ? (
          <p className="ty-subhead mt-3" style={{ color: 'var(--text-muted)' }}>
            LTP {money(q.ltp)} · day {q.changePct >= 0 ? '+' : ''}
            {q.changePct.toFixed(2)}%
          </p>
        ) : null}
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card
          title="2–11. Multi-factor score"
          subtitle={card.disclaimer}
          action={<Chip tone={card.decision === 'reject' ? 'danger' : card.decision === 'priority' ? 'ok' : 'accent'}>{card.total}/100</Chip>}
        >
          <p className="ty-headline mb-3">{decisionLabel[card.decision]}</p>
          <div className="space-y-3">
            {card.factors.map((f) => (
              <div key={f.id}>
                <div className="mb-1 flex justify-between gap-2 text-[13px]">
                  <span>
                    {f.name} <span style={{ color: 'var(--text-soft)' }}>({f.weight}%)</span>
                  </span>
                  <span className="mono font-medium">{f.score.toFixed(1)}/10</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--surface-2)' }}>
                  <div className="h-full rounded-full" style={{ width: `${f.score * 10}%`, background: 'var(--accent)' }} />
                </div>
                <div className="ty-caption mt-1" style={{ color: 'var(--text-muted)' }}>
                  {f.note}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Named setups" subtitle="Framework strategies — confirm on your chart.">
          {!card.strategies.length ? (
            <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
              No named setup firing. That is fine — no trade is a valid decision.
            </p>
          ) : (
            <div className="space-y-3">
              {card.strategies.map((s) => (
                <div key={s.id + s.name} className="rounded-xl px-3 py-3" style={{ background: 'var(--surface-2)' }}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{s.name}</span>
                    <Chip tone={s.side === 'BUY' ? 'buy' : s.side === 'SELL' ? 'sell' : 'default'}>{s.side}</Chip>
                    <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                      conf {s.confidence}
                    </span>
                  </div>
                  <p className="ty-subhead mt-1">{s.why}</p>
                  {s.danger ? (
                    <p className="ty-caption mt-1" style={{ color: 'var(--warn, #b45309)' }}>
                      {s.danger}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Fundamentals & valuation" subtitle="Yahoo snapshot — banks/NBFCs need different rules.">
          {!fund?.status ? (
            <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
              {fund?.message || 'Loading fundamentals…'}
            </p>
          ) : (
            <div className="rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
              <ListRow label="P/E">{fund.pe != null ? fund.pe.toFixed(1) : '—'}</ListRow>
              <ListRow label="Forward P/E">{fund.forwardPe != null ? fund.forwardPe.toFixed(1) : '—'}</ListRow>
              <ListRow label="P/B">{fund.pb != null ? fund.pb.toFixed(2) : '—'}</ListRow>
              <ListRow label="PEG">{fund.peg != null ? fund.peg.toFixed(2) : '—'}</ListRow>
              <ListRow label="EV/EBITDA">{fund.evEbitda != null ? fund.evEbitda.toFixed(1) : '—'}</ListRow>
              <ListRow label="ROE">{fund.roe != null ? `${(Math.abs(fund.roe) <= 2 ? fund.roe * 100 : fund.roe).toFixed(1)}%` : '—'}</ListRow>
              <ListRow label="Debt/Equity">{fund.debtToEquity != null ? fund.debtToEquity.toFixed(2) : '—'}</ListRow>
              <ListRow label="FCF">{fund.freeCashflow != null ? money(fund.freeCashflow, 0) : '—'}</ListRow>
              <ListRow label="Street target">{fund.targetMean != null ? money(fund.targetMean) : '—'}</ListRow>
              <ListRow label="Margin of safety vs target">
                {mos == null ? '—' : <span className={mos >= 20 ? 'up' : mos < 0 ? 'down' : ''}>{mos.toFixed(1)}%</span>}
              </ListRow>
            </div>
          )}
        </Card>

        <Card title="Risk / reward & size" subtitle="Prefer ≥ 1:2 after costs. Size from your risk %.">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Entry ₹">
              <input className="field mono" type="number" value={entry || ''} onChange={(e) => setEntry(Number(e.target.value))} />
            </Field>
            <Field label="Stop ₹">
              <input className="field mono" type="number" value={stop || ''} onChange={(e) => setStop(Number(e.target.value))} />
            </Field>
            <Field label="Target ₹">
              <input className="field mono" type="number" value={target || ''} onChange={(e) => setTarget(Number(e.target.value))} />
            </Field>
            <Field label="Est. costs ₹">
              <input className="field mono" type="number" value={costs || ''} onChange={(e) => setCosts(Number(e.target.value))} />
            </Field>
          </div>
          <div className="mt-4 rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
            <ListRow label="Gross R:R">{rr ? `1 : ${rr.toFixed(2)}` : '—'}</ListRow>
            <ListRow label="Net R:R after costs">{netRr ? `1 : ${netRr.toFixed(2)}` : '—'}</ListRow>
            <ListRow label="Break-even win rate">{netRr ? `${(beWin * 100).toFixed(0)}%` : '—'}</ListRow>
            <ListRow label={`Qty at ${risk.maxRiskPct}% risk`}>{qty ? `${qty} shares` : '—'}</ListRow>
            <ListRow label="Planned net loss">{money(plannedLoss, 0)}</ListRow>
            <ListRow label="Potential net profit">{money(plannedProfit, 0)}</ListRow>
            <ListRow label="Daily loss cap">{money(risk.maxDailyLoss, 0)}</ListRow>
          </div>
          <Button
            size="sm"
            variant="primary"
            className="mt-3"
            disabled={!qty || card.decision === 'reject'}
            onClick={() =>
              navigate(
                `/trade?symbol=${encodeURIComponent(symbol)}&side=BUY&qty=${qty}&sl=${stop}&tp=${target}`,
              )
            }
          >
            Send levels to Trade
          </Button>
        </Card>
      </div>

      <Card
        title="14. Pre-trade checklist"
        subtitle={`${progress.done}/${progress.total} verified`}
        action={<Chip tone={progress.complete ? 'ok' : 'warn'}>{progress.pct}%</Chip>}
      >
        <div className="mb-3 h-2 overflow-hidden rounded-full" style={{ background: 'var(--surface-2)' }}>
          <div className="h-full rounded-full" style={{ width: `${progress.pct}%`, background: 'var(--buy)' }} />
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          {PRETRADE_CHECKLIST.map((item) => (
            <label
              key={item.id}
              className="flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2"
              style={{ background: checked[item.id] ? 'color-mix(in oklab, var(--buy) 12%, transparent)' : 'var(--surface-2)' }}
            >
              <input type="checkbox" className="mt-1" checked={Boolean(checked[item.id])} onChange={() => toggle(item.id)} />
              <span className="ty-subhead">{item.label}</span>
            </label>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setChecked({})}>
            Reset checklist
          </Button>
          {!progress.complete ? (
            <span className="ty-footnote self-center" style={{ color: 'var(--text-muted)' }}>
              Verification incomplete — do not force a trade.
            </span>
          ) : (
            <span className="ty-footnote self-center up">Checklist complete — still manage risk live.</span>
          )}
        </div>
      </Card>
    </div>
  )
}
