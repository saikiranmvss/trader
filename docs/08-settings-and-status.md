# Settings & status

## Settings (`/settings`)

### Appearance
- Light / Dark theme  
- Compact density (more rows on screen)

### Trading
- Paper / Live (same as header)  
- Risk limits: daily loss, risk %, max positions, require stop-loss

### Angel One
- Connect / reconnect (Client ID, PIN, TOTP)  
- Sign out  

Remember: sessions expire **every day**. Reconnect in the morning.

### TRADER account + cloud sync
Create account / log in with email. Syncs watchlists, alerts, journal, paper, theme and risk across devices.  
**Does not** sync Angel JWT, refresh token, PIN or TOTP. Use **Sync now** to force a push. Local file backup is still available.

### Backup & restore
Download a JSON backup of watchlists, paper state, journal, alerts, etc.  
Restore from a previous file after a new browser or wipe.

### Reset paper
Clears simulated cash/positions so you can practise again from scratch.

---

## Status (`/status`)

Think of this as the **engine room** screen.

Typical sections:

- **Angel session** — connected or not  
- **Live stream** — WebSocket up; symbol count; Angel vs Yahoo tick mix  
- **News** — last successful pull  
- **Cloud** — sync health if enabled  

**Why “Nifty 50–class” counts matter**

Status reports how many symbols are on the **stream**, not “only your watchlist”. A larger number means the core universe + your lists are subscribed.

**Positive**

- Quick way to see “is data live?” before you trust Movers or Trade.  
- Explains whether ticks are broker or public feed.

---

## Get started / Onboarding (`/onboarding`)

Same connection + risk wizard as day one. Use it whenever the header says **Not connected**.
