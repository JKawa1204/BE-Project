import { Router } from "express";
import { db } from "@workspace/db";
import { portfolioAssetsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import {
  AddAssetBody,
  DeleteAssetParams,
  GetPortfolioResponse,
  GetPortfolioSummaryResponse,
} from "@workspace/api-zod";
import { fetchCurrentPrice, fetchOHLCV } from "../lib/marketData.js";
import { calcReturns, sharpeRatio, historicalVolatility } from "../lib/finance.js";

const router = Router();

export function requireAuth(req: any, res: any): string | null {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized. Please log in." });
    return null;
  }
  return req.user.id as string;
}

router.get("/portfolio", async (req, res) => {
  try {
    const userId = requireAuth(req, res);
    if (!userId) return;

    const assets = await db
      .select()
      .from(portfolioAssetsTable)
      .where(eq(portfolioAssetsTable.userId, userId))
      .orderBy(portfolioAssetsTable.createdAt);

    const withPrices = await Promise.all(assets.map(async (a) => {
      let currentPrice = a.currentPrice || a.buyPrice;
      try {
        currentPrice = await fetchCurrentPrice(a.symbol);
        await db.update(portfolioAssetsTable)
          .set({ currentPrice })
          .where(and(eq(portfolioAssetsTable.id, a.id), eq(portfolioAssetsTable.userId, userId)));
      } catch {}
      const marketValue = currentPrice * a.quantity;
      const pnl = (currentPrice - a.buyPrice) * a.quantity;
      const pnlPercent = ((currentPrice - a.buyPrice) / a.buyPrice) * 100;
      return {
        id: a.id,
        assetName: a.assetName,
        assetType: a.assetType,
        symbol: a.symbol,
        quantity: a.quantity,
        buyPrice: a.buyPrice,
        currentPrice,
        marketValue,
        pnl,
        pnlPercent,
        createdAt: a.createdAt.toISOString(),
      };
    }));

    const parsed = GetPortfolioResponse.parse(withPrices);
    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch portfolio" });
  }
});

router.post("/portfolio", async (req, res) => {
  try {
    const userId = requireAuth(req, res);
    if (!userId) return;

    const body = AddAssetBody.parse(req.body);
    let currentPrice = body.buyPrice;
    try { currentPrice = await fetchCurrentPrice(body.symbol); } catch {}

    const [inserted] = await db.insert(portfolioAssetsTable).values({
      userId,
      assetName: body.assetName,
      assetType: body.assetType,
      symbol: body.symbol,
      quantity: body.quantity,
      buyPrice: body.buyPrice,
      currentPrice,
    }).returning();

    const marketValue = (inserted.currentPrice || inserted.buyPrice) * inserted.quantity;
    const pnl = ((inserted.currentPrice || inserted.buyPrice) - inserted.buyPrice) * inserted.quantity;
    const pnlPercent = (((inserted.currentPrice || inserted.buyPrice) - inserted.buyPrice) / inserted.buyPrice) * 100;

    res.status(201).json({
      id: inserted.id,
      assetName: inserted.assetName,
      assetType: inserted.assetType,
      symbol: inserted.symbol,
      quantity: inserted.quantity,
      buyPrice: inserted.buyPrice,
      currentPrice: inserted.currentPrice || inserted.buyPrice,
      marketValue,
      pnl,
      pnlPercent,
      createdAt: inserted.createdAt.toISOString(),
    });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: "Invalid request" });
  }
});

router.delete("/portfolio/:id", async (req, res) => {
  try {
    const userId = requireAuth(req, res);
    if (!userId) return;

    const params = DeleteAssetParams.parse({ id: parseInt(req.params.id) });
    await db.delete(portfolioAssetsTable)
      .where(and(eq(portfolioAssetsTable.id, params.id), eq(portfolioAssetsTable.userId, userId)));
    res.json({ success: true, message: "Asset deleted" });
  } catch (err) {
    console.error(err);
    res.status(400).json({ error: "Invalid request" });
  }
});

router.get("/portfolio/summary", async (req, res) => {
  try {
    const userId = requireAuth(req, res);
    if (!userId) return;

    const assets = await db.select().from(portfolioAssetsTable)
      .where(eq(portfolioAssetsTable.userId, userId));

    if (assets.length === 0) {
      return res.json(GetPortfolioSummaryResponse.parse({
        totalValue: 0, totalCost: 0, totalPnl: 0, totalPnlPercent: 0,
        dailyReturn: 0, sharpeRatio: 0, volatility: 0, beta: 1,
        assetCount: 0, allocationByType: {},
      }));
    }

    let totalValue = 0, totalCost = 0;
    const allocationByType: Record<string, number> = {};

    for (const a of assets) {
      const mv = (a.currentPrice || a.buyPrice) * a.quantity;
      const cost = a.buyPrice * a.quantity;
      totalValue += mv;
      totalCost += cost;
      allocationByType[a.assetType] = (allocationByType[a.assetType] ?? 0) + mv;
    }

    const totalPnl = totalValue - totalCost;
    const totalPnlPercent = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;

    const spyData = await fetchOHLCV("SPY", "1y").catch(() => []);
    const symbol = assets[0].symbol;
    const stockData = await fetchOHLCV(symbol, "1y").catch(() => []);

    let sharpe = 0, vol = 0, beta = 1, dailyReturn = 0;

    if (stockData.length > 20) {
      const prices = stockData.map(d => d.close);
      const rets = calcReturns(prices);
      vol = historicalVolatility(rets);
      sharpe = sharpeRatio(rets);
      dailyReturn = rets[rets.length - 1] * 100;

      if (spyData.length > 20) {
        const spyRets = calcReturns(spyData.map(d => d.close));
        const minLen = Math.min(rets.length, spyRets.length);
        const r = rets.slice(-minLen);
        const s = spyRets.slice(-minLen);
        const rMean = r.reduce((a, b) => a + b, 0) / r.length;
        const sMean = s.reduce((a, b) => a + b, 0) / s.length;
        const cov = r.reduce((sum, ri, i) => sum + (ri - rMean) * (s[i] - sMean), 0) / r.length;
        const varSpy = s.reduce((sum, si) => sum + (si - sMean) ** 2, 0) / s.length;
        beta = varSpy > 0 ? cov / varSpy : 1;
      }
    }

    const summary = GetPortfolioSummaryResponse.parse({
      totalValue, totalCost, totalPnl, totalPnlPercent, dailyReturn,
      sharpeRatio: sharpe, volatility: vol, beta, assetCount: assets.length, allocationByType,
    });
    res.json(summary);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to compute summary" });
  }
});

export default router;
