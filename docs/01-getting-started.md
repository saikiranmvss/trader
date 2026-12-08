# Getting started

## What is TRADER?

TRADER is a web app for watching the Indian stock market (NSE and BSE) and trading through **Angel One**.

You can:

- See **live prices** for indices and stocks  
- Read **market news** with simple impact labels  
- Use **watchlists**, **alerts**, and **scanners**  
- Practise with **Paper** mode (fake money)  
- Place **real orders** only when you switch to **Live** and Angel One is connected  

Website: **https://trader.cloudteor.com**

---

## First time setup (about 2 minutes)

1. Open the site. Create a **TRADER account** (email + password) or log in.  
   This syncs watchlists, alerts, journal, paper trades and settings across devices.
2. You land on **Get started** (Angel onboarding).
3. Enter your Angel One **Client ID**, **PIN**, and **6-digit authenticator code** (TOTP).
4. Set simple **risk limits** (daily loss limit, risk per trade %, max open positions, require stop-loss).
5. Choose **Paper** or **Live** order mode (keep Paper while learning).
6. Choose **Light** or **Dark** appearance.
7. Click **Continue to TRADER**.

Your Angel PIN and TOTP are sent only to Angel One. Broker tokens stay on **this device only** — they are never uploaded to Supabase.

---

## Every morning: reconnect Angel One

Angel One sessions **expire daily** (broker rule). Your TRADER email login does **not** remove that.

- During the **same day**, the app renews the Angel token automatically on this device (no extra TOTP).  
- After midnight / expiry: **Settings → Connect** or **Get started / Reconnect** with PIN + authenticator.  
- Header should show **Angel One** (green), not “Not connected”.

Without Angel reconnect you can still see many **live prices** (public feed) and use Paper. You will **not** see real portfolio, funds, or place live broker orders.

Log in with the same TRADER email on another device to pull your synced desk — then connect Angel One once on that device for the day.

---

## Paper vs Live (header toggle)

| Mode | What happens |
|------|----------------|
| **Paper** | Orders are simulated on this device. No real money moves. Safe for practice. |
| **Live** | Orders go to Angel One with real money. The app asks you to confirm before switching. |

Use **Paper** until you are comfortable with the screens.

---

## Header at a glance

- **Search** — find stocks or jump to pages (shortcut `/` or Ctrl+K style search).  
- **Market open / closed** + **IST clock**.  
- **Paper / Live** toggle.  
- **Bell** — price alerts that have fired.  
- **Angel One / Not connected** — broker session.  
- **Sun / Moon** — light or dark theme.  
- **Scrolling ticker** — indices and world markets updating live.

---

## Mobile

On a phone, the bottom tabs are: **Overview · Movers · Trade · Watchlist · Portfolio**.  
Other pages are in the menu (hamburger).

---

## Positive things for beginners

- You can learn the whole UI in **Paper** mode with no money at risk.  
- Prices and news still work if Angel is not connected (good for reading the market).  
- Risk limits remind you to use a stop-loss and not open too many positions.
