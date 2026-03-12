const YAHOO_BASE = "https://query2.finance.yahoo.com/v8/finance/chart";
const YAHOO_QUOTE = "https://query2.finance.yahoo.com/v7/finance/quote";

export interface OHLCVData {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const YAHOO_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
  "Accept": "application/json,text/plain,*/*",
  "Accept-Language": "en-US,en;q=0.9",
  "Accept-Encoding": "gzip, deflate, br",
  "Origin": "https://finance.yahoo.com",
  "Referer": "https://finance.yahoo.com/",
};

function periodToRange(period: string): string {
  const map: Record<string, string> = {
    "1d": "1d", "5d": "5d", "1mo": "1mo", "3mo": "3mo",
    "6mo": "6mo", "1y": "1y", "2y": "2y", "3y": "5y", "5y": "5y", "max": "10y",
  };
  return map[period] ?? "1y";
}

function periodToInterval(period: string): string {
  const map: Record<string, string> = {
    "1d": "5m", "5d": "15m", "1mo": "1d", "3mo": "1d",
    "6mo": "1d", "1y": "1d", "2y": "1wk", "3y": "1wk", "5y": "1wk", "max": "1mo",
  };
  return map[period] ?? "1d";
}

async function yahooFetch(url: string): Promise<any> {
  const response = await fetch(url, { headers: YAHOO_HEADERS });
  if (!response.ok) {
    throw new Error(`Yahoo Finance error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

export async function fetchOHLCV(symbol: string, period = "1y"): Promise<OHLCVData[]> {
  try {
    const range = periodToRange(period);
    const interval = periodToInterval(period);
    const url = `${YAHOO_BASE}/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false&events=div,splits`;

    const data = await yahooFetch(url);
    const chart = data?.chart?.result?.[0];
    if (!chart) throw new Error("No chart data returned from Yahoo Finance");

    const timestamps: number[] = chart.timestamp ?? [];
    const quote = chart.indicators?.quote?.[0];
    if (!quote || timestamps.length === 0) throw new Error("Empty price data");

    const result: OHLCVData[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open?.[i];
      const h = quote.high?.[i];
      const l = quote.low?.[i];
      const c = quote.close?.[i];
      const v = quote.volume?.[i];
      if (o == null || h == null || l == null || c == null || isNaN(c)) continue;
      result.push({
        date: new Date(timestamps[i] * 1000).toISOString().split("T")[0],
        open: parseFloat(o.toFixed(4)),
        high: parseFloat(h.toFixed(4)),
        low: parseFloat(l.toFixed(4)),
        close: parseFloat(c.toFixed(4)),
        volume: v ?? 0,
      });
    }
    if (result.length === 0) throw new Error("No valid data points");
    console.log(`Yahoo Finance: fetched ${result.length} bars for ${symbol} (${range})`);
    return result;
  } catch (err) {
    console.warn(`Yahoo Finance fetch failed for ${symbol}: ${(err as Error).message}. Using synthetic data.`);
    return generateSyntheticData(symbol, period);
  }
}

export async function fetchCurrentPrice(symbol: string): Promise<number> {
  try {
    const url = `${YAHOO_QUOTE}?symbols=${encodeURIComponent(symbol)}&fields=regularMarketPrice,regularMarketPreviousClose`;
    const data = await yahooFetch(url);
    const result = data?.quoteResponse?.result?.[0];
    const price = result?.regularMarketPrice;
    if (typeof price === "number" && price > 0) {
      console.log(`Yahoo Finance: ${symbol} current price = $${price}`);
      return price;
    }
    throw new Error("No valid price in response");
  } catch (err) {
    console.warn(`Price fetch failed for ${symbol}: ${(err as Error).message}`);
    return generateSyntheticPrice(symbol);
  }
}

export async function fetchMultipleCurrentPrices(symbols: string[]): Promise<Record<string, number>> {
  try {
    const url = `${YAHOO_QUOTE}?symbols=${symbols.map(encodeURIComponent).join(",")}&fields=regularMarketPrice`;
    const data = await yahooFetch(url);
    const results: Record<string, number> = {};
    for (const r of data?.quoteResponse?.result ?? []) {
      if (r.symbol && typeof r.regularMarketPrice === "number") {
        results[r.symbol] = r.regularMarketPrice;
      }
    }
    for (const s of symbols) {
      if (!results[s]) results[s] = generateSyntheticPrice(s);
    }
    return results;
  } catch {
    const prices: Record<string, number> = {};
    for (const s of symbols) prices[s] = generateSyntheticPrice(s);
    return prices;
  }
}

function generateSyntheticPrice(symbol: string): number {
  const prices: Record<string, number> = {
    AAPL: 185.5, MSFT: 415.2, GOOGL: 175.3, AMZN: 205.8,
    TSLA: 252.4, NVDA: 875.6, META: 525.1, NFLX: 685.3,
    SPY: 545.2, QQQ: 485.8, BTC: 67000, ETH: 3500,
    JPM: 195.0, BAC: 40.0, GS: 480.0, V: 275.0,
  };
  return prices[symbol.toUpperCase()] ?? (80 + (symbol.charCodeAt(0) % 10) * 20 + (symbol.charCodeAt(symbol.length - 1) % 5) * 10);
}

function generateSyntheticData(symbol: string, period = "1y"): OHLCVData[] {
  const basePrice = generateSyntheticPrice(symbol);
  const dayMap: Record<string, number> = {
    "1d": 1, "5d": 5, "1mo": 21, "3mo": 63, "6mo": 126,
    "1y": 252, "2y": 504, "3y": 756, "5y": 1260, "max": 2520,
  };
  const days = dayMap[period] ?? 252;
  const data: OHLCVData[] = [];
  let price = basePrice * (0.65 + Math.random() * 0.2);
  const drift = (0.10 / 252);
  const vol = 0.018 + (symbol.charCodeAt(0) % 5) * 0.003;

  for (let i = days; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    const z = (Math.random() + Math.random() + Math.random() - 1.5) * 1.2;
    const dailyReturn = drift + vol * z;
    price = Math.max(price * (1 + dailyReturn), 0.01);
    const intraVol = Math.abs(z) * 0.006;
    const high = price * (1 + intraVol);
    const low = price * (1 - intraVol);
    const open = low + Math.random() * (high - low);

    data.push({
      date: date.toISOString().split("T")[0],
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(price.toFixed(2)),
      volume: Math.floor(500000 + Math.random() * 8000000),
    });
  }
  return data;
}

// X.com (Twitter API v2) news fetching
const TWITTER_BEARER = process.env.TWITTER_BEARER_TOKEN;

const COUNTRY_QUERIES: Record<string, string> = {
  US: "US stock market finance economy",
  GB: "UK FTSE economy London finance",
  DE: "Germany DAX economy Frankfurt finance",
  JP: "Japan Nikkei economy Tokyo finance",
  CN: "China stock market economy finance",
  IN: "India NSE BSE economy finance",
  FR: "France CAC economy Paris finance",
  AU: "Australia ASX economy finance",
  CA: "Canada TSX economy finance",
  BR: "Brazil Bovespa economy finance",
  KR: "South Korea KOSPI economy finance",
  SG: "Singapore economy finance stock market",
  HK: "Hong Kong Hang Seng economy finance",
  CH: "Switzerland SMI economy finance",
  ZA: "South Africa JSE economy finance",
};

function getCountryQuery(countryCode: string, extraQuery?: string): string {
  const base = COUNTRY_QUERIES[countryCode] ?? `${countryCode} economy finance stock market`;
  return extraQuery ? `${base} ${extraQuery}` : base;
}

function simpleVaderSentiment(text: string): { sentiment: "positive" | "negative" | "neutral"; score: number } {
  const positiveWords = ["rally", "surge", "gain", "rise", "bull", "profit", "beat", "exceed", "growth", "strong", "high", "up", "positive", "record", "boom", "recover", "increase", "outperform", "buy", "upgrade"];
  const negativeWords = ["crash", "fall", "drop", "loss", "bear", "miss", "decline", "weak", "low", "sell", "cut", "downturn", "slump", "recession", "bankrupt", "debt", "deficit", "risk", "concern", "fear", "downgrade", "warn"];

  const lower = text.toLowerCase();
  let score = 0;
  for (const w of positiveWords) if (lower.includes(w)) score += 0.15;
  for (const w of negativeWords) if (lower.includes(w)) score -= 0.15;
  score = Math.max(-1, Math.min(1, score));

  if (score > 0.1) return { sentiment: "positive", score };
  if (score < -0.1) return { sentiment: "negative", score };
  return { sentiment: "neutral", score };
}

export async function fetchNewsForCountry(countryCode: string, query?: string): Promise<any[]> {
  if (TWITTER_BEARER) {
    try {
      return await fetchXNews(countryCode, query);
    } catch (err) {
      console.warn("X API failed, using simulated news:", (err as Error).message);
    }
  }
  return generateSimulatedNews(countryCode, query);
}

async function fetchXNews(countryCode: string, query?: string): Promise<any[]> {
  const q = encodeURIComponent(getCountryQuery(countryCode, query) + " -is:retweet lang:en");
  const url = `https://api.twitter.com/2/tweets/search/recent?query=${q}&max_results=20&tweet.fields=created_at,author_id,entities&expansions=author_id&user.fields=name,username`;

  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${TWITTER_BEARER}` },
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Twitter API error ${resp.status}: ${err}`);
  }

  const data = await resp.json() as any;
  const users = Object.fromEntries((data.includes?.users ?? []).map((u: any) => [u.id, u]));
  const tweets: any[] = data.data ?? [];

  return tweets.map((t: any, i: number) => {
    const author = users[t.author_id];
    const { sentiment, score } = simpleVaderSentiment(t.text);
    return {
      id: t.id,
      title: t.text.slice(0, 120) + (t.text.length > 120 ? "..." : ""),
      description: t.text,
      url: `https://x.com/i/web/status/${t.id}`,
      publishedAt: t.created_at ?? new Date(Date.now() - i * 1800000).toISOString(),
      source: author ? `@${author.username}` : "X / Twitter",
      country: countryCode,
      sentiment,
      sentimentScore: parseFloat(score.toFixed(3)),
    };
  });
}

function generateSimulatedNews(countryCode: string, query?: string): any[] {
  const countryName = COUNTRY_QUERIES[countryCode]?.split(" ")[0] ?? countryCode;

  const templates = [
    { title: `${countryName} markets surge on strong earnings reports`, sentiment: "positive" as const },
    { title: `${countryName} central bank signals rate path ahead`, sentiment: "neutral" as const },
    { title: `${countryName} GDP growth exceeds analyst forecasts`, sentiment: "positive" as const },
    { title: `Inflation pressures ease in ${countryName} economy`, sentiment: "positive" as const },
    { title: `${countryName} trade deficit widens amid import surge`, sentiment: "negative" as const },
    { title: `${countryName} tech sector leads broader market rally`, sentiment: "positive" as const },
    { title: `Recession fears mount in ${countryName} amid global slowdown`, sentiment: "negative" as const },
    { title: `${countryName} regulators announce new financial reform package`, sentiment: "neutral" as const },
    { title: `Foreign investment into ${countryName} hits 5-year high`, sentiment: "positive" as const },
    { title: `${countryName} bond yields spike on inflation data`, sentiment: "negative" as const },
  ];

  if (query) {
    templates.unshift({
      title: `Breaking: ${query} developments shake ${countryName} markets`,
      sentiment: "neutral" as const,
    });
  }

  const sources = ["@FinancialTimes", "@Bloomberg", "@Reuters", "@WSJ", "@CNBC", "@MarketWatch", "@TheEconomist"];

  return templates.map((t, i) => {
    const { score } = simpleVaderSentiment(t.title);
    return {
      id: `${countryCode}-${i}-${Date.now()}`,
      title: t.title,
      description: t.title + " — Markets responded to the latest data with heightened attention from institutional investors and traders.",
      url: `https://x.com/search?q=${encodeURIComponent(t.title.split(" ").slice(0, 4).join(" "))}`,
      publishedAt: new Date(Date.now() - i * 3600000 * 2).toISOString(),
      source: sources[i % sources.length],
      country: countryCode,
      sentiment: t.sentiment,
      sentimentScore: parseFloat((score || (t.sentiment === "positive" ? 0.45 : t.sentiment === "negative" ? -0.45 : 0.05)).toFixed(3)),
    };
  });
}
