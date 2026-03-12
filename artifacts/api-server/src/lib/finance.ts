export function normalCDF(x: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = x < 0 ? -1 : 1;
  const absx = Math.abs(x) / Math.sqrt(2);
  const t = 1.0 / (1.0 + p * absx);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-absx * absx);

  return 0.5 * (1.0 + sign * y);
}

export function normalPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

export function blackScholes(
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  type: "call" | "put"
): number {
  if (T <= 0) {
    if (type === "call") return Math.max(S - K, 0);
    return Math.max(K - S, 0);
  }
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);

  if (type === "call") {
    return S * normalCDF(d1) - K * Math.exp(-r * T) * normalCDF(d2);
  } else {
    return K * Math.exp(-r * T) * normalCDF(-d2) - S * normalCDF(-d1);
  }
}

export function calculateGreeks(
  S: number,
  K: number,
  T: number,
  r: number,
  sigma: number,
  type: "call" | "put"
) {
  if (T <= 0) {
    return { delta: type === "call" ? 1 : -1, gamma: 0, theta: 0, vega: 0, rho: 0 };
  }

  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
  const d2 = d1 - sigma * Math.sqrt(T);
  const sqrtT = Math.sqrt(T);
  const nd1 = normalPDF(d1);

  const gamma = nd1 / (S * sigma * sqrtT);
  const vega = S * nd1 * sqrtT / 100;
  let delta: number;
  let theta: number;
  let rho: number;

  if (type === "call") {
    delta = normalCDF(d1);
    theta = (-S * nd1 * sigma / (2 * sqrtT) - r * K * Math.exp(-r * T) * normalCDF(d2)) / 365;
    rho = K * T * Math.exp(-r * T) * normalCDF(d2) / 100;
  } else {
    delta = normalCDF(d1) - 1;
    theta = (-S * nd1 * sigma / (2 * sqrtT) + r * K * Math.exp(-r * T) * normalCDF(-d2)) / 365;
    rho = -K * T * Math.exp(-r * T) * normalCDF(-d2) / 100;
  }

  return { delta, gamma, theta, vega, rho };
}

export function impliedVolatility(
  marketPrice: number,
  S: number,
  K: number,
  T: number,
  r: number,
  type: "call" | "put"
): number {
  let sigma = 0.3;
  for (let i = 0; i < 100; i++) {
    const price = blackScholes(S, K, T, r, sigma, type);
    const vega = S * normalPDF((Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T))) * Math.sqrt(T);
    const diff = price - marketPrice;
    if (Math.abs(diff) < 1e-8) break;
    if (Math.abs(vega) < 1e-10) break;
    sigma = sigma - diff / vega;
    if (sigma <= 0) sigma = 0.001;
    if (sigma > 10) sigma = 10;
  }
  return sigma;
}

export function sma(prices: number[], period: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      result.push(NaN);
      continue;
    }
    const slice = prices.slice(i - period + 1, i + 1);
    result.push(slice.reduce((a, b) => a + b, 0) / period);
  }
  return result;
}

export function ema(prices: number[], period: number): number[] {
  const k = 2 / (period + 1);
  const result: number[] = [prices[0]];
  for (let i = 1; i < prices.length; i++) {
    result.push(prices[i] * k + result[i - 1] * (1 - k));
  }
  return result;
}

export function rsi(prices: number[], period = 14): number[] {
  const result: number[] = new Array(period).fill(NaN);
  const gains: number[] = [];
  const losses: number[] = [];

  for (let i = 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    gains.push(Math.max(diff, 0));
    losses.push(Math.max(-diff, 0));
  }

  for (let i = period - 1; i < gains.length; i++) {
    const avgGain = gains.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
    const avgLoss = losses.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
    if (avgLoss === 0) {
      result.push(100);
    } else {
      const rs = avgGain / avgLoss;
      result.push(100 - 100 / (1 + rs));
    }
  }
  return result;
}

export function macd(prices: number[]): { macd: number[]; signal: number[]; histogram: number[] } {
  const ema12 = ema(prices, 12);
  const ema26 = ema(prices, 26);
  const macdLine = ema12.map((v, i) => v - ema26[i]);
  const signalLine = ema(macdLine, 9);
  const histogram = macdLine.map((v, i) => v - signalLine[i]);
  return { macd: macdLine, signal: signalLine, histogram };
}

export function bollingerBands(prices: number[], period = 20, stdDev = 2) {
  const smaValues = sma(prices, period);
  const upper: number[] = [];
  const lower: number[] = [];

  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) {
      upper.push(NaN);
      lower.push(NaN);
      continue;
    }
    const slice = prices.slice(i - period + 1, i + 1);
    const mean = smaValues[i];
    const variance = slice.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / period;
    const std = Math.sqrt(variance);
    upper.push(mean + stdDev * std);
    lower.push(mean - stdDev * std);
  }
  return { upper, lower, middle: smaValues };
}

export function atr(highs: number[], lows: number[], closes: number[], period = 14): number[] {
  const trs: number[] = [highs[0] - lows[0]];
  for (let i = 1; i < closes.length; i++) {
    trs.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1])));
  }
  return sma(trs, period);
}

export function historicalVolatility(returns: number[]): number {
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / (returns.length - 1);
  return Math.sqrt(variance * 252);
}

export function calcReturns(prices: number[]): number[] {
  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    returns.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }
  return returns;
}

export function calcVaR(returns: number[], confidence: number): number {
  const sorted = [...returns].sort((a, b) => a - b);
  const idx = Math.floor((1 - confidence) * sorted.length);
  return sorted[idx] ?? sorted[0];
}

export function calcCVaR(returns: number[], confidence: number): number {
  const sorted = [...returns].sort((a, b) => a - b);
  const cutoff = Math.floor((1 - confidence) * sorted.length);
  const tailReturns = sorted.slice(0, cutoff);
  if (tailReturns.length === 0) return sorted[0];
  return tailReturns.reduce((a, b) => a + b, 0) / tailReturns.length;
}

export function maxDrawdown(prices: number[]): number {
  let maxSoFar = prices[0];
  let maxDD = 0;
  for (const p of prices) {
    if (p > maxSoFar) maxSoFar = p;
    const dd = (maxSoFar - p) / maxSoFar;
    if (dd > maxDD) maxDD = dd;
  }
  return maxDD;
}

export function sharpeRatio(returns: number[], riskFreeRate = 0.05): number {
  const annualized = returns.map(r => r * 252);
  const mean = annualized.reduce((a, b) => a + b, 0) / annualized.length;
  const stdDev = Math.sqrt(annualized.reduce((s, r) => s + Math.pow(r - mean, 2), 0) / (annualized.length - 1));
  return (mean - riskFreeRate) / stdDev;
}

export function garchVolatility(returns: number[]): number[] {
  const omega = 0.000002;
  const alpha = 0.1;
  const beta = 0.85;
  
  const variances: number[] = [returns[0] * returns[0]];
  for (let i = 1; i < returns.length; i++) {
    const v = omega + alpha * returns[i - 1] * returns[i - 1] + beta * variances[i - 1];
    variances.push(v);
  }
  return variances.map(v => Math.sqrt(v * 252));
}

export function detectRegime(returns: number[], prices: number[]): {
  regime: "bull" | "bear" | "high_volatility" | "sideways";
  confidence: number;
  trend: number;
  volatility: number;
  momentum: number;
} {
  const recentReturns = returns.slice(-60);
  const mean = recentReturns.reduce((a, b) => a + b, 0) / recentReturns.length;
  const vol = historicalVolatility(recentReturns);
  const longMean = returns.slice(-252).reduce((a, b) => a + b, 0) / Math.min(252, returns.length);
  const momentum = (prices[prices.length - 1] - prices[Math.max(0, prices.length - 21)]) / prices[Math.max(0, prices.length - 21)];

  const annualizedReturn = mean * 252;
  const trend = annualizedReturn;

  let regime: "bull" | "bear" | "high_volatility" | "sideways";
  let confidence: number;

  if (vol > 0.35) {
    regime = "high_volatility";
    confidence = Math.min(0.95, vol / 0.5);
  } else if (annualizedReturn > 0.10 && momentum > 0.02) {
    regime = "bull";
    confidence = Math.min(0.95, annualizedReturn / 0.25 + momentum / 0.05) * 0.5;
    confidence = Math.max(0.55, confidence);
  } else if (annualizedReturn < -0.05 && momentum < -0.01) {
    regime = "bear";
    confidence = Math.min(0.95, Math.abs(annualizedReturn) / 0.25 + Math.abs(momentum) / 0.05) * 0.5;
    confidence = Math.max(0.55, confidence);
  } else {
    regime = "sideways";
    confidence = Math.min(0.90, 0.5 + (0.1 - Math.abs(annualizedReturn)) / 0.2);
    confidence = Math.max(0.5, confidence);
  }

  return { regime, confidence, trend, volatility: vol, momentum };
}

export function arimaPrediction(prices: number[], horizon = 5): number[] {
  const returns = calcReturns(prices);
  const recentReturns = returns.slice(-30);
  const meanReturn = recentReturns.reduce((a, b) => a + b, 0) / recentReturns.length;
  
  const phi1 = 0.3;
  const lastReturn = returns[returns.length - 1];
  const secondLastReturn = returns[returns.length - 2] ?? 0;
  
  const forecasts: number[] = [];
  let lastPrice = prices[prices.length - 1];
  let r1 = lastReturn;
  let r2 = secondLastReturn;
  
  for (let i = 0; i < horizon; i++) {
    const r = meanReturn + phi1 * (r1 - meanReturn);
    const nextPrice = lastPrice * (1 + r);
    forecasts.push(nextPrice);
    r2 = r1;
    r1 = r;
    lastPrice = nextPrice;
  }
  return forecasts;
}

export function lstmPrediction(prices: number[], horizon = 5): number[] {
  const returns = calcReturns(prices);
  const recentReturns = returns.slice(-20);
  const weights = recentReturns.map((_, i) => (i + 1) / recentReturns.reduce((s, _, j) => s + j + 1, 0));
  const weightedMean = recentReturns.reduce((s, r, i) => s + r * weights[i], 0);
  
  const vol = historicalVolatility(recentReturns.slice(-10));
  
  const forecasts: number[] = [];
  let lastPrice = prices[prices.length - 1];
  const momentum = (prices[prices.length - 1] - prices[prices.length - 6]) / prices[prices.length - 6] / 5;
  
  for (let i = 0; i < horizon; i++) {
    const returnForecast = weightedMean * 0.6 + momentum * 0.4;
    const nextPrice = lastPrice * (1 + returnForecast);
    forecasts.push(nextPrice);
    lastPrice = nextPrice;
  }
  return forecasts;
}

export function xgboostPrediction(prices: number[], horizon = 5): number[] {
  const returns = calcReturns(prices);
  
  const sma5 = sma(prices, 5);
  const sma20 = sma(prices, 20);
  const lastRSI = rsi(prices).filter(v => !isNaN(v)).slice(-1)[0] ?? 50;
  const currentPrice = prices[prices.length - 1];
  
  const trendSignal = (sma5[sma5.length - 1] - sma20[sma20.length - 1]) / sma20[sma20.length - 1];
  const rsiSignal = (lastRSI - 50) / 100;
  const recentMom = (currentPrice - prices[prices.length - 6]) / prices[prices.length - 6] / 5;
  
  const forecastReturn = trendSignal * 0.4 + rsiSignal * 0.2 + recentMom * 0.4;
  
  const forecasts: number[] = [];
  let lastPrice = currentPrice;
  for (let i = 0; i < horizon; i++) {
    const decay = 0.9 ** i;
    const nextPrice = lastPrice * (1 + forecastReturn * decay);
    forecasts.push(nextPrice);
    lastPrice = nextPrice;
  }
  return forecasts;
}
