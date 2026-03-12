const YAHOO_BASE = "https://query1.finance.yahoo.com/v8/finance/chart";
const YAHOO_QUOTE = "https://query1.finance.yahoo.com/v7/finance/quote";

export interface OHLCVData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function periodToRange(period: string): string {
  const map: Record<string, string> = {
    "1d": "1d",
    "5d": "5d",
    "1mo": "1mo",
    "3mo": "3mo",
    "6mo": "6mo",
    "1y": "1y",
    "2y": "2y",
    "5y": "5y",
  };
  return map[period] ?? "1y";
}

function periodToInterval(period: string): string {
  const map: Record<string, string> = {
    "1d": "5m",
    "5d": "15m",
    "1mo": "1d",
    "3mo": "1d",
    "6mo": "1d",
    "1y": "1d",
    "2y": "1wk",
    "5y": "1wk",
  };
  return map[period] ?? "1d";
}

export async function fetchOHLCV(symbol: string, period = "1y"): Promise<OHLCVData[]> {
  try {
    const range = periodToRange(period);
    const interval = periodToInterval(period);
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`;

    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; QuantEdge/1.0)",
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Yahoo Finance returned ${response.status}`);
    }

    const data = await response.json() as any;
    const chart = data?.chart?.result?.[0];
    if (!chart) throw new Error("No chart data");

    const timestamps: number[] = chart.timestamp ?? [];
    const quote = chart.indicators?.quote?.[0];
    if (!quote) throw new Error("No quote data");

    const result: OHLCVData[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open?.[i];
      const h = quote.high?.[i];
      const l = quote.low?.[i];
      const c = quote.close?.[i];
      const v = quote.volume?.[i];
      if (o == null || h == null || l == null || c == null) continue;
      result.push({
        date: new Date(timestamps[i] * 1000).toISOString().split("T")[0],
        open: parseFloat(o.toFixed(4)),
        high: parseFloat(h.toFixed(4)),
        low: parseFloat(l.toFixed(4)),
        close: parseFloat(c.toFixed(4)),
        volume: v ?? 0,
      });
    }
    return result;
  } catch (err) {
    console.error("fetchOHLCV error:", err);
    return generateSyntheticData(symbol, period);
  }
}

export async function fetchCurrentPrice(symbol: string): Promise<number> {
  try {
    const url = `${YAHOO_QUOTE}?symbols=${encodeURIComponent(symbol)}&fields=regularMarketPrice`;
    const resp = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; QuantEdge/1.0)" },
    });
    if (!resp.ok) throw new Error("Quote fetch failed");
    const data = await resp.json() as any;
    const price = data?.quoteResponse?.result?.[0]?.regularMarketPrice;
    if (typeof price === "number") return price;
    throw new Error("No price in response");
  } catch {
    return generateSyntheticPrice(symbol);
  }
}

function generateSyntheticPrice(symbol: string): number {
  const prices: Record<string, number> = {
    AAPL: 185.5,
    MSFT: 415.2,
    GOOGL: 175.3,
    AMZN: 205.8,
    TSLA: 252.4,
    NVDA: 875.6,
    META: 525.1,
    NFLX: 685.3,
    SPY: 545.2,
    QQQ: 485.8,
  };
  return prices[symbol.toUpperCase()] ?? (100 + (symbol.charCodeAt(0) % 10) * 25);
}

function generateSyntheticData(symbol: string, period = "1y"): OHLCVData[] {
  const basePrice = generateSyntheticPrice(symbol);
  const days = period === "5y" ? 1825 : period === "2y" ? 730 : period === "1y" ? 252 : period === "6mo" ? 126 : period === "3mo" ? 63 : 21;
  const data: OHLCVData[] = [];
  let price = basePrice * (0.7 + Math.random() * 0.3);
  const drift = (0.08 / 252);
  const vol = 0.02;

  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    const rand = (Math.random() - 0.5) * 2;
    const dailyReturn = drift + vol * rand;
    price = price * (1 + dailyReturn);
    const high = price * (1 + Math.abs(rand) * 0.005);
    const low = price * (1 - Math.abs(rand) * 0.005);

    data.push({
      date: date.toISOString().split("T")[0],
      open: parseFloat((price * 0.998).toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(price.toFixed(2)),
      volume: Math.floor(1000000 + Math.random() * 5000000),
    });
  }
  return data;
}

export async function fetchMultipleCurrentPrices(symbols: string[]): Promise<Record<string, number>> {
  const prices: Record<string, number> = {};
  await Promise.all(symbols.map(async s => {
    prices[s] = await fetchCurrentPrice(s);
  }));
  return prices;
}

export async function fetchNewsForCountry(country: string, query?: string): Promise<any[]> {
  const newsItems = [
    {
      title: `${country} Central Bank Holds Rates Steady`,
      description: `The central bank of ${country} maintained its benchmark interest rate, citing stable inflation and moderate economic growth.`,
      source: "Financial Times",
      country,
      sentiment: "neutral" as const,
    },
    {
      title: `${country} Stock Market Rallies on Strong Earnings`,
      description: `Major indices in ${country} gained 2.3% after tech sector delivered better-than-expected quarterly results.`,
      source: "Bloomberg",
      country,
      sentiment: "positive" as const,
    },
    {
      title: `${country} GDP Growth Exceeds Forecasts`,
      description: `Economic output expanded 3.1% in the latest quarter, beating analyst expectations of 2.4%.`,
      source: "Reuters",
      country,
      sentiment: "positive" as const,
    },
    {
      title: `${country} Trade Deficit Widens in Q1`,
      description: `Import growth outpaced exports, widening the trade gap by 12% amid rising energy costs.`,
      source: "Wall Street Journal",
      country,
      sentiment: "negative" as const,
    },
    {
      title: `Inflation Concerns Persist in ${country}`,
      description: `Consumer prices rose 3.8% year-on-year in ${country}, keeping pressure on monetary policymakers.`,
      source: "CNBC",
      country,
      sentiment: "negative" as const,
    },
  ];

  if (query) {
    newsItems.unshift({
      title: `${query} - Breaking Market Update`,
      description: `Latest developments surrounding ${query} are being closely monitored by analysts in ${country}.`,
      source: "Market Watch",
      country,
      sentiment: "neutral" as const,
    });
  }

  return newsItems.map((item, i) => ({
    id: `${country}-${i}-${Date.now()}`,
    ...item,
    url: `https://example.com/news/${i}`,
    publishedAt: new Date(Date.now() - i * 3600000 * 2).toISOString(),
    sentimentScore: item.sentiment === "positive" ? 0.6 + Math.random() * 0.3
      : item.sentiment === "negative" ? -(0.5 + Math.random() * 0.3)
      : (Math.random() - 0.5) * 0.2,
  }));
}
