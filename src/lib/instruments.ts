export type Instrument = {
  symbol: string
  token: string
  exchange: 'NSE' | 'BSE' | 'NFO'
  name: string
  tradingsymbol: string
}

/** Bootstrap NSE cash + index tokens (Angel symboltoken). */
export const INSTRUMENTS: Instrument[] = [
  { symbol: 'NIFTY', token: '99926000', exchange: 'NSE', name: 'Nifty 50', tradingsymbol: 'Nifty 50' },
  { symbol: 'BANKNIFTY', token: '99926009', exchange: 'NSE', name: 'Nifty Bank', tradingsymbol: 'Nifty Bank' },
  { symbol: 'FINNIFTY', token: '99926037', exchange: 'NSE', name: 'Nifty Fin Service', tradingsymbol: 'Nifty Fin Service' },
  { symbol: 'SENSEX', token: '99919000', exchange: 'BSE', name: 'SENSEX', tradingsymbol: 'SENSEX' },
  { symbol: 'RELIANCE', token: '2885', exchange: 'NSE', name: 'Reliance Industries', tradingsymbol: 'RELIANCE-EQ' },
  { symbol: 'HDFCBANK', token: '1333', exchange: 'NSE', name: 'HDFC Bank', tradingsymbol: 'HDFCBANK-EQ' },
  { symbol: 'ICICIBANK', token: '4963', exchange: 'NSE', name: 'ICICI Bank', tradingsymbol: 'ICICIBANK-EQ' },
  { symbol: 'SBIN', token: '3045', exchange: 'NSE', name: 'State Bank of India', tradingsymbol: 'SBIN-EQ' },
  { symbol: 'TCS', token: '11536', exchange: 'NSE', name: 'Tata Consultancy', tradingsymbol: 'TCS-EQ' },
  { symbol: 'INFY', token: '1594', exchange: 'NSE', name: 'Infosys', tradingsymbol: 'INFY-EQ' },
  { symbol: 'ITC', token: '1660', exchange: 'NSE', name: 'ITC', tradingsymbol: 'ITC-EQ' },
  { symbol: 'LT', token: '11483', exchange: 'NSE', name: 'Larsen & Toubro', tradingsymbol: 'LT-EQ' },
  { symbol: 'ONGC', token: '2475', exchange: 'NSE', name: 'ONGC', tradingsymbol: 'ONGC-EQ' },
  { symbol: 'TATASTEEL', token: '3499', exchange: 'NSE', name: 'Tata Steel', tradingsymbol: 'TATASTEEL-EQ' },
  { symbol: 'AXISBANK', token: '5900', exchange: 'NSE', name: 'Axis Bank', tradingsymbol: 'AXISBANK-EQ' },
  { symbol: 'KOTAKBANK', token: '1922', exchange: 'NSE', name: 'Kotak Bank', tradingsymbol: 'KOTAKBANK-EQ' },
  { symbol: 'WIPRO', token: '3787', exchange: 'NSE', name: 'Wipro', tradingsymbol: 'WIPRO-EQ' },
  { symbol: 'BHARTIARTL', token: '10604', exchange: 'NSE', name: 'Bharti Airtel', tradingsymbol: 'BHARTIARTL-EQ' },
]

export function bySymbol(symbol: string) {
  return INSTRUMENTS.find((i) => i.symbol === symbol)
}

export function equityUniverse() {
  return INSTRUMENTS.filter((i) => !['NIFTY', 'BANKNIFTY', 'FINNIFTY', 'SENSEX', 'MIDCPNIFTY'].includes(i.symbol))
}

export function indexUniverse() {
  return INSTRUMENTS.filter((i) => ['NIFTY', 'BANKNIFTY', 'FINNIFTY', 'SENSEX'].includes(i.symbol))
}
