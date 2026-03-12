import { Router } from "express";
import { RunBacktestBody, RunBacktestResponse } from "@workspace/api-zod";
import { fetchOHLCV } from "../lib/marketData.js";
import { calcReturns, rsi as calcRSI, sma, xgboostPrediction, sharpeRatio, maxDrawdown } from "../lib/finance.js";

const router = Router();

router.post("/backtesting", async (req, res) => {
  try {
    const body = RunBacktestBody.parse(req.body);
    const { symbol, strategy, buyThreshold = 0.02, sellThreshold = -0.01, initialCapital = 10000, period = "1y" } = body;

    const ohlcv = await fetchOHLCV(symbol.toUpperCase(), period as string);
    if (ohlcv.length < 50) return res.status(400).json({ error: "Insufficient data for backtesting" });

    const prices = ohlcv.map(d => d.close);
    const returns = calcReturns(prices);
    const dates = ohlcv.map(d => d.date);

    let cash = initialCapital;
    let shares = 0;
    const trades: Array<{ date: string; action: "buy" | "sell" | "hold"; price: number; portfolioValue: number }> = [];
    const equityCurve: Array<{ date: string; value: number }> = [];

    const rsiValues = calcRSI(prices);
    const sma20 = sma(prices, 20);
    const sma50 = sma(prices, 50);

    let totalTrades = 0;
    let wins = 0;
    let lastBuyPrice = 0;

    for (let i = 50; i < prices.length; i++) {
      const price = prices[i];
      const portfolioValue = cash + shares * price;
      equityCurve.push({ date: dates[i], value: parseFloat(portfolioValue.toFixed(2)) });

      let action: "buy" | "sell" | "hold" = "hold";
      let signal = 0;

      if (strategy === "ml_prediction") {
        const forecast = xgboostPrediction(prices.slice(0, i + 1), 1);
        const expectedReturn = (forecast[0] - price) / price;
        signal = expectedReturn > buyThreshold ? 1 : expectedReturn < sellThreshold ? -1 : 0;
      } else if (strategy === "moving_average") {
        const s20 = sma20[i];
        const s50 = sma50[i];
        if (!isNaN(s20) && !isNaN(s50)) {
          signal = s20 > s50 * 1.01 ? 1 : s20 < s50 * 0.99 ? -1 : 0;
        }
      } else if (strategy === "rsi") {
        const r = rsiValues[i];
        if (!isNaN(r)) {
          signal = r < 35 ? 1 : r > 65 ? -1 : 0;
        }
      } else {
        if (i === 50) signal = 1;
      }

      if (signal === 1 && cash >= price) {
        const sharesToBuy = Math.floor(cash * 0.9 / price);
        if (sharesToBuy > 0) {
          cash -= sharesToBuy * price;
          shares += sharesToBuy;
          action = "buy";
          lastBuyPrice = price;
          totalTrades++;
        }
      } else if (signal === -1 && shares > 0) {
        cash += shares * price;
        if (price > lastBuyPrice) wins++;
        shares = 0;
        action = "sell";
        totalTrades++;
      }

      trades.push({ date: dates[i], action, price, portfolioValue: parseFloat((cash + shares * price).toFixed(2)) });
    }

    const finalValue = cash + shares * prices[prices.length - 1];
    const totalReturn = ((finalValue - initialCapital) / initialCapital) * 100;
    const winRate = totalTrades > 0 ? (wins / (totalTrades / 2)) * 100 : 50;
    const portReturns = equityCurve.map((v, i) => i === 0 ? 0 : (v.value - equityCurve[i - 1].value) / equityCurve[i - 1].value);
    const sharpe = portReturns.length > 1 ? sharpeRatio(portReturns.slice(1)) : 0;
    const maxDD = maxDrawdown(equityCurve.map(v => v.value));
    const years = prices.length / 252;
    const annualizedReturn = (Math.pow(finalValue / initialCapital, 1 / years) - 1) * 100;

    const filteredTrades = trades.filter(t => t.action !== "hold").slice(-100);

    const response = RunBacktestResponse.parse({
      symbol: symbol.toUpperCase(),
      strategy,
      totalReturn: parseFloat(totalReturn.toFixed(4)),
      sharpeRatio: parseFloat(sharpe.toFixed(4)),
      maxDrawdown: parseFloat((maxDD * 100).toFixed(4)),
      winRate: parseFloat(Math.min(winRate, 100).toFixed(2)),
      totalTrades,
      annualizedReturn: parseFloat(annualizedReturn.toFixed(4)),
      trades: filteredTrades,
      equityCurve,
    });

    res.json(response);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Backtesting failed" });
  }
});

export default router;
