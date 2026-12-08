# Real-money decision playbook

How TRADER maps to a multi-layer Indian market framework.  
**Nothing here guarantees profit.** Capital protection comes first.

Open the live desk at **Research → Playbook** (`/playbook`).

---

## Coverage vs the 14-layer framework

| # | Layer | In TRADER | Notes |
|---|--------|-----------|--------|
| 1 | Overall market | **Yes (partial)** | Regime card: Nifty, Bank Nifty, Sensex, VIX, US/Asia/macro, breadth. **Manual still:** GIFT Nifty, FII/DII tables, RBI calendar |
| 2 | Fundamentals | **Yes (partial)** | Yahoo snapshot: ROE, margins, growth, debt, FCF. Not full 5-year filings / promoter pledge / lawsuits |
| 3 | Valuation | **Yes (partial)** | P/E, P/B, PEG, EV/EBITDA, street target, margin of safety vs target. No full DCF model |
| 4 | Technicals | **Yes (partial)** | RSI, SMA 20/50, EMA 9/20, MACD hist, ATR, vol ratio, 20D/200D structure, VWAP on tape |
| 5 | Volume / order flow | **Yes (partial)** | Volume ratio, pending buy/sell, depth & tape on Stock page, F&O OI on Derivatives |
| 6 | News / sentiment | **Yes (partial)** | Multi-source news, impact labels, confidence, decay. Always verify exchange filings yourself |
| 7 | Sector / RS | **Yes (partial)** | Sector page + scorecard relative strength vs Nifty |
| 8 | Strategies | **Yes** | Breakout, pullback, VWAP bounce, ORB proxy, mean reversion, news momentum |
| 9 | Risk–reward | **Yes** | Playbook + Calculators + Trade ticket; costs & break-even win rate |
| 10 | Money management | **Yes (stronger)** | Risk %, max positions, require SL, kill switch, **daily loss blocks new risk** |
| 11 | Multi-factor score | **Yes** | Intraday vs swing/invest weights; 0–100 screening score |
| 12 | Backtesting | **Partial** | Forecast hit rates + journal Analytics. Full strategy walk-forward still manual/paper |
| 13 | Engine architecture | **Partial** | Live/news/tech/fund/score/risk/execution/journal paths exist; not separate microservices |
| 14 | 18-point checklist | **Yes** | Interactive on Playbook |

---

## How to use before risking ₹1

1. Open **Playbook** → pick **Intraday** or **Swing / invest**.  
2. Read **market regime** — if hostile, prefer cash.  
3. Search a symbol → read **score** and **named setups**.  
4. Check **fundamentals / valuation** for swing.  
5. Set entry / stop / target / costs → confirm **net R:R ≥ 1:2** when possible.  
6. Complete the **18-point checklist**. Incomplete = no force-trade.  
7. **Send levels to Trade** or practise in **Paper** first.  
8. Journal the trade; review **Analytics**.

---

## Still your responsibility

- Exchange announcements, FII/DII, GIFT Nifty, corporate actions.  
- Slippage, gaps, circuit limits.  
- Broker product rules (MIS/CNC/NRML).  
- Never risk emergency funds. If the scanner finds nothing credible, stay in cash.
