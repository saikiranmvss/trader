import { Bell, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { LiveBadge } from '@/components/PageBits'
import { LivePrice } from '@/components/live'
import { TomorrowChip } from '@/components/forecast'
import { useForecasts } from '@/lib/forecast'
import { AlertDialog, Modal, RangeBar, StockSearch } from '@/components/market'
import { Button, Card, Change, EmptyState, Field, PageHeader } from '@/components/ui'
import { compact } from '@/lib/format'
import { bySymbol } from '@/lib/instruments'
import { useQuotesFor } from '@/lib/hooks'
import { useWatchStore } from '@/store/watchStore'
import { useLiveStore } from '@/store/liveStore'
import { SignalChip } from '@/components/signals'
import { newsFor } from '@/lib/newsIntel'
import { quoteSignal } from '@/lib/signals'

export function WatchlistsPage() {
  const navigate = useNavigate()
  const { lists, activeId, setActive, createList, renameList, deleteList, add, remove, move } = useWatchStore()
  const list = lists.find((l) => l.id === activeId) ?? lists[0]
  const { quoteMap } = useQuotesFor(list?.symbols ?? [])
  const { forecasts } = useForecasts(list?.symbols ?? [])
  const news = useLiveStore((s) => s.news)
  const [dialog, setDialog] = useState<'new' | 'rename' | null>(null)
  const [name, setName] = useState('')
  const [alertFor, setAlertFor] = useState('')

  const quotes = list.symbols.map((s) => quoteMap[s]).filter(Boolean)
  const up = quotes.filter((q) => q.changePct > 0).length

  return (
    <div className="space-y-5">
      <PageHeader
        title="Watchlists"
        subtitle="Every price streams live, with a next-session outlook for each stock."
        actions={
          <>
          <LiveBadge />
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setName('')
              setDialog('new')
            }}
          >
            <Plus size={14} /> New list
          </Button>
          </>
        }
      />

      <div className="scroll-x -mx-1 px-1">
        <div className="flex gap-2">
          {lists.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setActive(l.id)}
              className={clsx('chip !px-3.5 !py-1.5 !text-[13px]', l.id === list.id && 'chip-accent')}
            >
              {l.name}
              <span style={{ opacity: 0.6 }}>{l.symbols.length}</span>
            </button>
          ))}
        </div>
      </div>

      <Card
        title={list.name}
        subtitle={quotes.length ? `${up} up · ${quotes.length - up} down or flat` : `${list.symbols.length} stocks`}
        action={
          <>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setName(list.name)
                setDialog('rename')
              }}
            >
              Rename
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => window.confirm(`Delete “${list.name}”?`) && deleteList(list.id)}
            >
              Delete
            </Button>
          </>
        }
        bodyClassName="!pt-4"
      >
        <StockSearch placeholder={`Add a stock to ${list.name}`} onSelect={(i) => add(i.symbol, list.id)} />

        {list.symbols.length ? (
          <div className="scroll-x mt-3">
            <table className="table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th className="num">Price</th>
                  <th className="num">Change</th>
                  <th className="hidden w-40 lg:table-cell">Day range</th>
                  <th className="num hidden md:table-cell">Volume</th>
                  <th className="hidden sm:table-cell">Signal</th>
                  <th className="num">Next session</th>
                  <th className="num">Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.symbols.map((s, idx) => {
                  const q = quoteMap[s]
                  return (
                    <tr key={s}>
                      <td className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(s)}`)}>
                        <div className="font-medium">{s}</div>
                        <div className="ty-caption max-w-[200px] truncate" style={{ color: 'var(--text-soft)' }}>
                          {bySymbol(s)?.name}
                        </div>
                      </td>
                      <td className="num"><LivePrice value={q?.ltp} /></td>
                      <td className="num">{q ? <Change value={q.change} pctValue={q.changePct} /> : '—'}</td>
                      <td className="hidden lg:table-cell">{q ? <RangeBar low={q.low} high={q.high} value={q.ltp} labels={false} /> : null}</td>
                      <td className="num mono hidden md:table-cell">{q ? compact(q.volume) : '—'}</td>
                      <td className="hidden sm:table-cell">
                        {q ? (
                          (() => {
                            const sig = quoteSignal(q, newsFor(s, news))
                            return (
                              <span title={sig.reasons.slice(0, 3).map((r) => r.text).join(' · ')}>
                                <SignalChip signal={sig} />
                              </span>
                            )
                          })()
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="num"><TomorrowChip f={forecasts[s]} showRange /></td>
                      <td className="num">
                        <div className="flex items-center justify-end gap-1">
                          <Button size="sm" variant="buy" className="!px-3" onClick={() => navigate(`/trade?side=BUY&symbol=${encodeURIComponent(s)}`)}>
                            B
                          </Button>
                          <Button size="sm" variant="sell" className="!px-3" onClick={() => navigate(`/trade?side=SELL&symbol=${encodeURIComponent(s)}`)}>
                            S
                          </Button>
                          <button type="button" className="btn btn-ghost !p-1.5" aria-label={`Alert for ${s}`} onClick={() => setAlertFor(s)}>
                            <Bell size={15} />
                          </button>
                          <button type="button" className="btn btn-ghost !p-1.5 hidden sm:inline-flex" aria-label="Move up" disabled={idx === 0} onClick={() => move(s, -1)}>
                            <ChevronUp size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost !p-1.5 hidden sm:inline-flex"
                            aria-label="Move down"
                            disabled={idx === list.symbols.length - 1}
                            onClick={() => move(s, 1)}
                          >
                            <ChevronDown size={15} />
                          </button>
                          <button type="button" className="btn btn-ghost !p-1.5" aria-label={`Remove ${s}`} onClick={() => remove(s)} style={{ color: 'var(--sell)' }}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="This list is empty" description="Search above to add stocks to it." />
        )}
      </Card>

      <Modal
        open={dialog !== null}
        onClose={() => setDialog(null)}
        title={dialog === 'new' ? 'New watchlist' : 'Rename watchlist'}
        footer={
          <>
            <Button onClick={() => setDialog(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!name.trim()}
              onClick={() => {
                if (dialog === 'new') createList(name)
                else renameList(list.id, name)
                setDialog(null)
              }}
            >
              {dialog === 'new' ? 'Create' : 'Save'}
            </Button>
          </>
        }
      >
        <Field label="Name">
          <input className="field" autoFocus value={name} placeholder="For example, Swing ideas" onChange={(e) => setName(e.target.value)} />
        </Field>
      </Modal>

      <AlertDialog symbol={alertFor} open={Boolean(alertFor)} onClose={() => setAlertFor('')} />
    </div>
  )
}
