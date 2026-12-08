import { cached, SYMBOL_OK, yahooJson } from '../../_lib/yahoo'

export const onRequestGet = async (context: { request: Request }) => {
  const url = new URL(context.request.url)
  const symbol = (url.searchParams.get('symbol') || '').trim()
  if (!SYMBOL_OK.test(symbol)) {
    return cached({ status: false, message: 'Invalid symbol' }, 60)
  }

  try {
    const path =
      `/v10/finance/quoteSummary/${encodeURIComponent(symbol)}` +
      `?modules=defaultKeyStatistics,financialData,summaryDetail,price`
    const body = await yahooJson(path, 3600)
    const r = body?.quoteSummary?.result?.[0]
    if (!r) return cached({ status: false, message: 'No fundamentals for this symbol' }, 300)

    const ks = r.defaultKeyStatistics || {}
    const fd = r.financialData || {}
    const sd = r.summaryDetail || {}
    const price = r.price || {}
    const n = (x: any) => (typeof x?.raw === 'number' ? x.raw : typeof x === 'number' ? x : null)

    return cached(
      {
        status: true,
        symbol,
        name: price.longName || price.shortName || symbol,
        currency: price.currency || 'INR',
        pe: n(sd.trailingPE) ?? n(ks.trailingPE),
        forwardPe: n(sd.forwardPE) ?? n(ks.forwardPE),
        pb: n(sd.priceToBook) ?? n(ks.priceToBook),
        peg: n(ks.pegRatio),
        evEbitda: n(ks.enterpriseToEbitda),
        eps: n(ks.trailingEps),
        bookValue: n(ks.bookValue),
        roe: n(fd.returnOnEquity),
        roa: n(fd.returnOnAssets),
        profitMargin: n(fd.profitMargins),
        operatingMargin: n(fd.operatingMargins),
        revenueGrowth: n(fd.revenueGrowth),
        earningsGrowth: n(fd.earningsGrowth),
        debtToEquity: n(fd.debtToEquity),
        currentRatio: n(fd.currentRatio),
        freeCashflow: n(fd.freeCashflow),
        operatingCashflow: n(fd.operatingCashflow),
        targetMean: n(fd.targetMeanPrice),
        recommendation: fd.recommendationKey || null,
        marketCap: n(price.marketCap) ?? n(sd.marketCap),
        dividendYield: n(sd.dividendYield),
        beta: n(sd.beta) ?? n(ks.beta),
        updatedAt: new Date().toISOString(),
      },
      3600,
    )
  } catch (e) {
    return cached(
      { status: false, message: e instanceof Error ? e.message : 'Fundamentals unavailable' },
      120,
    )
  }
}
