import { useNavigate } from 'react-router-dom'
import { useLiveStore } from '@/store/liveStore'
import { Button, Notice } from './ui'
import { LiveBadge } from './live'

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
      {message ??
        'Live market prices still stream without login. Connect Angel One for your portfolio, funds and live orders. Sessions expire daily — use Connect again each morning.'}
    </Notice>
  )
}

export { LiveBadge }

export function ErrorNotice() {
  const lastError = useLiveStore((s) => s.lastError)
  const connected = useLiveStore((s) => s.connected)
  if (!connected || !lastError) return null
  return <Notice tone="danger">{lastError}</Notice>
}
