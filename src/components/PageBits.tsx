import { RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { useLiveStore } from '@/store/liveStore'
import { Button, Notice } from './ui'

export function ConnectNotice({ message }: { message?: string }) {
  const connected = useLiveStore((s) => s.connected)
  const navigate = useNavigate()
  if (connected) return null
  return (
    <Notice
      tone="warn"
      title="Angel One isn't connected"
      action={
        <Button size="sm" variant="primary" onClick={() => navigate('/onboarding')}>
          Connect
        </Button>
      }
    >
      {message ?? 'Connect your account to see live prices and your portfolio.'}
    </Notice>
  )
}

export function RefreshButton({ onClick }: { onClick?: () => Promise<void> | void }) {
  const loading = useLiveStore((s) => s.loading)
  const refreshAll = useLiveStore((s) => s.refreshAll)
  return (
    <Button size="sm" onClick={() => void (onClick ?? refreshAll)()} disabled={loading}>
      <RefreshCw size={14} strokeWidth={2} className={clsx(loading && 'animate-spin')} />
      {loading ? 'Refreshing…' : 'Refresh'}
    </Button>
  )
}

export function ErrorNotice() {
  const lastError = useLiveStore((s) => s.lastError)
  const connected = useLiveStore((s) => s.connected)
  if (!connected || !lastError) return null
  return <Notice tone="danger">{lastError}</Notice>
}
