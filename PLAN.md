# Trader — Master Feature Plan (150 Points) + Stack Lock

**Root:** `D:\wamp64\www\trader`  
**Deploy:** Cloudflare Pages + Workers only  
**Database / Auth / Realtime:** **Supabase** (Postgres + Auth + Realtime + Storage)  
**Broker:** Angel One SmartAPI (free, account-linked)  
**News:** Free RSS / public feeds only  
**UI source of truth:** `design-refs/` (attached screens)  
**Theme:** **Light + Dark switch** (global, persisted)  
**UX law:** Best to the core, but **simple, segregated, user-friendly** — every item in its own neat card/module; no clutter soup.  
**Stance:** Aggressive profit discipline + capital protection. No fake “zero loss” claims.

---

## Stack Lock

| Layer | Choice |
|-------|--------|
| Frontend | Cloudflare Pages (React/Vite or equivalent SPA) |
| Edge API / cron / proxy | Cloudflare Workers |
| Database | **Supabase Postgres** |
| Auth | **Supabase Auth** (email/OAuth) + Angel One session stored encrypted per user |
| Live app data | **Supabase Realtime** for alerts, audit, journal, settings sync |
| Broker live ticks | Angel One WebSocket (via Worker proxy / client with secrets guarded) |
| Secrets | Cloudflare secrets + Supabase vault patterns — never in repo |
| Theme | CSS variables: `--bg`, `--surface`, `--text`, `--buy`, `--sell` for light/dark |

---

## UI Screens (Design References)

Stored in `design-refs/`:

| File | Screen | Purpose |
|------|--------|---------|
| `01-trading-pit.jpg` | Markets / Trading Pit | Indices, sector pulse, chart, depth, leaders, positions/holdings/orders, fills tape |
| `02-news-consequence.jpg` | News | News river, consequence engine, impact vector, trade-from-thesis |
| `03-angel-execute.jpg` | Trade / Execute | 3-step order intent → risk → confirm, margin, risk systems, panic flatten |
| `04-intelligence.jpg` | Intelligence | Pre-market brief, symbol dossier, setup score, autopsy, weekly edge |
| `05-alerts-ops.jpg` | Alerts / Ops | Alerts center, automation assist, health, cron, audit, Cloudflare deploy cards |
| `06-onboarding.jpg` | Setup & Onboarding | Angel connect, workspace density, risk limits, palette, readiness gate |
| `07-mobile.jpg` | Mobile | One-thumb home: watchlist, buy/sell, quick trade, news CTA, bottom nav |

### UX segregation rules (must follow)

1. **One job per card** — never mix news + depth + risk in one blob.  
2. **Sidebar = rooms** — Home, Markets, Watchlists, Trade, Positions, Orders, Holdings, Analytics, Strategies, Alerts, News, Intelligence, Layout, Settings.  
3. **Top strip always same** — search (⌘K), indices, market open, IST clock, theme toggle, profile.  
4. **Light/Dark toggle** in header + Settings; persist in Supabase `user_settings.theme`.  
5. **Beginner vs Pro Density vs Trading Pit** layouts — same data, different density.  
6. **Mobile:** bottom tabs (Home, Watchlists, Trade, Orders, Positions); sticky Buy/Sell.  
7. **Color-blind safe** buy/sell (shape + color), palette options from onboarding.  
8. **Simple first** — advanced panels collapsed by default except in Trading Pit mode.

---

## Supabase Data Model (core tables)

- `profiles` — user profile, display name  
- `user_settings` — theme, density mode, keyboard prefs, notification prefs  
- `broker_sessions` — Angel tokens encrypted metadata / expiry (never raw in client logs)  
- `watchlists` / `watchlist_symbols` — folders + pins  
- `risk_limits` — max daily loss, max risk %, max positions, strict SL mode  
- `alerts` — price / % / volume / news keyword rules  
- `automation_rules` — if/then assist (confirm required)  
- `orders_audit` — intent + broker response log  
- `trade_journal` — thesis, tags, outcome, R-multiple  
- `news_articles` / `news_entities` / `news_impacts` — ingest + mapping cache  
- `intelligence_packs` — saved packs  
- `macro_events` — calendar  
- `workspace_layouts` — widget order / visibility  
- `daily_scores` — discipline grade EOD  
- `paper_fills` — paper mode ledger  

RLS on every user-owned table. Realtime on `alerts`, `orders_audit`, `positions_cache` (optional), `notifications`.

---

## A. Live Market Spine (NSE + BSE) — 1 to 20

1. Dual-exchange live board: NSE + BSE side-by-side with instant switch.  
2. Angel One WebSocket tick engine for watched + portfolio symbols.  
3. Live LTP, bid, ask, open, high, low, close, volume, % change strip.  
4. Market depth ladder with flash on size change.  
5. Your fills tape: every partial/full fill realtime.  
6. Order lifecycle wall: pending → open → modified → complete / rejected.  
7. Live positions blotter with MTM ticking.  
8. Holdings blotter with day vs overall P&L.  
9. Index strip: NIFTY, SENSEX, BANKNIFTY, FINNIFTY, MIDCPNIFTY.  
10. Sector pulse pills: Bank, IT, Auto, Pharma, Metal, Energy, FMCG, Realty.  
11. Top gainers / losers / volume shockers board.  
12. Circuit proximity radar for tracked names.  
13. Pre-open indicator map (where session data allows).  
14. Special session / auction banners.  
15. Exchange clock IST + countdown to open/close.  
16. Tick-quality / latency meter + stale warning.  
17. Auto-resubscribe watchdog after disconnect.  
18. Multi-symbol compare lane (up to 6) with race chart.  
19. “Hot Now” lane: fastest movers 1/5/15 min.  
20. Full-screen Trading Pit mode (dense pro layout).

## B. News → Consequence → Trade — 21 to 40

21. Multi-source free global + India RSS ingest.  
22. Deduped news river with source tags.  
23. Entity extraction → companies / sectors / indices.  
24. Consequence engine: who helped / who hurt.  
25. Impact vector: Bullish / Bearish / Mixed / Noise + confidence.  
26. Second-order effects map (crude → oil / airlines / paint).  
27. India filter: RBI, SEBI, Budget, elections, GST, FII.  
28. Global filter: Fed, wars, USD, China, oil shocks.  
29. News→stock related tickers table with LTP.  
30. One-tap Buy / Sell / Watch / Alert / Ignore on card.  
31. Trade-from-thesis: news locked into journal + order.  
32. Breaking flash banner for high-severity headlines.  
33. Keyword war-room alerts.  
34. Earnings / results sniffer (free sources).  
35. Macro calendar (RBI, Fed, CPI, GDP, Budget, holidays, expiry).  
36. Expiry-day special mode.  
37. 24h sentiment heat timeline per symbol.  
38. Conflicting-news caution flag.  
39. Source mute / unmute controls.  
40. Saved intelligence packs.

## C. Angel One Trading Core — 41 to 65

41. Angel One connect (API key + client code + TOTP) via onboarding.  
42. Session keep-alive + graceful re-auth.  
43. Scrip master sync NSE/BSE (search name/symbol/ISIN).  
44. Lightning order ticket (keyboard + FAB).  
45. Order types: MARKET, LIMIT, SL, SL-M.  
46. Products: CNC, MIS, NRML (permission-aware).  
47. Validity / variety controls as SmartAPI allows.  
48. Modify order with diff preview.  
49. Cancel single / all / by symbol.  
50. Square-off / exit-all with double confirm.  
51. Bracket UI: entry + compulsory SL + target + R:R.  
52. Trailing stop helper (client-side on ticks).  
53. OCO-style exit helper (target or stop).  
54. Qty from risk % of capital.  
55. Price nudge pads + % offset.  
56. Paper trading mirror mode.  
57. Live↔Paper loud mode badge + Supabase paper ledger.  
58. 3-step gate: Intent → Risk Summary → Confirm.  
59. Reject reason translator (human text).  
60. Idempotent client order IDs.  
61. Rate-limit queue for API bursts.  
62. Offline draft vault (compose offline, send later).  
63. AMO / after-market handling where supported.  
64. GTT-style reminder → one-tap execute if native GTT missing.  
65. Account health: funds, margin used, available, utilization %.

## D. Risk, Survival & Profit Discipline — 66 to 85

66. Max daily loss kill-switch (stored in Supabase `risk_limits`).  
67. Max trades-per-day cap.  
68. Max risk per trade (% equity) hard block.  
69. Max open positions cap.  
70. Strict mode: no entry without stop-loss.  
71. Open-gap protection checklist.  
72. Correlation exposure guard.  
73. Concentration alarm (one name too large).  
74. Revenge-trade cooldown after stop-out.  
75. Time-of-day risk profiles.  
76. News-shock freeze window.  
77. Drawdown staircase sizing.  
78. Optional streak-adaptive sizing (toggle).  
79. R-multiple tracker.  
80. Expectancy dashboard.  
81. Fee/slippage-aware net P&L.  
82. Pre-trade “would a pro take this?” checklist.  
83. Panic flatten button.  
84. Soft lock / confirm above risk threshold.  
85. End-of-day discipline score (saved to `daily_scores`).

## E. Intelligence & Decision Systems — 86 to 105

86. Pre-market brief before open.  
87. Opening-drive report (first 15 min).  
88. “What matters now” command feed.  
89. Symbol dossier: chart, depth, news, history, peers.  
90. Relative strength vs sector + NIFTY.  
91. Volume anomaly detector.  
92. Breakout / breakdown proximity markers.  
93. Support/resistance rails (local swing heuristic).  
94. VWAP distance badge.  
95. Gap map heuristic (educational).  
96. FII/DII tone panel when free data exists.  
97. USDINR / crude / US futures proxy strip.  
98. Scenario cards (“If crude +3%…”).  
99. Playbook library (breakout, news-impulse, etc.).  
100. Setup readiness score 0–100.  
101. False-breakout warnings.  
102. Tech vs news conflict resolver.  
103. AI-sorted watchlist urgency.  
104. Post-trade autopsy screen.  
105. Weekly edge review.

## F. UX / Theme / Segregation / Mobile — 106 to 125

106. **Light / Dark theme switch** (header + settings), persisted in Supabase.  
107. Theme tokens for surfaces, borders, buy/sell, alerts — no hard-coded one-mode colors.  
108. Sidebar rooms matching design refs; active state clear.  
109. Neat card grid: every module segregated with title + one purpose.  
110. Beginner / Pro Density / Trading Pit workspace modes.  
111. Command palette ⌘K / Ctrl+K.  
112. Global quick bar: search → ticket → submit ≤3 taps.  
113. Keyboard trading mode.  
114. Mobile one-thumb layout + bottom nav (ref `07-mobile.jpg`).  
115. Desktop multi-pane workspaces (refs 01–05).  
116. Drag-reorder widgets; layouts saved in Supabase.  
117. Color-blind safe palettes (Default / Deuteranopia / Protanopia).  
118. Calm motion (presence, not casino noise).  
119. Fill confirm pulse.  
120. Teaching empty states.  
121. Onboarding gate: risk limits required before live (ref `06-onboarding.jpg`).  
122. Contextual help drawers.  
123. Accessibility: focus, aria, scalable type.  
124. Watchlist folders + pinned ticker.  
125. Quiet mode during execution (hide non-critical widgets).

## G. Alerts, Automation, Ops (Supabase-backed) — 126 to 140

126. Price / % / volume alerts stored in Supabase + Realtime.  
127. News keyword alerts.  
128. Position P&L near target/stop alerts.  
129. Browser push + optional email hooks.  
130. Alert → one-tap trade deep link.  
131. Automation assist rules (confirm always).  
132. No silent live auto-orders unless explicitly armed + time-boxed.  
133. Armed autopilot labeled DANGER.  
134. Cloudflare cron: pre-market, news refresh, scrip sync → write Supabase.  
135. Edge cache for scrip master / static refs.  
136. Worker API proxy (Angel secrets never in browser).  
137. Structured audit log in Supabase (`orders_audit`).  
138. CSV export: trades, journal, alerts, scores.  
139. JSON backup/restore of settings + layouts.  
140. Health console: WS, Worker, Angel session, news ingest, Supabase.

## H. Cloudflare + Supabase Hardening — 141 to 150

141. App exclusively in `D:\wamp64\www\trader`.  
142. Pages frontend + Workers APIs/cron.  
143. Supabase as system of record for users, settings, journal, alerts, audit, news cache.  
144. Row Level Security on all user tables.  
145. Secrets only in Cloudflare + Supabase service role on Worker — never committed.  
146. Free-only integrations policy (Angel + free RSS).  
147. Rate shields / backoff on outbound calls.  
148. Security headers; no token leakage to logs.  
149. Paper/staging vs live/production deploy separation.  
150. Weekly sharpening loop: cleaner profits, tighter risk, faster news→trade, better segregation.

---

## Screen → Feature Map

| Screen | Must implement first-class |
|--------|----------------------------|
| Trading Pit | 1–20, 7–8, 18–19, chart+depth+blotters |
| News | 21–40 + trade-from-thesis panel |
| Execute | 41–65 + risk strip 66–85 + panic flatten |
| Intelligence | 86–105 |
| Alerts & Ops | 126–140 + deploy cards |
| Onboarding | 41, 106–117, 121, risk limits |
| Mobile | 114 + sticky buy/sell + news CTA |

---

## Non-Negotiables

- **Supabase** for DB/auth/realtime persistence.  
- **Light + Dark** everywhere.  
- **UI matches attached refs** — segregated cards, sidebar rooms, index strip.  
- **Simple + neat** even when features are aggressive.  
- **No paid APIs** unless later funded.  
- **No profit/zero-loss guarantee** — discipline features chase clean expectancy.  
- **Cloudflare only** for deploy.

## Build Order

1. Scaffold app + theme system (light/dark) + shell matching sidebar/header  
2. Supabase project schema + RLS + auth  
3. Onboarding (Angel connect + risk limits + density)  
4. Markets / Trading Pit live quotes + blotters  
5. Trade execute 3-step + paper mode  
6. News river + consequence + trade-from-thesis  
7. Intelligence + alerts + audit + Workers cron  
8. Mobile polish + Cloudflare deploy pipelines  

---

*UI refs live in `design-refs/`. Plan is aggressive; presentation stays simple and segregated.*
