import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip } from '@/components/ui'
import { supabaseConfigured } from '@/lib/supabase'
import { useLiveStore } from '@/store/liveStore'

export function Alerts() {
  const { connected, lastError, loading, refreshAll } = useLiveStore()

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <IndexStrip />
        <Button onClick={() => refreshAll()} disabled={loading}>Refresh ops</Button>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title="Live health">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Angel session</span><Chip tone={connected ? 'ok' : 'danger'}>{connected ? 'Live' : 'Down'}</Chip></div>
            <div className="flex justify-between"><span>Supabase</span><Chip tone={supabaseConfigured ? 'ok' : 'default'}>{supabaseConfigured ? 'Configured' : 'Missing'}</Chip></div>
            <div className="flex justify-between"><span>News API</span><Chip tone="ok">/api/news</Chip></div>
            <div className="flex justify-between"><span>Angel proxy</span><Chip tone="ok">/api/angel/*</Chip></div>
          </div>
          {lastError && <div className="mt-3 text-xs down">{lastError}</div>}
        </Card>
        <Card title="Cloudflare">
          <div className="text-sm">Domain: trader.cloudteor.com</div>
          <div className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            Set Pages secret <code>ANGEL_API_KEY</code> for server-side login fallback.
          </div>
        </Card>
        <Card title="Order IP note">
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Angel may reject place/modify/cancel if Cloudflare egress IP ≠ your registered static IP.
            Quotes/portfolio usually still work after login.
          </div>
        </Card>
      </div>
    </div>
  )
}
