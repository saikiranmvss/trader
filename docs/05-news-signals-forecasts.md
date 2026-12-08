# News, signals & forecasts

These three tools answer different questions. They can disagree — that is normal.

---

## News (`/news`)

**What happens**

1. The app pulls many RSS/Atom feeds (Indian business + selected global).  
2. Same story on many sites is **merged** into one card with a `sources` list.  
3. Rules + keywords label impact: Positive / Negative / Mixed / Noise.  
4. Related NSE symbols and short “trade idea” style notes may appear.

**Positive**

- Wide coverage, not one channel.  
- Deduping reduces noise.  
- Useful filter before you trade a headline.

**Limits**

- Labels are automated, not a human editor.  
- Old headlines can linger; check the time.  
- “Positive for company X” is not the same as “price will rise today”.

---

## Signals

Shown on Overview, Trade, Stock, Insights.

**What they are**

Rule-based short labels from price action + related news (examples: momentum, pullback, news-driven).  
They are **helpers for attention**, not AI “buy now” advice.

**How to use**

- Treat a signal as a reason to **look closer** (chart, news, scanners).  
- Confirm with your own risk plan before any order.

---

## Forecasts (`/forecast`)

**What they are**

A **statistical next-session / longer-horizon model**:

- Typical range (low–high style bands)  
- Estimated chance of closing higher  
- Historical **hit rate** for that symbol’s model  

Rough edge historically is only modest (often around low–mid 50%s). Markets can wipe that quickly.

**What “Likely up” means**

The model’s next session tilt is bullish *relative to its own math* — **not** a guarantee the stock will rise today.

**How this differs from Scanners**

| Tool | Time focus | Method |
|------|------------|--------|
| Scanners | **Now** (today’s tape) | Rules on live OHLC / VWAP / circuits |
| Forecasts | **Next session / weeks** | Historical stats + ranges |
| Signals | Short attention tags | Price + news rules |

**Practical tip for picking a few names**

1. Open **Forecasts** → filter **Likely up** with decent hit rate.  
2. Cross-check **Scanners** / Movers (is price confirming?).  
3. Skim **News** for that symbol (avoid fighting a big negative headline unless you mean to).  
4. Add to **Watchlist**, set an **alert**, size with **Calculators**.  
5. Prefer **Paper** first.

---

## Insights (`/intelligence`)

Combines index mood, breadth, news tone, and VIX-style stress into an overview score plus sector mood and impact lists. Same caveat: context, not a crystal ball.
