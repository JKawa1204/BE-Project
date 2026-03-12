import { Router } from "express";
import { RunStressTestBody, RunStressTestResponse } from "@workspace/api-zod";

const router = Router();

const scenarioShocks: Record<string, { impact: number; description: string }> = {
  market_crash: { impact: -0.35, description: "Severe market crash (2008-style): 35% portfolio drawdown across all assets" },
  volatility_spike: { impact: -0.18, description: "Volatility spike (VIX > 60): Sharp 18% portfolio decline from panic selling" },
  rate_hike: { impact: -0.12, description: "Aggressive rate hike (+200bps): 12% decline from equity repricing and duration risk" },
  rate_cut: { impact: 0.08, description: "Emergency rate cut: 8% portfolio boost from lower discount rates" },
  recession: { impact: -0.28, description: "Economic recession: 28% decline from reduced earnings and risk-off positioning" },
  tech_selloff: { impact: -0.22, description: "Tech sector selloff: 22% decline from multiple compression in growth assets" },
};

router.post("/stress-test", async (req, res) => {
  try {
    const body = RunStressTestBody.parse(req.body);
    const { symbols, weights, portfolioValue, scenarios = Object.keys(scenarioShocks) } = body;

    const normalizedW = (() => {
      const sum = weights.reduce((a, b) => a + b, 0);
      return sum > 0 ? weights.map(w => w / sum) : new Array(symbols.length).fill(1 / symbols.length);
    })();

    const scenarioResults = scenarios.map(scenario => {
      const base = scenarioShocks[scenario] ?? { impact: -0.1, description: "Custom stress scenario" };

      const assetImpacts = symbols.map((sym, i) => {
        let multiplier = 1;
        if (scenario === "tech_selloff" && ["AAPL", "MSFT", "GOOGL", "NVDA", "META", "AMZN"].includes(sym.toUpperCase())) {
          multiplier = 1.5;
        }
        if (scenario === "rate_hike" && ["TLT", "BND", "GOVT"].includes(sym.toUpperCase())) {
          multiplier = 2;
        }
        return { symbol: sym, impact: base.impact * multiplier * (0.8 + Math.random() * 0.4) };
      });

      const totalImpact = assetImpacts.reduce((sum, a, i) => sum + a.impact * normalizedW[i], 0);
      const worstAsset = assetImpacts.sort((a, b) => a.impact - b.impact)[0].symbol;

      return {
        scenario,
        impact: parseFloat((totalImpact * 100).toFixed(2)),
        portfolioValueAfter: parseFloat((portfolioValue * (1 + totalImpact)).toFixed(2)),
        description: base.description,
        worstCaseAsset: worstAsset,
      };
    });

    const sorted = [...scenarioResults].sort((a, b) => a.impact - b.impact);

    const response = RunStressTestResponse.parse({
      portfolioValue,
      scenarios: scenarioResults,
      worstScenario: sorted[0].scenario,
      bestScenario: sorted[sorted.length - 1].scenario,
    });

    res.json(response);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Stress test failed" });
  }
});

export default router;
