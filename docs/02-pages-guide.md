# Pages guide

Every item in the left menu, in simple words.

---

## Market

### Overview (`/`)
Your home screen.

- Index strip (Nifty, Bank Nifty, Sensex, VIX…)  
- Next-session **outlook** for main indices + **global cues** (US, Asia, oil, gold…)  
- Paper/live P&L summary when available  
- **Today’s ideas** (automated shortlist from price + news)  
- Stocks **likely to move next session**  
- Top gainers / losers (Nifty 50)  
- Your watchlist snapshot + top news  
- Quick actions (Buy, Sell, All stocks…)

**Good for:** starting the day in one place.

### Indices (`/markets`)
Browse key NSE/BSE indices, open a chart, see next-session outlook for the selected index.

### All stocks (`/stocks`)
Search and browse the full equity list with live prices (stream while this page is open).

### Top movers (`/movers`)
Who is up, down, most active, near 52-week high/low, near circuit, moving in the last few minutes, or **likely up/down next** (statistical tilt).

### Scanners (`/scanners`)
**Rule-based** lists from live prices only — not AI predictions:

- Day leaders / laggards  
- Gap up / gap down  
- Near 52-week high / low  
- Above / below VWAP  
- Near upper / lower circuit  
- Heavy volume  

**Good for:** “what is happening on the tape right now?”

### Sectors (`/sectors`)
Sector indices and an industry heatmap (average move of stocks in each industry).

### F&O (`/derivatives`)
Futures & options style views from Angel (put/call, OI buildup, F&O movers). Needs Angel connected and works best in market hours.

---

## Trade

### Trade (`/trade`)
Order ticket: pick stock, Buy/Sell, quantity, market/limit/stop types, stop-loss and target.  
Shows signals, next-session outlook, funds, and open orders for that context.

### Watchlists (`/watchlists`)
Your own lists of stocks. Prices stream live. Columns include change, signal, **next session** tilt. Saved on this device (you can backup from Settings).

### Orders (`/orders`)
Today’s Angel orders (and a **Paper** tab for practice fills). Filter open / completed / rejected. Modify or cancel when the broker allows.

### GTT orders (`/gtt`)
Good-Till-Triggered rules on Angel (orders that wait for a trigger price). Needs Angel connected.

### Price alerts (`/alerts`)
Set “notify me when price is above/below X” or day-change %. Checked on **every live tick**. Fired alerts also show on the **header bell**.

---

## Portfolio

### Positions (`/positions`)
Today’s open trades (Live from Angel, or Paper). P&L updates with live price ticks. Exit one or exit all (with confirm).

### Holdings (`/holdings`)
Delivery shares in demat (Angel). Value and returns use live prices. Export CSV. Shows a rough next-session “swing” estimate for the book.

### Funds (`/funds`)
Cash and margin available in Angel (RMS). Needs connection.

### Journal (`/journal`)
Write notes on trades (thesis, tags, exit). Helps you review later. Local on device (+ backup).

### Analytics (`/analytics`)
Simple performance views built from your journal / paper history.

---

## Research

### Playbook (`/playbook`)
Multi-layer decision desk for real money: market regime, multi-factor score (intraday / swing), named setups, fundamentals & valuation, risk–reward sizing, and the **18-point pre-trade checklist**.

### News (`/news`)
Headlines from many Indian and global business feeds. Same story on many sites is **merged** (shows multiple sources).  
Each story gets impact labels (Positive / Negative / Mixed / Noise), related stocks, and trade ideas when possible.

### Forecasts (`/forecast`)
Statistical **next session / 1 week / 1 month** ranges and “chance of closing higher”.  
Shows model hit rate per stock. **Not a promise** — small historical edge only. Prefer Scanners + live tape for “what is true now”.

### Insights (`/intelligence`)
Market outlook score (index + breadth + news + VIX), sector mood from news, signal scanner, biggest news impact.

### Calculators (`/tools`)
Position sizing, risk, and similar helpers so you can plan quantity from your risk %.

---

## System

### Status (`/status`)
Health: Angel session, how many symbols are streaming, Angel vs Yahoo tick mix, news feed, cloud sync. Explains WebSockets.

### Settings (`/settings`)
Theme, density, Paper/Live, risk limits, Angel connect/sign-out, cloud sync (Supabase), JSON backup/restore, reset paper account.

### Get started / Onboarding (`/onboarding`)
Connect Angel and set risk rules (also used to reconnect each day).

### Stock detail (`/stock/SYMBOL`)
One company: live price, chart (updates with ticks), day/52W range, classification tags, depth, time & sales, outlook, signals, news, peers, your paper/live position.

---

## Keyboard shortcuts (desktop)

| Key | Action |
|-----|--------|
| `/` | Open search |
| `B` | Buy ticket for selected symbol |
| `S` | Sell ticket |
| `W` | Watchlists |
| `M` | Movers |
| `P` | Positions |
