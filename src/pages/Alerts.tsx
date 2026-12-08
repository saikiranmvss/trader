import { useNavigate } from 'react-router-dom'
import { LiveBadge } from '@/components/PageBits'
import { Button, Card, Chip, ListRow, Notice, PageHeader } from '@/components/ui'
import { supabaseConfigured } from '@/lib/supabase'
import { GLOBAL_MARKETS } from '@/lib/yahoo'
import { useLiveStore } from '@/store/liveStore'

export function Alerts() {
  const navigate = useNavigate()
  const { connected, lastError, quoteMap, news, feed } = useLiveStore()
  const priced = Object.values(quoteMap).filter((q) => q.ltp > 0)
  const angelN = priced.filter((q) => q.source === 'angel').length
  const yahooN = priced.filter((q) => q.source === 'yahoo').length
  const streamN = feed.symbols || priced.length
  const sourceLabel =
    feed.source === 'angel'
      ? 'Angel One SmartStream (WebSocket)'
      : feed.source === 'yahoo'
        ? 'Yahoo Finance streamer (WebSocket)'
        : 'Starting…'
  const statusLabel =
    feed.status === 'live' ? 'Streaming' : feed.status === 'reconnecting' || feed.status === 'connecting' ? 'Connecting' : 'Idle'

  return (
    <div className="space-y-5">
      <PageHeader title="Status" subtitle="Health of the services TRADER depends on." actions={<LiveBadge />} />

      {connected && lastError ? <Notice tone="danger">{lastError}</Notice> : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Services" bodyClassName="!py-1">
          <ListRow label="Angel One session" description="Needed for your portfolio, funds and live orders">
            <Chip tone={connected ? 'ok' : 'danger'}>{connected ? 'Connected' : 'Not connected'}</Chip>
          </ListRow>
          <ListRow
            label="Live prices"
            description={`${streamN} symbols subscribed · ${priced.length} with a price · Nifty 50 always on`}
          >
            <Chip tone={priced.length ? 'ok' : 'default'}>{statusLabel}</Chip>
          </ListRow>
          <ListRow label="Price source" description={sourceLabel}>
            <Chip tone={feed.status === 'live' ? 'ok' : 'default'}>
              {feed.source === 'angel' ? 'Angel WS' : feed.source === 'yahoo' ? 'Yahoo WS' : '—'}
            </Chip>
          </ListRow>
          <ListRow
            label="Tick mix"
            description={`${angelN} from Angel · ${yahooN} from Yahoo (incl. ${GLOBAL_MARKETS.length} world markets when open)`}
          >
            <Chip tone="ok">Mixed OK</Chip>
          </ListRow>
          <ListRow label="News feed" description={news.length ? `${news.length} unique headlines (multi-source, deduped)` : 'No headlines loaded'}>
            <Chip tone={news.length ? 'ok' : 'warn'}>{news.length ? 'Working' : 'Unavailable'}</Chip>
          </ListRow>
          <ListRow label="Cloud sync" description="Saves your settings across devices">
            <Chip tone={supabaseConfigured ? 'ok' : 'default'}>{supabaseConfigured ? 'Available' : 'Not set up'}</Chip>
          </ListRow>
          {!connected ? (
            <div className="pb-3 pt-2">
              <Button size="sm" variant="primary" onClick={() => navigate('/onboarding')}>
                Connect Angel One
              </Button>
            </div>
          ) : null}
        </Card>

        <Card title="How live updates work">
          <div className="space-y-3 ty-subhead" style={{ color: 'var(--text-muted)' }}>
            <p>
              Prices are pushed over <b>WebSockets</b>, not a Refresh button. When Angel One is signed in, ticks come from{' '}
              <b>Angel SmartStream</b>. If that feed is unavailable (or you are not signed in), TRADER uses the{' '}
              <b>Yahoo Finance</b> public streamer for NSE/BSE names and world markets.
            </p>
            <p>
              The Status line used to show only your active watchlist size — that looked like “15 stocks”. It now shows the full
              subscription (Nifty 50 + watchlists + positions + whatever page you open). Open Top movers or Scanners to pull in a
              wider universe for that screen.
            </p>
            <p>Trading (live orders) still goes only through Angel One. Paper mode never sends broker orders.</p>
          </div>
        </Card>

        <Card title="Placing orders">
          <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
            Angel One only accepts orders from the static IP address registered on your SmartAPI app. If orders are rejected while
            prices and portfolio still load, check that your registered IP matches the server sending the order.
          </p>
          <p className="ty-subhead mt-3" style={{ color: 'var(--text-muted)' }}>
            Paper mode never sends orders, so it is always safe to practise.
          </p>
        </Card>
      </div>
    </div>
  )
}
