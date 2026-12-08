# FAQ

### Why create a TRADER account?
So watchlists, alerts, journal, paper trades and settings follow you on phone and laptop. It is separate from Angel One.

### Does the TRADER account stop daily Angel reconnect?
No. Angel still expires about once per day. Same day, this device can refresh the token without TOTP. After expiry you reconnect Angel again.

### Are Angel tokens stored in Supabase?
No. Only non-secret link info (like client code flag). Broker tokens stay in this browser.

### Do I need Angel One to use TRADER?
No for watching prices, news, scanners, forecasts, and Paper practice.  
Yes for real portfolio, funds, holdings, live orders, and GTT.

### Why does the header say Connected but Overview says Not connected?
That was an older sync issue. After reconnect, both should follow the same Angel session. If they disagree, open **Settings → Connect** once, or refresh after login. **Status** shows the real session state.

### Why does Status show ~50+ stocks when my watchlist is smaller?
The live stream includes a **core universe** (Nifty 50–class names and indices) plus your lists — not watchlist-only.

### Are live updates WebSockets?
Yes. Angel SmartStream when logged in; Yahoo stream as backup / when logged out. See [Live prices & charts](./03-live-prices-and-charts.md).

### Is the forecast AI?
No. It is a **statistical** model with ranges and hit rates. Scanners are pure price rules. News impact uses keyword/rules — not a chat AI predicting sure gains.

### Can signals and forecasts disagree?
Yes. Signals/news look at recent attention; forecasts look at next-session stats; scanners look at the tape **now**. Use all three as context.

### Do price alerts work if I close the laptop?
No. Keep the TRADER tab open for in-app alerts. For real protection use stop-loss / GTT at the broker.

### Where are my watchlists stored?
On this device (browser storage). Use **Settings → Backup** regularly. Cloud sync only if enabled for your deploy.

### Paper money vs Live money?
Paper never hits Angel. Live does. Confirm the header toggle before every order.

### Is this investment advice?
No. TRADER is a market toolkit. You are responsible for your trades and risk.
