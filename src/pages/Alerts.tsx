import { useNavigate } from 'react-router-dom'
import { RefreshButton } from '@/components/PageBits'
import { Button, Card, Chip, ListRow, Notice, PageHeader } from '@/components/ui'
import { supabaseConfigured } from '@/lib/supabase'
import { useLiveStore } from '@/store/liveStore'

export function Alerts() {
  const navigate = useNavigate()
  const { connected, lastError, quotes, news } = useLiveStore()

  return (
    <div className="space-y-5">
      <PageHeader
        title="Status"
        subtitle="Health of the services TRADER depends on."
        actions={<RefreshButton />}
      />

      {connected && lastError ? <Notice tone="danger">{lastError}</Notice> : null}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Services" bodyClassName="!py-1">
          <ListRow label="Angel One session" description="Login used for prices, portfolio and orders">
            <Chip tone={connected ? 'ok' : 'danger'}>{connected ? 'Connected' : 'Not connected'}</Chip>
          </ListRow>
          <ListRow label="Live prices" description={quotes.length ? `${quotes.length} stocks updating` : 'Waiting for data'}>
            <Chip tone={quotes.length ? 'ok' : 'default'}>{quotes.length ? 'Streaming' : 'Idle'}</Chip>
          </ListRow>
          <ListRow label="News feed" description={news.length ? `${news.length} headlines loaded` : 'No headlines loaded'}>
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

        <Card title="Placing orders">
          <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
            Angel One only accepts orders from the static IP address registered on your SmartAPI app. If orders are
            rejected while prices and portfolio still load, check that your registered IP matches the server
            sending the order.
          </p>
          <p className="ty-subhead mt-3" style={{ color: 'var(--text-muted)' }}>
            Paper mode never sends orders, so it's always safe to practise.
          </p>
        </Card>
      </div>
    </div>
  )
}
