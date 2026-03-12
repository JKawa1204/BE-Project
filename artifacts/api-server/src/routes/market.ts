import { Router } from "express";
import { DetectMarketRegimeResponse } from "@workspace/api-zod";
import { fetchOHLCV } from "../lib/marketData.js";
import { calcReturns, detectRegime } from "../lib/finance.js";

const router = Router();

router.get("/market/regime/:symbol", async (req, res) => {
  try {
    const symbol = req.params.symbol.toUpperCase();
    const ohlcv = await fetchOHLCV(symbol, "1y");
    if (ohlcv.length < 60) return res.status(404).json({ error: "Insufficient data" });

    const prices = ohlcv.map(d => d.close);
    const returns = calcReturns(prices);
    const result = detectRegime(returns, prices);

    const descriptions: Record<string, string> = {
      bull: "Strong upward trend with positive momentum. Market is experiencing sustained price appreciation driven by positive fundamentals.",
      bear: "Sustained downward trend with negative momentum. Market is experiencing broad-based selling pressure and declining prices.",
      high_volatility: "Extreme price swings with elevated uncertainty. Market conditions are unstable with sharp moves in both directions.",
      sideways: "Consolidation phase with no clear directional bias. Price oscillating within a range as buyers and sellers reach equilibrium.",
    };

    const response = DetectMarketRegimeResponse.parse({
      symbol,
      regime: result.regime,
      confidence: parseFloat(result.confidence.toFixed(4)),
      description: descriptions[result.regime],
      indicators: {
        trend: parseFloat(result.trend.toFixed(4)),
        volatility: parseFloat(result.volatility.toFixed(4)),
        momentum: parseFloat(result.momentum.toFixed(4)),
      },
    });
    res.json(response);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Market regime detection failed" });
  }
});

export default router;
