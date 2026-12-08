# Accounts & admin

## TRADER account (everyone)

- **Create account / Log in** at `/auth`
- **Forgot password** sends a Supabase reset email
- **Account** page (`/account`): display name, change password, Angel link on this device
- Cloud sync: watchlists, alerts, journal, paper, settings  
- **Never** synced: Angel PIN, TOTP, JWT, refresh or feed tokens

## Admin console (`/admin`)

Visible only when `profiles.role = admin` (or the bootstrap admin email).

Admins can:

- List / search accounts  
- Create accounts (optionally as admin)  
- Reset passwords  
- Promote / demote admin  
- Disable / enable (also bans login in Auth)  
- Delete accounts  

All admin APIs use the **service role on the server** (`/api/admin/*`). The browser only sends the admin’s session JWT.

## Pre-created admin

Default (override with env):

| Field | Value |
|-------|--------|
| Email | `admin@cloudteor.com` |
| Password | `TraderAdmin!2026` |

**Change this password immediately after first login.**

### One-time setup

1. Run SQL migrations `001_user_data.sql` and `002_profiles_roles.sql` (or full `schema.sql`).
2. Add to `.env` (local) / Cloudflare Pages secrets (prod):
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_URL` (or rely on `VITE_SUPABASE_URL` where available)
   - optional `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `BOOTSTRAP_SECRET`
3. Seed admin:

```bash
node scripts/seed-admin.mjs
```

Or with bootstrap secret:

```bash
curl -X POST https://trader.cloudteor.com/api/admin/bootstrap \
  -H "content-type: application/json" \
  -d "{\"secret\":\"YOUR_BOOTSTRAP_SECRET\"}"
```

4. Pages secrets (then `npm run deploy`):

```bash
npx wrangler pages secret put SUPABASE_SERVICE_ROLE_KEY --project-name=trader
npx wrangler pages secret put TRADER_SUPABASE_URL --project-name=trader
# value = https://YOUR_REF.supabase.co  (Project URL, not an API key)
npx wrangler pages secret put BOOTSTRAP_SECRET --project-name=trader
npx wrangler pages secret put ADMIN_EMAIL --project-name=trader
```

Note: use `TRADER_SUPABASE_URL` (not only `SUPABASE_URL`) — Pages was not reliably exposing `SUPABASE_URL` to Functions.
