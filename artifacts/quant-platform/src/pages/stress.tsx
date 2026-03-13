import { useState } from "react";
import { useRunStressTest, useGetPortfolio, StressTestRequestScenariosItem } from "@workspace/api-client-react";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Zap, AlertTriangle, LogIn } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

export default function Stress() {
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const { data: assets } = useGetPortfolio({ query: { enabled: isAuthenticated } });
  const { mutate: runTest, data: result, isPending } = useRunStressTest();

  const handleRunTest = () => {
    if (!assets || assets.length === 0) return alert("Portfolio is empty. Add assets first.");
    const totalVal = assets.reduce((sum, a) => sum + a.marketValue, 0);
    const symbols = assets.map(a => a.symbol);
    const weights = assets.map(a => a.marketValue / totalVal);
    runTest({
      data: {
        symbols,
        weights,
        portfolioValue: totalVal,
        scenarios: ["market_crash", "volatility_spike", "rate_hike", "rate_cut", "recession", "tech_selloff"] as StressTestRequestScenariosItem[],
      },
    });
  };

  if (authLoading) return <div className="flex h-64 items-center justify-center text-primary font-mono text-sm animate-pulse">Authenticating...</div>;

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground font-mono">Sign in to run stress tests on your portfolio</p>
        <button onClick={login} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-colors font-semibold text-sm">
          <LogIn className="w-4 h-4" /> Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Stress Testing</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Macroeconomic shock simulations</p>
        </div>
        <button
          onClick={handleRunTest}
          disabled={isPending || !assets?.length}
          className="flex items-center gap-2 px-6 py-2.5 bg-destructive text-destructive-foreground hover:bg-destructive/90 font-medium rounded-lg transition-all shadow-[0_0_15px_rgba(239,68,68,0.3)] hover:shadow-[0_0_20px_rgba(239,68,68,0.5)] disabled:opacity-50"
        >
          {isPending ? "Simulating Shocks..." : <><Zap className="w-4 h-4" /> Run Scenarios</>}
        </button>
      </div>

      {!assets?.length && (
        <div className="glass-panel p-8 text-center text-muted-foreground font-mono">
          Add assets to your portfolio to run stress tests.
        </div>
      )}

      {result ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-6 border-l-4 border-l-destructive flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-1">Worst Case</h3>
                <div className="text-2xl font-bold font-mono text-destructive uppercase">{result.worstScenario.replace(/_/g, " ")}</div>
              </div>
              <AlertTriangle className="w-10 h-10 text-destructive/20" />
            </div>
            <div className="glass-panel rounded-2xl p-6 border-l-4 border-l-green-500 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-1">Best Case</h3>
                <div className="text-2xl font-bold font-mono text-green-400 uppercase">{result.bestScenario.replace(/_/g, " ")}</div>
              </div>
              <Zap className="w-10 h-10 text-green-500/20" />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-base font-medium mb-4 uppercase tracking-wider text-muted-foreground">Portfolio Impact by Scenario</h2>
            <div className="h-[380px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.scenarios} margin={{ top: 20, right: 30, left: 20, bottom: 70 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis
                    dataKey="scenario"
                    stroke="#475569"
                    fontSize={11}
                    tickFormatter={(v) => v.replace(/_/g, " ").toUpperCase()}
                    angle={-35}
                    textAnchor="end"
                    tickLine={false}
                  />
                  <YAxis stroke="#475569" fontSize={11} tickFormatter={formatPercent} tickLine={false} axisLine={false} />
                  <Tooltip
                    cursor={{ fill: "#1e293b", opacity: 0.4 }}
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", fontFamily: "monospace", fontSize: 12 }}
                    formatter={(v: number) => [formatPercent(v), "Portfolio Impact"]}
                    labelFormatter={(l) => l.replace(/_/g, " ").toUpperCase()}
                  />
                  <Bar dataKey="impact" radius={[4, 4, 0, 0]}>
                    {result.scenarios.map((entry, i) => (
                      <Cell key={i} fill={entry.impact >= 0 ? "#10b981" : "#ef4444"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.scenarios.map((scenario, idx) => (
              <div key={idx} className="glass-panel rounded-xl p-5 border border-border/50 hover:border-primary/30 transition-colors">
                <div className="flex justify-between items-start mb-3">
                  <h4 className="font-bold uppercase tracking-wider text-sm">{scenario.scenario.replace(/_/g, " ")}</h4>
                  <Badge variant={scenario.impact >= 0 ? "success" : "destructive"}>
                    {scenario.impact >= 0 ? "+" : ""}{formatPercent(scenario.impact)}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mb-4 leading-relaxed">{scenario.description}</p>
                <div className="pt-3 border-t border-border/50 text-xs font-mono">
                  <span className="text-muted-foreground block mb-1">Most exposed:</span>
                  <span className="text-primary font-bold">{scenario.worstCaseAsset}</span>
                </div>
                <div className="mt-3">
                  <div className="text-xs text-muted-foreground mb-1 font-mono">Portfolio value after</div>
                  <div className={`text-sm font-mono font-semibold ${scenario.impact >= 0 ? "text-green-400" : "text-red-400"}`}>
                    {formatCurrency(scenario.portfolioValueAfter)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : assets?.length ? (
        <div className="h-full min-h-[300px] glass-panel rounded-2xl flex flex-col items-center justify-center text-muted-foreground font-mono border-dashed border-2 border-border/50">
          <Zap className="w-12 h-12 mb-4 opacity-20" />
          <p className="text-sm">Click "Run Scenarios" to simulate macroeconomic shocks</p>
        </div>
      ) : null}
    </div>
  );
}
