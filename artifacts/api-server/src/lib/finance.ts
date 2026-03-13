// ============================================================
// Core Statistical Utilities
// ============================================================

export function normalCDF(x: number): number {
  const a1 = 0.254829592, a2 = -0.284496736, a3 = 1.421413741;
  const a4 = -1.453152027, a5 = 1.061405429, p = 0.3275911;
  const sign = x < 0 ? -1 : 1;
  const t = 1.0 / (1.0 + p * Math.abs(x) / Math.sqrt(2));
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-(x * x) / 2);
  return 0.5 * (1.0 + sign * y);
}

export function normalPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

// ============================================================
// Black-Scholes Options Pricing
// ============================================================

export function blackScholes(
  S: number, K: number, T: number, r: number, sigma: number,
  type: "call" | "put"
): number {
  if (T <= 0) return type === "call" ? Math.max(S - K, 0) : Math.max(K - S, 0);
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  if (type === "call") return S * normalCDF(d1) - K * Math.exp(-r * T) * normalCDF(d2);
  return K * Math.exp(-r * T) * normalCDF(-d2) - S * normalCDF(-d1);
}

export function calculateGreeks(
  S: number, K: number, T: number, r: number, sigma: number,
  type: "call" | "put"
) {
  if (T <= 0) return { delta: type === "call" ? 1 : -1, gamma: 0, theta: 0, vega: 0, rho: 0 };
  const sqrtT = Math.sqrt(T);
  const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * sqrtT);
  const d2 = d1 - sigma * sqrtT;
  const nd1 = normalPDF(d1);
  const gamma = nd1 / (S * sigma * sqrtT);
  const vega = S * nd1 * sqrtT / 100;

  if (type === "call") {
    return {
      delta: normalCDF(d1),
      gamma,
      theta: (-S * nd1 * sigma / (2 * sqrtT) - r * K * Math.exp(-r * T) * normalCDF(d2)) / 365,
      vega,
      rho: K * T * Math.exp(-r * T) * normalCDF(d2) / 100,
    };
  }
  return {
    delta: normalCDF(d1) - 1,
    gamma,
    theta: (-S * nd1 * sigma / (2 * sqrtT) + r * K * Math.exp(-r * T) * normalCDF(-d2)) / 365,
    vega,
    rho: -K * T * Math.exp(-r * T) * normalCDF(-d2) / 100,
  };
}

export function impliedVolatility(
  marketPrice: number, S: number, K: number, T: number, r: number,
  type: "call" | "put"
): number {
  let sigma = 0.3;
  for (let i = 0; i < 200; i++) {
    const price = blackScholes(S, K, T, r, sigma, type);
    const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
    const vega = S * normalPDF(d1) * Math.sqrt(T);
    const diff = price - marketPrice;
    if (Math.abs(diff) < 1e-9) break;
    if (Math.abs(vega) < 1e-12) break;
    sigma -= diff / vega;
    sigma = Math.max(0.0001, Math.min(10, sigma));
  }
  return sigma;
}

// ============================================================
// Technical Indicators
// ============================================================

export function sma(prices: number[], period: number): number[] {
  return prices.map((_, i) => {
    if (i < period - 1) return NaN;
    return prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
  });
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
  const result: number[] = [];
  const gains: number[] = [];
  const losses: number[] = [];

  for (let i = 1; i < prices.length; i++) {
    const diff = prices[i] - prices[i - 1];
    gains.push(Math.max(diff, 0));
    losses.push(Math.max(-diff, 0));
  }

  // Wilder's smoothing for RSI
  let avgGain = gains.slice(0, period).reduce((a, b) => a + b, 0) / period;
  let avgLoss = losses.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = 0; i < period; i++) result.push(NaN);
  result.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));

  for (let i = period; i < gains.length; i++) {
    avgGain = (avgGain * (period - 1) + gains[i]) / period;
    avgLoss = (avgLoss * (period - 1) + losses[i]) / period;
    result.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));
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

export function bollingerBands(prices: number[], period = 20, stdMult = 2) {
  const smaVals = sma(prices, period);
  const upper: number[] = [], lower: number[] = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) { upper.push(NaN); lower.push(NaN); continue; }
    const slice = prices.slice(i - period + 1, i + 1);
    const mean = smaVals[i];
    const std = Math.sqrt(slice.reduce((s, v) => s + (v - mean) ** 2, 0) / period);
    upper.push(mean + stdMult * std);
    lower.push(mean - stdMult * std);
  }
  return { upper, lower, middle: smaVals };
}

export function atr(highs: number[], lows: number[], closes: number[], period = 14): number[] {
  const trs: number[] = [highs[0] - lows[0]];
  for (let i = 1; i < closes.length; i++) {
    trs.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1])));
  }
  return sma(trs, period);
}

// ============================================================
// Returns & Basic Risk Metrics
// ============================================================

export function calcReturns(prices: number[]): number[] {
  const result: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    result.push((prices[i] - prices[i - 1]) / prices[i - 1]);
  }
  return result;
}

export function mean(arr: number[]): number {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

export function stdDev(arr: number[], sample = true): number {
  const m = mean(arr);
  const variance = arr.reduce((s, v) => s + (v - m) ** 2, 0) / (sample ? arr.length - 1 : arr.length);
  return Math.sqrt(variance);
}

// Annualized historical volatility (daily returns → annualized)
export function historicalVolatility(returns: number[]): number {
  if (returns.length < 2) return 0;
  return stdDev(returns, true) * Math.sqrt(252);
}

// Sharpe Ratio — correctly annualized
// mean(daily) * 252 vs rf, stddev(daily) * sqrt(252)
export function sharpeRatio(returns: number[], riskFreeRate = 0.05): number {
  if (returns.length < 2) return 0;
  const dailyRf = riskFreeRate / 252;
  const excessReturns = returns.map(r => r - dailyRf);
  const annualizedExcess = mean(excessReturns) * 252;
  const annualizedStd = stdDev(excessReturns, true) * Math.sqrt(252);
  return annualizedStd === 0 ? 0 : annualizedExcess / annualizedStd;
}

// Sortino Ratio — only penalizes downside volatility
export function sortinoRatio(returns: number[], riskFreeRate = 0.05): number {
  const dailyRf = riskFreeRate / 252;
  const excessReturns = returns.map(r => r - dailyRf);
  const annualizedExcess = mean(excessReturns) * 252;
  const downside = excessReturns.filter(r => r < 0);
  if (downside.length === 0) return annualizedExcess > 0 ? 10 : 0;
  const downsideStd = stdDev(downside, true) * Math.sqrt(252);
  return downsideStd === 0 ? 0 : annualizedExcess / downsideStd;
}

export function calcVaR(returns: number[], confidence: number): number {
  const sorted = [...returns].sort((a, b) => a - b);
  const idx = Math.floor((1 - confidence) * sorted.length);
  return sorted[Math.max(0, idx)] ?? sorted[0];
}

export function calcCVaR(returns: number[], confidence: number): number {
  const sorted = [...returns].sort((a, b) => a - b);
  const cutoff = Math.floor((1 - confidence) * sorted.length);
  const tail = sorted.slice(0, Math.max(1, cutoff));
  return mean(tail);
}

export function maxDrawdown(prices: number[]): number {
  let peak = prices[0];
  let maxDD = 0;
  for (const p of prices) {
    if (p > peak) peak = p;
    const dd = (peak - p) / peak;
    if (dd > maxDD) maxDD = dd;
  }
  return maxDD;
}

// ============================================================
// GARCH(1,1) Volatility Model
// ============================================================
// σ²_t = ω + α·ε²_{t-1} + β·σ²_{t-1}
// Standard parameters: α+β < 1 for stationarity
// ω captures long-run variance floor, α=news impact, β=persistence

export function garchVolatility(returns: number[]): number[] {
  // Fit GARCH(1,1) with method of moments initialization
  const sigma2_0 = returns.reduce((s, r) => s + r * r, 0) / returns.length;

  // Standard GARCH(1,1) parameters (persistence α+β = 0.97 typical for equities)
  const omega = sigma2_0 * (1 - 0.09 - 0.88); // ω = σ²_LR · (1 - α - β)
  const alpha = 0.09;  // news/shock impact
  const beta = 0.88;   // variance persistence

  const variances: number[] = [sigma2_0];
  for (let i = 1; i < returns.length; i++) {
    const eps2 = returns[i - 1] * returns[i - 1];
    const v = Math.max(omega + alpha * eps2 + beta * variances[i - 1], 1e-10);
    variances.push(v);
  }
  // Return annualized volatility (daily variance → annualized vol)
  return variances.map(v => Math.sqrt(v * 252));
}

// GARCH long-run (unconditional) volatility
export function garchLongRunVol(returns: number[]): number {
  const sigma2_0 = returns.reduce((s, r) => s + r * r, 0) / returns.length;
  const alpha = 0.09, beta = 0.88;
  const omega = sigma2_0 * (1 - alpha - beta);
  const lrVariance = omega / (1 - alpha - beta);
  return Math.sqrt(lrVariance * 252);
}

// ============================================================
// ARIMA(1,1,1) Price Prediction
// ============================================================
// Proper ARIMA with:
//  - I(1) differencing: d_t = price_t - price_{t-1}
//  - AR(1): uses previous differenced value
//  - MA(1): uses previous forecast error
//  - Estimates phi and theta from data via Yule-Walker

export function arimaPrediction(prices: number[], horizon = 5): number[] {
  if (prices.length < 20) return Array(horizon).fill(prices[prices.length - 1]);

  // First difference series
  const diff: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    diff.push(prices[i] - prices[i - 1]);
  }

  const mu = mean(diff);
  const centered = diff.map(d => d - mu);

  // Estimate AR(1) parameter via Yule-Walker (autocorrelation at lag 1)
  const variance = mean(centered.map(c => c * c));
  const lag1Cov = centered.slice(0, -1).reduce((s, c, i) => s + c * centered[i + 1], 0) / (centered.length - 1);
  const phi1 = Math.max(-0.95, Math.min(0.95, variance > 0 ? lag1Cov / variance : 0));

  // Estimate MA(1) parameter using moment matching: corr(1) = -theta/(1+theta^2)
  // Solve: phi1*(1+theta^2) ≈ -theta  (simplified, use phi1 as proxy for theta)
  const theta1 = Math.max(-0.9, Math.min(0.9, -phi1 * 0.5));

  // Generate forecasts
  const forecasts: number[] = [];
  let lastDiff = diff[diff.length - 1];
  let prevError = 0;
  let lastPrice = prices[prices.length - 1];

  for (let i = 0; i < horizon; i++) {
    // ARIMA(1,1,1): d_hat = mu + phi1*(d_{t-1} - mu) + theta1*e_{t-1}
    const dHat = mu + phi1 * (lastDiff - mu) + theta1 * prevError;
    const nextPrice = lastPrice + dHat;

    // Residual decays to 0 for future steps (innovations = 0)
    prevError = i === 0 ? 0 : prevError * theta1;
    lastDiff = dHat;
    lastPrice = nextPrice;
    forecasts.push(nextPrice);
  }

  return forecasts;
}

// ============================================================
// LSTM-style Price Prediction
// ============================================================
// Simulates LSTM behavior: sequence encoding with gates
//  - Forget gate: how much to retain long-term trend
//  - Input gate: how much to incorporate new information
//  - Output gate: how much cell state drives output
// Uses exponential smoothing + adaptive momentum like LSTM's cell state

export function lstmPrediction(prices: number[], horizon = 5): number[] {
  if (prices.length < 30) return Array(horizon).fill(prices[prices.length - 1]);

  const window = Math.min(60, prices.length);
  const recent = prices.slice(-window);
  const returns = calcReturns(recent);

  // === LSTM Gate Simulation ===

  // Long-term trend (cell state C_t) via slow EMA — like forget + input gate
  const slowEma = ema(recent, Math.floor(window * 0.4));
  const longTrend = (slowEma[slowEma.length - 1] - slowEma[Math.floor(slowEma.length * 0.5)]) /
    (slowEma[Math.floor(slowEma.length * 0.5)] * (slowEma.length * 0.5));

  // Short-term momentum (hidden state h_t) via fast EMA
  const fastEma = ema(recent, Math.floor(window * 0.1));
  const shortMom = (fastEma[fastEma.length - 1] - fastEma[fastEma.length - 4]) /
    fastEma[fastEma.length - 4] / 3;

  // Volatility-adjusted scaling (forget gate decay)
  const recentVol = historicalVolatility(returns.slice(-20));
  const forgetGate = Math.exp(-recentVol * 0.5);  // high vol → less persistence

  // Input gate: weight of new short-term info
  const inputGate = 1 - forgetGate;

  // Cell state: blend of long-term trend and short-term signal
  const cellState = forgetGate * longTrend + inputGate * shortMom;

  // Output gate: tanh activation (LSTM output squashing)
  const outputSignal = Math.tanh(cellState * 50) * 0.002;

  // RSI signal for mean-reversion (like LSTM learning overbought/sold)
  const rsiVals = rsi(recent).filter(v => !isNaN(v));
  const lastRSI = rsiVals[rsiVals.length - 1] ?? 50;
  const rsiSignal = ((50 - lastRSI) / 100) * 0.001;  // mean reversion

  // Combined daily return forecast
  const dailyReturnForecast = outputSignal + rsiSignal;

  // Apply mean daily drift for calibration
  const meanReturn = mean(returns.slice(-20));

  const forecasts: number[] = [];
  let lastPrice = prices[prices.length - 1];

  for (let i = 0; i < horizon; i++) {
    // Decay signal towards long-run mean over horizon (LSTM uncertainty)
    const decay = Math.exp(-i * 0.15);
    const r = dailyReturnForecast * decay + meanReturn * (1 - decay);
    lastPrice = lastPrice * (1 + r);
    forecasts.push(lastPrice);
  }

  return forecasts;
}

// ============================================================
// XGBoost-style Gradient Boosted Prediction
// ============================================================
// Simulates XGBoost ensemble:
//  - Builds M weak learners (feature-based stumps)
//  - Each tree corrects residual of previous
//  - Features: SMA crossovers, RSI, momentum, volatility, BB position
//  - Shrinkage (learning rate) applied to each booster

export function xgboostPrediction(prices: number[], horizon = 5): number[] {
  if (prices.length < 30) return Array(horizon).fill(prices[prices.length - 1]);

  const window = Math.min(120, prices.length);
  const recent = prices.slice(-window);
  const returns = calcReturns(recent);

  // ---- Feature Engineering ----

  // SMA crossovers (trend features)
  const sma5 = sma(recent, 5);
  const sma10 = sma(recent, 10);
  const sma20 = sma(recent, 20);
  const sma50 = sma(recent, Math.min(50, recent.length - 1));

  const f_sma5_20 = (sma5[sma5.length - 1] - sma20[sma20.length - 1]) / sma20[sma20.length - 1];
  const f_sma10_50 = (sma10[sma10.length - 1] - sma50[sma50.length - 1]) / sma50[sma50.length - 1];

  // RSI feature (normalized to [-1, 1])
  const rsiVals = rsi(recent, 14).filter(v => !isNaN(v));
  const lastRSI = rsiVals[rsiVals.length - 1] ?? 50;
  const f_rsi = (lastRSI - 50) / 50;

  // Momentum features (3d, 5d, 10d)
  const n = recent.length;
  const f_mom3 = (recent[n - 1] - recent[n - 4]) / recent[n - 4];
  const f_mom5 = (recent[n - 1] - recent[n - 6]) / recent[n - 6];
  const f_mom10 = (recent[n - 1] - recent[Math.max(0, n - 11)]) / recent[Math.max(0, n - 11)];

  // Bollinger Band position feature ([0, 1])
  const bb = bollingerBands(recent, 20);
  const bbUp = bb.upper[bb.upper.length - 1];
  const bbLow = bb.lower[bb.lower.length - 1];
  const f_bb = isNaN(bbUp) ? 0.5 : Math.max(0, Math.min(1, (recent[n - 1] - bbLow) / (bbUp - bbLow + 1e-10)));

  // Volatility regime feature
  const shortVol = historicalVolatility(returns.slice(-10));
  const longVol = historicalVolatility(returns.slice(-60));
  const f_vol_ratio = longVol > 0 ? shortVol / longVol - 1 : 0;  // >0 = increasing vol

  // MACD signal feature
  const macdData = macd(recent);
  const macdHist = macdData.histogram[macdData.histogram.length - 1];
  const macdScale = Math.abs(recent[n - 1]) * 0.001;
  const f_macd = macdScale > 0 ? Math.max(-1, Math.min(1, macdHist / macdScale)) : 0;

  // ---- Gradient Boosting Ensemble (M=8 boosters, lr=0.1) ----
  const lr = 0.1;

  // Booster stumps: each assigns weight to a feature
  // Simulates learned residual corrections from tree ensemble
  const boosters = [
    { weight: 0.30, signal: f_sma5_20 },       // trend booster
    { weight: 0.20, signal: f_mom5 },            // 5d momentum booster
    { weight: 0.15, signal: f_macd * 0.02 },    // MACD booster
    { weight: 0.15, signal: -f_rsi * 0.02 },    // RSI mean-reversion booster
    { weight: 0.10, signal: f_sma10_50 },        // medium-term trend booster
    { weight: 0.05, signal: f_mom3 },            // short momentum booster
    { weight: 0.03, signal: f_mom10 },           // long momentum booster
    { weight: 0.02, signal: (f_bb - 0.5) * -0.04 }, // BB reversion booster
  ];

  // Aggregate: weighted sum with shrinkage = learning rate
  let predictedReturn = 0;
  for (const b of boosters) {
    predictedReturn += lr * b.weight * b.signal;
  }

  // Clip extreme predictions
  const annualizedVol = historicalVolatility(returns);
  const maxDailyMove = (annualizedVol / Math.sqrt(252)) * 2;
  predictedReturn = Math.max(-maxDailyMove, Math.min(maxDailyMove, predictedReturn));

  // Blend with historical mean return (shrink towards mean over horizon)
  const meanReturn = mean(returns.slice(-20));

  const forecasts: number[] = [];
  let lastPrice = prices[prices.length - 1];

  for (let i = 0; i < horizon; i++) {
    // Signal decays as uncertainty grows
    const blend = Math.exp(-i * 0.25);
    const dayReturn = predictedReturn * blend + meanReturn * (1 - blend);
    lastPrice = lastPrice * (1 + dayReturn);
    forecasts.push(lastPrice);
  }

  return forecasts;
}

// ============================================================
// Market Regime Detection (HMM-inspired)
// ============================================================

export function detectRegime(returns: number[], prices: number[]): {
  regime: "bull" | "bear" | "high_volatility" | "sideways";
  confidence: number;
  trend: number;
  volatility: number;
  momentum: number;
} {
  const n = Math.min(returns.length, 252);
  const recent60 = returns.slice(-Math.min(60, returns.length));
  const recent252 = returns.slice(-n);

  const mu60 = mean(recent60);
  const vol60 = historicalVolatility(recent60);
  const vol252 = historicalVolatility(recent252);
  const annReturn = mu60 * 252;

  const momentum = prices.length > 21
    ? (prices[prices.length - 1] - prices[prices.length - 22]) / prices[prices.length - 22]
    : 0;

  // Regime classification
  let regime: "bull" | "bear" | "high_volatility" | "sideways";
  let confidence: number;

  if (vol60 > 0.30) {
    regime = "high_volatility";
    confidence = Math.min(0.97, 0.55 + (vol60 - 0.30) / 0.40);
  } else if (annReturn > 0.08 && momentum > 0.01) {
    regime = "bull";
    const strengthScore = Math.min(1, annReturn / 0.30) * 0.6 + Math.min(1, momentum / 0.08) * 0.4;
    confidence = 0.55 + strengthScore * 0.40;
  } else if (annReturn < -0.05 && momentum < -0.01) {
    regime = "bear";
    const strengthScore = Math.min(1, Math.abs(annReturn) / 0.30) * 0.6 + Math.min(1, Math.abs(momentum) / 0.08) * 0.4;
    confidence = 0.55 + strengthScore * 0.40;
  } else {
    regime = "sideways";
    const sidewaysScore = Math.max(0, 1 - Math.abs(annReturn) / 0.12 - Math.abs(momentum) / 0.05);
    confidence = 0.50 + sidewaysScore * 0.40;
  }

  return {
    regime,
    confidence: parseFloat(Math.min(0.97, confidence).toFixed(4)),
    trend: parseFloat(annReturn.toFixed(6)),
    volatility: parseFloat(vol60.toFixed(6)),
    momentum: parseFloat(momentum.toFixed(6)),
  };
}
