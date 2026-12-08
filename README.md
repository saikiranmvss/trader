# TRADER (live)

Roboto UI · Angel One SmartAPI · free RSS news · Supabase · Cloudflare Pages

**https://trader.cloudteor.com**

## Documentation (beginner guides)

Plain-English guides for every page and feature: **[docs/README.md](./docs/README.md)**

## Daily commands

```bash
# Terminal 1 — local API (Angel + news)
npm run dev:api

# Terminal 2 — UI
npm run dev

# DB schema
npm run migrate

# Production
npm run deploy
```

## Accounts

1. Create / log in with email (Supabase Auth) — syncs watchlists, alerts, journal, paper, settings
2. Connect Angel One (PIN + TOTP) on each device for the trading day — tokens stay device-local
3. Run `supabase/migrations/001_user_data.sql` in the Supabase SQL editor if upgrading an existing project
4. Enable **Email** provider in Supabase Auth (confirm email optional)

## Onboarding (required for live broker data)

1. API key (SmartAPI app)
2. Client code
3. PIN / password
4. TOTP from authenticator
5. Risk limits

## Cloudflare secrets

```bash
npx wrangler pages secret put ANGEL_API_KEY --project-name=trader
npx wrangler pages secret put ANGEL_CLIENT_PUBLIC_IP --project-name=trader
```

Use your registered Angel static IP for `ANGEL_CLIENT_PUBLIC_IP`.

## Note on orders

Angel may reject place/modify/cancel if request egress IP ≠ registered static IP. Quotes, holdings, positions, orders book usually work after login.
