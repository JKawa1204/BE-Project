import { Router } from "express";
import { CalculateRiskBody, CalculateRiskResponse } from "@workspace/api-zod";
import { fetchOHLCV } from "../lib/marketData.js";
import {
  calcReturns, calcVaR, calcCVaR, sharpeRatio,
  historicalVolatility, maxDrawdown,
} from "../lib/finance.js";

const router = Router();

router.post("/risk", async (req, res) => {
  try {
    const body = CalculateRiskBody.parse(req.body);
    const { symbols, weights, confidenceLevel = 0.95 } = body;

    const allData = await Promise.all(symbols.map(s => fetchOHLCV(s, "2y")));
    const minLen = Math.min(...allData.map(d => d.length));

    const allReturns = allData.map(data => {
      const prices = data.slice(-minLen).map(d => d.close);
      return calcReturns(prices);
    });

    const equalW = weights.length === symbols.length
      ? weights
      : new Array(symbols.length).fill(1 / symbols.length);

    const wSum = equalW.reduce((a, b) => a + b, 0);
    const normalizedW = equalW.map(w => w / wSum);

    const portReturns: number[] = [];
    for (let t = 0; t < allReturns[0].length; t++) {
      let r = 0;
      for (let i = 0; i < symbols.length; i++) {
        r += normalizedW[i] * (allReturns[i][t] ?? 0);
      }
      portReturns.push(r);
    }

    const var95 = calcVaR(portReturns, 0.95);
    const var99 = calcVaR(portReturns, 0.99);
    const cvar95 = calcCVaR(portReturns, 0.95);
    const cvar99 = calcCVaR(portReturns, 0.99);
    const vol = historicalVolatility(portReturns);
    const sharpe = sharpeRatio(portReturns);

    const portValues = [1];
    for (const r of portReturns) portValues.push(portValues[portValues.length - 1] * (1 + r));
    const maxDD = maxDrawdown(portValues);

    const spyData = await fetchOHLCV("SPY", "2y").catch(() => allData[0]);
    let beta = 1;
    if (spyData.length > 0) {
      const spyPrices = spyData.slice(-minLen).map((d: any) => d.close);
      const spyRets = calcReturns(spyPrices);
      const minL = Math.min(portReturns.length, spyRets.length);
      const pr = portReturns.slice(-minL);
      const sr = spyRets.slice(-minL);
      const prMean = pr.reduce((a, b) => a + b, 0) / pr.length;
      const srMean = sr.reduce((a, b) => a + b, 0) / sr.length;
      const cov = pr.reduce((sum, r, i) => sum + (r - prMean) * (sr[i] - srMean), 0) / pr.length;
      const varSpy = sr.reduce((sum, r) => sum + (r - srMean) * (r - srMean), 0) / sr.length;
      beta = varSpy > 0 ? cov / varSpy : 1;
    }

    const mean = portReturns.reduce((a, b) => a + b, 0) / portReturns.length;
    const std = Math.sqrt(portReturns.reduce((s, r) => s + (r - mean) ** 2, 0) / portReturns.length);
    const downside = portReturns.filter(r => r < 0);
    const downsideStd = downside.length > 0
      ? Math.sqrt(downside.reduce((s, r) => s + r * r, 0) / downside.length)
      : std;
    const sortinoRatio = downsideStd > 0 ? (mean * 252 - 0.05) / (downsideStd * Math.sqrt(252)) : 0;
    const informationRatio = vol > 0 ? (mean * 252 - 0.10) / vol : 0;

    const response = CalculateRiskResponse.parse({
      var95: parseFloat((var95 * 100).toFixed(4)),
      var99: parseFloat((var99 * 100).toFixed(4)),
      cvar95: parseFloat((cvar95 * 100).toFixed(4)),
      cvar99: parseFloat((cvar99 * 100).toFixed(4)),
      sharpeRatio: parseFloat(sharpe.toFixed(4)),
      beta: parseFloat(beta.toFixed(4)),
      maxDrawdown: parseFloat((maxDD * 100).toFixed(4)),
      volatility: parseFloat(vol.toFixed(4)),
      informationRatio: parseFloat(informationRatio.toFixed(4)),
      sortinoRatio: parseFloat(sortinoRatio.toFixed(4)),
    });
    res.json(response);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Risk calculation failed" });
  }
});

export default router;
