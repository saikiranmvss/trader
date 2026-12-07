import { Download, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Modal, StockSearch } from '@/components/market'
import { Button, Card, Chip, EmptyState, Field, PageHeader, Segmented, StatCard, Switch } from '@/components/ui'
import { inr, signedMoney } from '@/lib/format'
import { downloadFile, toCsv } from '@/lib/hooks'
import { useAppStore } from '@/store/appStore'
import { entryPnl, entryR, useJournalStore, type JournalEntry } from '@/store/journalStore'
import { useLiveStore } from '@/store/liveStore'

const blank = { symbol: '', side: 'BUY' as const, qty: 1, entry: 0, stop: 0, target: 0, thesis: '', tags: '' }

export function JournalPage() {
  const { entries, add, update, remove } = useJournalStore()
  const tradeMode = useAppStore((s) => s.tradeMode)
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const [filter, setFilter] = useState<'all' | 'open' | 'closed'>('all')
  const [draft, setDraft] = useState<typeof blank | null>(null)
  const [closing, setClosing] = useState<JournalEntry | null>(null)
  const [exit, setExit] = useState(0)
  const [followed, setFollowed] = useState(true)
  const [lesson, setLesson] = useState('')

  const closed = entries.filter((e) => e.exit !== undefined)
  const wins = closed.filter((e) => (entryPnl(e) ?? 0) > 0)
  const total = closed.reduce((s, e) => s + (entryPnl(e) ?? 0), 0)
  const rs = closed.map(entryR).filter((r): r is number => r !== null)
  const avgR = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0
  const shown = entries.filter((e) => filter === 'all' || (filter === 'open' ? e.exit === undefined : e.exit !== undefined))

  const exportCsv = () =>
    downloadFile(
      `trader-journal-${new Date().toISOString().slice(0, 10)}.csv`,
      toCsv(
        entries.map((e) => ({
          date: e.date,
          symbol: e.symbol,
          side: e.side,
          qty: e.qty,
          entry: e.entry,
          stop: e.stop,
          target: e.target,
          exit: e.exit ?? '',
          pnl: entryPnl(e) ?? '',
          r_multiple: entryR(e)?.toFixed(2) ?? '',
          mode: e.mode,
          followed_plan: e.followedPlan ?? '',
          thesis: e.thesis,
          tags: e.tags.join(' '),
          lesson: e.lesson ?? '',
        })),
      ),
    )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Trade journal"
        subtitle="Write down why you trade and what you learn. Orders from the trade ticket are logged automatically."
        actions={
          <>
            <Button size="sm" disabled={!entries.length} onClick={exportCsv}>
              <Download size={14} /> Export CSV
            </Button>
            <Button size="sm" variant="primary" onClick={() => setDraft({ ...blank })}>
              <Plus size={14} /> New entry
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Closed trades" value={String(closed.length)} foot={`${entries.length - closed.length} still open`} />
        <StatCard label="Win rate" value={closed.length ? `${((wins.length / closed.length) * 100).toFixed(0)}%` : '—'} foot={`${wins.length} winners`} />
        <StatCard label="Net P&L" value={closed.length ? signedMoney(total, 0) : '—'} tone={total > 0 ? 'up' : total < 0 ? 'down' : undefined} />
        <StatCard label="Average R" value={rs.length ? `${avgR >= 0 ? '+' : ''}${avgR.toFixed(2)}R` : '—'} foot="Profit as a multiple of risk" />
      </div>

      <Segmented
        value={filter}
        onChange={setFilter}
        options={[
          { id: 'all', label: `All (${entries.length})` },
          { id: 'open', label: 'Open' },
          { id: 'closed', label: 'Closed' },
        ]}
      />

      <Card bodyClassName="!py-1">
        {shown.length ? (
          shown.map((e) => {
            const pnl = entryPnl(e)
            const r = entryR(e)
            const live = quoteMap[e.symbol]?.ltp
            const openPnl = e.exit === undefined && live ? (live - e.entry) * e.qty * (e.side === 'BUY' ? 1 : -1) : null
            return (
              <div key={e.id} className="list-row !items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="list-row-label font-medium">{e.symbol}</span>
                    <Chip tone={e.side === 'BUY' ? 'buy' : 'sell'}>{e.side === 'BUY' ? 'Long' : 'Short'}</Chip>
                    <Chip>{e.mode === 'paper' ? 'Paper' : 'Live'}</Chip>
                    {e.tags.map((t) => (
                      <Chip key={t} tone="accent">
                        {t}
                      </Chip>
                    ))}
                  </div>
                  <div className="list-row-desc mono mt-1">
                    {e.qty} @ {inr(e.entry)} · SL {e.stop ? inr(e.stop) : '—'} · TGT {e.target ? inr(e.target) : '—'}
                    {e.exit !== undefined ? ` · exit ${inr(e.exit)}` : ''}
                  </div>
                  {e.thesis ? <p className="ty-subhead mt-1.5">{e.thesis}</p> : null}
                  {e.lesson ? (
                    <p className="ty-footnote mt-1" style={{ color: 'var(--text-muted)' }}>
                      Lesson: {e.lesson}
                    </p>
                  ) : null}
                  <div className="ty-caption mt-1" style={{ color: 'var(--text-soft)' }}>
                    {new Date(e.date).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {pnl !== null ? (
                    <div className="text-right">
                      <div className={`mono font-semibold ${pnl >= 0 ? 'up' : 'down'}`}>{signedMoney(pnl)}</div>
                      {r !== null ? <div className="ty-caption mono">{r >= 0 ? '+' : ''}{r.toFixed(2)}R</div> : null}
                    </div>
                  ) : openPnl !== null ? (
                    <div className={`mono text-[14px] ${openPnl >= 0 ? 'up' : 'down'}`}>{signedMoney(openPnl)} open</div>
                  ) : null}
                  <div className="flex gap-1">
                    {e.exit === undefined ? (
                      <Button
                        size="sm"
                        onClick={() => {
                          setClosing(e)
                          setExit(Number((live ?? e.entry).toFixed(2)))
                          setFollowed(true)
                          setLesson('')
                        }}
                      >
                        Close
                      </Button>
                    ) : null}
                    <button type="button" className="btn btn-ghost !p-1.5" aria-label="Delete entry" onClick={() => window.confirm('Delete this entry?') && remove(e.id)} style={{ color: 'var(--sell)' }}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })
        ) : (
          <EmptyState title="No journal entries" description="Entries appear when you place orders, or add one manually." />
        )}
      </Card>

      <Modal
        open={Boolean(draft)}
        onClose={() => setDraft(null)}
        title="New journal entry"
        width="max-w-lg"
        footer={
          <>
            <Button onClick={() => setDraft(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!draft?.symbol || !draft.entry || draft.qty < 1}
              onClick={() => {
                if (!draft) return
                add({
                  symbol: draft.symbol,
                  side: draft.side,
                  qty: draft.qty,
                  entry: draft.entry,
                  stop: draft.stop,
                  target: draft.target,
                  thesis: draft.thesis,
                  tags: draft.tags.split(/[,\s]+/).filter(Boolean),
                  mode: tradeMode,
                })
                setDraft(null)
              }}
            >
              Save entry
            </Button>
          </>
        }
      >
        {draft ? (
          <div className="space-y-4">
            <Field label="Stock">
              {draft.symbol ? (
                <div className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: 'var(--surface-2)' }}>
                  <span className="font-medium">{draft.symbol}</span>
                  <Button size="sm" variant="ghost" onClick={() => setDraft({ ...draft, symbol: '' })}>
                    Change
                  </Button>
                </div>
              ) : (
                <StockSearch
                  kind="E"
                  onSelect={(i) => setDraft({ ...draft, symbol: i.symbol, entry: Number((quoteMap[i.symbol]?.ltp ?? 0).toFixed(2)) })}
                />
              )}
            </Field>
            <Segmented
              full
              value={draft.side}
              onChange={(v) => setDraft({ ...draft, side: v as 'BUY' })}
              options={[
                { id: 'BUY', label: 'Long' },
                { id: 'SELL', label: 'Short' },
              ]}
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(['qty', 'entry', 'stop', 'target'] as const).map((k) => (
                <Field key={k} label={k === 'qty' ? 'Quantity' : k === 'entry' ? 'Entry (₹)' : k === 'stop' ? 'Stop (₹)' : 'Target (₹)'}>
                  <input className="field mono" type="number" step="0.05" value={draft[k]} onChange={(ev) => setDraft({ ...draft, [k]: Number(ev.target.value) })} />
                </Field>
              ))}
            </div>
            <Field label="Thesis">
              <textarea className="field min-h-20" value={draft.thesis} placeholder="Why are you taking this trade?" onChange={(ev) => setDraft({ ...draft, thesis: ev.target.value })} />
            </Field>
            <Field label="Tags" hint="Separate with commas, for example: breakout, news">
              <input className="field" value={draft.tags} onChange={(ev) => setDraft({ ...draft, tags: ev.target.value })} />
            </Field>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(closing)}
        onClose={() => setClosing(null)}
        title={`Close ${closing?.symbol ?? ''}`}
        footer={
          <>
            <Button onClick={() => setClosing(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!exit}
              onClick={() => {
                if (!closing) return
                update(closing.id, { exit, exitDate: new Date().toISOString(), followedPlan: followed, lesson })
                setClosing(null)
              }}
            >
              Close trade
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Exit price (₹)">
            <input className="field mono" type="number" step="0.05" value={exit} onChange={(e) => setExit(Number(e.target.value))} />
          </Field>
          <div className="list-row !px-0">
            <div>
              <div className="list-row-label">I followed my plan</div>
              <div className="list-row-desc">Entry, stop and size as written</div>
            </div>
            <Switch label="Followed plan" checked={followed} onChange={setFollowed} />
          </div>
          <Field label="Lesson (optional)">
            <textarea className="field min-h-16" value={lesson} placeholder="What would you repeat or avoid next time?" onChange={(e) => setLesson(e.target.value)} />
          </Field>
        </div>
      </Modal>
    </div>
  )
}
