import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip } from '@/components/ui'
import { alerts, auditLog } from '@/data/mock'
import { supabaseConfigured } from '@/lib/supabase'

export function Alerts() {
  return (
    <div className="space-y-3">
      <IndexStrip />
      <div className="flex flex-wrap gap-2">
        {['Alerts & Automation', 'Automation Assist', 'Ops & Jobs', 'Deployment & Security'].map((t, i) => (
          <Chip key={t} tone={i === 0 ? 'accent' : 'default'}>{t}</Chip>
        ))}
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.2fr_1fr]">
        <Card title="Alerts Center" action={<Button variant="primary">New Alert</Button>}>
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Status</th><th>Type</th><th>Symbol</th><th>Rule</th><th></th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.id}>
                    <td><Chip tone={a.status === 'Active' ? 'ok' : 'default'}>{a.status}</Chip></td>
                    <td>{a.type}</td>
                    <td>{a.symbol}</td>
                    <td>{a.rule}</td>
                    <td className="text-right"><Button variant="ghost" className="!py-1">Edit</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Browser Push</label>
            <label className="flex items-center gap-2"><input type="checkbox" /> Email</label>
          </div>
        </Card>

        <Card title="Automation Assist" action={<Chip tone="danger">Confirm required</Chip>}>
          <div className="space-y-3 text-sm">
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
              If 1D move &gt; +2% on HDFCBANK → <strong>Consider Buy</strong>
              <div className="mt-2"><Button variant="buy" className="!py-1.5 text-xs">Review Trade</Button></div>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
              If news keyword “raid” on holdings → <strong>Alert only</strong>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--sell)', background: 'var(--sell-bg)' }}>
              <div className="font-semibold down">DANGER: Armed Autopilot</div>
              <div className="mt-1 text-xs">Disabled by default. Time-boxed only. No silent live orders.</div>
              <div className="mt-2"><Button variant="sell" className="!py-1.5 text-xs" disabled>Confirm to Arm</Button></div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title="Live Health Console">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>WebSocket</span><Chip tone="ok">Connected</Chip></div>
            <div className="flex justify-between"><span>Worker Proxy</span><Chip tone="ok">Healthy</Chip></div>
            <div className="flex justify-between"><span>News Ingest</span><Chip tone="ok">OK</Chip></div>
            <div className="flex justify-between">
              <span>Supabase</span>
              <Chip tone={supabaseConfigured ? 'ok' : 'default'}>
                {supabaseConfigured ? 'Connected' : 'Not configured'}
              </Chip>
            </div>
          </div>
        </Card>
        <Card title="Cron Jobs">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Pre-Market Brief</span><span className="mono text-xs">0 3 * * 1-5</span></div>
            <div className="flex justify-between"><span>News Refresh</span><span className="mono text-xs">*/5 * * * *</span></div>
            <div className="flex justify-between"><span>Scrip Sync</span><span className="mono text-xs">30 1 * * *</span></div>
          </div>
        </Card>
        <Card title="API Proxy / Secrets">
          <ul className="space-y-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            <li>✓ Secrets vault (Cloudflare)</li>
            <li>✓ No tokens in client logs</li>
            <li>✓ Rate-limit / backoff</li>
            <li>• Wire Angel Worker routes</li>
          </ul>
          <Button className="mt-3" variant="primary">Manage Secrets</Button>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Audit Log">
          <table className="table">
            <thead>
              <tr><th>Time</th><th>Symbol</th><th>Action</th><th>Status</th></tr>
            </thead>
            <tbody>
              {auditLog.map((a) => (
                <tr key={`${a.time}-${a.symbol}`}>
                  <td className="mono">{a.time}</td>
                  <td>{a.symbol}</td>
                  <td>{a.action}</td>
                  <td>
                    <Chip tone={a.status === 'Success' ? 'ok' : a.status === 'Rejected' ? 'danger' : 'accent'}>
                      {a.status}
                    </Chip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Cloudflare Deployment">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
              <Chip tone="accent">Paper / Staging</Chip>
              <div className="mt-2 text-sm">trader-staging.pages.dev</div>
              <div className="text-xs" style={{ color: 'var(--text-soft)' }}>Build ready</div>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)' }}>
              <Chip tone="danger">Live / Production</Chip>
              <div className="mt-2 text-sm">trader.pages.dev</div>
              <div className="text-xs" style={{ color: 'var(--text-soft)' }}>Deploy via `npm run deploy`</div>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <Button>Export CSV</Button>
            <Button>Backup JSON</Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
