import { Router } from "express";
import { OptimizePortfolioBody, OptimizePortfolioResponse } from "@workspace/api-zod";
import { fetchOHLCV } from "../lib/marketData.js";
import { calcReturns, historicalVolatility, sharpeRatio } from "../lib/finance.js";

const router = Router();

function dot(a: number[], b: number[]): number {
  return a.reduce((sum, v, i) => sum + v * b[i], 0);
}

function matVec(m: number[][], v: number[]): number[] {
  return m.map(row => dot(row, v));
}

function covarMatrix(returnsMatrix: number[][]): number[][] {
  const n = returnsMatrix.length;
  const T = returnsMatrix[0].length;
  const means = returnsMatrix.map(r => r.reduce((a, b) => a + b, 0) / T);
  const cov: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let t = 0; t < T; t++) {
        s += (returnsMatrix[i][t] - means[i]) * (returnsMatrix[j][t] - means[j]);
      }
      cov[i][j] = s / (T - 1);
    }
  }
  return cov;
}

function portfolioVolatility(weights: number[], cov: number[][]): number {
  const wCov = matVec(cov, weights);
  return Math.sqrt(dot(weights, wCov) * 252);
}

function portfolioReturn(weights: number[], meanReturns: number[]): number {
  return dot(weights, meanReturns) * 252;
}

function equalWeights(n: number): number[] {
  return new Array(n).fill(1 / n);
}

function maxSharpeWeights(meanReturns: number[], cov: number[][], rf: number, iterations = 1000): number[] {
  const n = meanReturns.length;
  let bestWeights = equalWeights(n);
  let bestSharpe = -Infinity;

  for (let iter = 0; iter < iterations; iter++) {
    const raw = meanReturns.map(() => Math.random());
    const sum = raw.reduce((a, b) => a + b, 0);
    const w = raw.map(v => v / sum);

    const ret = portfolioReturn(w, meanReturns);
    const vol = portfolioVolatility(w, cov);
    const s = (ret - rf) / vol;

    if (s > bestSharpe) {
      bestSharpe = s;
      bestWeights = w;
    }
  }
  return bestWeights;
}

function riskParityWeights(cov: number[][]): number[] {
  const n = cov.length;
  const vols = cov.map((row, i) => Math.sqrt(row[i] * 252));
  const invVols = vols.map(v => 1 / (v + 1e-10));
  const sum = invVols.reduce((a, b) => a + b, 0);
  return invVols.map(v => v / sum);
}

function meanVarianceWeights(meanReturns: number[], cov: number[][], iterations = 1000): number[] {
  const n = meanReturns.length;
  let bestWeights = equalWeights(n);
  let bestScore = -Infinity;

  for (let iter = 0; iter < iterations; iter++) {
    const raw = meanReturns.map(() => Math.random());
    const sum = raw.reduce((a, b) => a + b, 0);
    const w = raw.map(v => v / sum);

    const ret = portfolioReturn(w, meanReturns);
    const vol = portfolioVolatility(w, cov);
    const score = ret - 0.5 * vol * vol;

    if (score > bestScore) {
      bestScore = score;
      bestWeights = w;
    }
  }
  return bestWeights;
}

function efficientFrontier(meanReturns: number[], cov: number[][], points = 20): Array<{ risk: number; return: number }> {
  const n = meanReturns.length;
  const frontier = [];
  for (let i = 0; i < points; i++) {
    const raw = meanReturns.map(() => Math.random());
    const sum = raw.reduce((a, b) => a + b, 0);
    const w = raw.map(v => v / sum);
    frontier.push({
      risk: parseFloat(portfolioVolatility(w, cov).toFixed(4)),
      return: parseFloat(portfolioReturn(w, meanReturns).toFixed(4)),
    });
  }
  frontier.sort((a, b) => a.risk - b.risk);
  return frontier;
}

router.post("/optimization", async (req, res) => {
  try {
    const body = OptimizePortfolioBody.parse(req.body);
    const { symbols, method, riskFreeRate = 0.05 } = body;

    const allData = await Promise.all(symbols.map(s => fetchOHLCV(s, "1y")));
    const minLen = Math.min(...allData.map(d => d.length));

    const returnsMatrix = allData.map(data => {
      const prices = data.slice(-minLen).map(d => d.close);
      return calcReturns(prices);
    });

    const meanReturns = returnsMatrix.map(rets => rets.reduce((a, b) => a + b, 0) / rets.length);
    const cov = covarMatrix(returnsMatrix);

    let weights: number[];
    if (method === "max_sharpe") {
      weights = maxSharpeWeights(meanReturns, cov, riskFreeRate);
    } else if (method === "risk_parity") {
      weights = riskParityWeights(cov);
    } else {
      weights = meanVarianceWeights(meanReturns, cov);
    }

    const equalW = equalWeights(symbols.length);
    const expReturn = portfolioReturn(weights, meanReturns);
    const expVol = portfolioVolatility(weights, cov);
    const sharpe = (expReturn - riskFreeRate) / expVol;

    const weightData = symbols.map((symbol, i) => {
      const w = weights[i];
      const currentW = equalW[i];
      const diff = w - currentW;
      const recommendation = diff > 0.05 ? "buy" as const : diff < -0.05 ? "sell" as const : "hold" as const;
      return {
        symbol,
        weight: parseFloat(w.toFixed(4)),
        recommendation,
        currentWeight: parseFloat(currentW.toFixed(4)),
      };
    });

    const frontier = efficientFrontier(meanReturns, cov);

    const response = OptimizePortfolioResponse.parse({
      method,
      weights: weightData,
      expectedReturn: parseFloat(expReturn.toFixed(4)),
      expectedVolatility: parseFloat(expVol.toFixed(4)),
      sharpeRatio: parseFloat(sharpe.toFixed(4)),
      efficientFrontier: frontier,
    });

    res.json(response);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Optimization failed" });
  }
});

export default router;
