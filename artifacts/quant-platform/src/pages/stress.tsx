import { useState } from "react";
import { useRunStressTest, useGetPortfolio } from "@workspace/api-client-react";
import { StressTestRequestScenariosItem } from "@workspace/api-client-react/src/generated/api.schemas";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Zap, AlertTriangle } from "lucide-react";

export default function Stress() {
  const { data: assets } = useGetPortfolio();
  const { mutate: runTest, data: result, isPending } = useRunStressTest();

  const handleRunTest = () => {
    if (!assets || assets.length === 0) return alert("Portfolio is empty.");
    
    const totalVal = assets.reduce((sum, a) => sum + a.marketValue, 0);
    const symbols = assets.map(a => a.symbol);
    const weights = assets.map(a => a.marketValue / totalVal);
    
    runTest({ 
      data: { 
        symbols, 
        weights, 
        portfolioValue: totalVal,
        scenarios: ["market_crash", "volatility_spike", "rate_hike", "rate_cut", "recession", "tech_selloff"] as StressTestRequestScenariosItem[]
      } 
    });
  };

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

      {result ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="glass-panel rounded-2xl p-6 border-l-4 border-l-destructive flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-1">Worst Case Scenario</h3>
                <div className="text-2xl font-bold font-mono text-destructive uppercase">{result.worstScenario.replace('_', ' ')}</div>
              </div>
              <AlertTriangle className="w-10 h-10 text-destructive/20" />
            </div>
            <div className="glass-panel rounded-2xl p-6 border-l-4 border-l-success flex items-center justify-between">
              <div>
                <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-1">Best Case Scenario</h3>
                <div className="text-2xl font-bold font-mono text-success uppercase">{result.bestScenario.replace('_', ' ')}</div>
              </div>
              <Zap className="w-10 h-10 text-success/20" />
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <h2 className="text-lg font-medium mb-6 uppercase tracking-wider">Portfolio Impact Analysis</h2>
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={result.scenarios} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                  <XAxis 
                    dataKey="scenario" 
                    stroke="#94a3b8" 
                    fontSize={12} 
                    tickFormatter={(val) => val.replace('_', ' ').toUpperCase()} 
                    angle={-45} 
                    textAnchor="end" 
                    tickLine={false}
                  />
                  <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={formatPercent} tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#1e293b', opacity: 0.4 }}
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontFamily: 'monospace' }}
                    formatter={(val: number) => [formatPercent(val), 'Impact']}
                    labelFormatter={(label) => label.replace('_', ' ').toUpperCase()}
                  />
                  <Bar dataKey="impact" radius={[4, 4, 0, 0]}>
                    {result.scenarios.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.impact >= 0 ? '#10b981' : '#ef4444'} />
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
                   <h4 className="font-bold uppercase tracking-wider">{scenario.scenario.replace('_', ' ')}</h4>
                   <Badge variant={scenario.impact >= 0 ? 'success' : 'destructive'}>
                     {scenario.impact >= 0 ? '+' : ''}{formatPercent(scenario.impact)}
                   </Badge>
                 </div>
                 <p className="text-sm text-muted-foreground mb-4 h-10">{scenario.description}</p>
                 <div className="pt-3 border-t border-border/50 text-xs font-mono">
                   <span className="text-muted-foreground block mb-1">Most Vulnerable Asset:</span>
                   <span className="text-foreground font-bold">{scenario.worstCaseAsset}</span>
                 </div>
               </div>
             ))}
          </div>
        </div>
      ) : (
        <div className="h-full min-h-[400px] glass-panel rounded-2xl flex flex-col items-center justify-center text-muted-foreground font-mono border-dashed border-2 border-border/50">
          <Zap className="w-12 h-12 mb-4 opacity-20" />
          <p>Execute tests to view scenario impacts on current holdings.</p>
        </div>
      )}
    </div>
  );
}
