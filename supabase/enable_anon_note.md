# Enable Supabase Anonymous Auth (for easy sync)

1. Supabase Dashboard → **Authentication** → **Providers**
2. Enable **Anonymous sign-ins**
3. Save

Then `npm run deploy` settings sync will write `user_settings` / `risk_limits`.
