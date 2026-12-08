# Live prices & charts

## Where do prices come from?

TRADER uses **two live streams** (WebSockets — a continuous connection that pushes ticks):

| Source | When it is used | What you get |
|--------|-----------------|--------------|
| **Angel One SmartStream** | When you are logged into Angel One | Official broker LTP, volume, OHLC for subscribed tokens |
| **Yahoo Finance stream** | Always as backup / when Angel is not logged in | Public quotes for NSE/BSE symbols and world indices |

**Rule of thumb:**

- Angel logged in → prefer Angel ticks; Yahoo fills gaps.  
- Angel not logged in → Yahoo still updates prices so the desk stays alive.

Charts and the ticker update from the **same** live store as soon as a tick arrives.

---

## What is streaming?

Not only your watchlist. The app keeps a **core universe** on the wire (Nifty 50–class names and key indices) plus whatever you open (watchlist, stock page, trade ticket).

On **Status** you can see:

- How many symbols are on the stream  
- Share of ticks from Angel vs Yahoo  
- Whether the socket is connected  

---

## Charts

On Overview, Indices, and Stock detail:

- Candles / line data load from history APIs.  
- While the page is open, the **latest bar** moves with live LTP.  
- You can change timeframe (intraday / daily) where the UI allows.

---

## Indices & world cues

The header ticker and Overview strip may show:

- India: Nifty 50, Bank Nifty, Sensex, India VIX, mid/small cap, etc.  
- World: US indices, Asia, oil, gold, INR — useful as **context**, not as trade signals by themselves.

---

## Positive points

- You can watch the market **without** logging into Angel.  
- Login gives broker-quality ticks and unlocks portfolio/orders.  
- One live store means Overview, Movers, Watchlist, and Stock page stay in sync.

## Limits to remember

- Yahoo is a public feed — fine for monitoring, not a substitute for exchange co-location.  
- Outside market hours, prices freeze at last close (or show overnight cues for globals).  
- Depth / time & sales need Angel and liquid names; empty panels are normal for some stocks.
