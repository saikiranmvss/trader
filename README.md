# TRADER

NSE/BSE terminal: Angel One trading, free news → consequence → trade, Supabase persistence, Cloudflare Pages deploy.

## Quick start

```bash
cd D:\wamp64\www\trader
npm install
npm run dev
```

Open http://localhost:5173

1. Complete **Onboarding** (Angel fields + risk limits)
2. Use **Markets / Trade / News / Intelligence / Alerts**
3. Toggle **Light/Dark** in header

## Env

Copy `.env.example` → `.env`:

```
VITE_SUPABASE_URL=https://xxx.supabase.co
VITE_SUPABASE_ANON_KEY=...
VITE_APP_MODE=paper
```

Run `supabase/schema.sql` in the Supabase SQL editor.

## Deploy (Cloudflare Pages)

```bash
npm run build
npm run deploy
```

## Stack

- React + Vite + Tailwind v4
- Zustand (theme, risk, paper/live)
- Supabase (schema ready)
- Mock live ticks until Angel WebSocket is wired via Worker proxy

## Design refs

See `design-refs/` and `PLAN.md` (150 features).
