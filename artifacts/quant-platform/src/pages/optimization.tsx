import { useState } from "react";
import { useOptimizePortfolio } from "@workspace/api-client-react";
import { OptimizationRequestMethod } from "@workspace/api-client-react/src/generated/api.schemas";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { formatPercent } from "@/lib/utils";
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Target, Settings2 } from "lucide-react";

export default function Optimization() {
  const { mutate: optimize, data: result, isPending } = useOptimizePortfolio();
  
  const [symbolsInput, setSymbolsInput] = useState("AAPL, MSFT, GOOGL, AMZN, META");
  const [method, setMethod] = useState<OptimizationRequestMethod>("max_sharpe");
  const [riskFreeRate, setRiskFreeRate] = useState(0.04);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const symbols = symbolsInput.split(',').map(s => s.trim().toUpperCase()).filter(Boolean);
    if (symbols.length < 2) return alert("Please enter at least 2 symbols");
    optimize({ data: { symbols, method, riskFreeRate } });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Asset Allocation</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Modern Portfolio Theory & Risk Parity optimizers</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6 text-lg font-medium uppercase tracking-wider border-b border-border/50 pb-4">
            <Settings2 className="w-5 h-5 text-primary" /> Constraints
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-5 font-mono text-sm">
            <div>
              <label className="block text-muted-foreground mb-1">Asset Universe (comma separated)</label>
              <textarea 
                required 
                rows={3}
                value={symbolsInput} 
                onChange={e => setSymbolsInput(e.target.value)} 
                className="w-full bg-input border border-border rounded-lg px-4 py-3 text-foreground focus:outline-none focus:border-primary resize-none" 
              />
            </div>
            
            <div>
              <label className="block text-muted-foreground mb-1">Objective Function</label>
              <select value={method} onChange={e => setMethod(e.target.value as any)} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary">
                <option value="max_sharpe">Maximize Sharpe Ratio</option>
                <option value="mean_variance">Mean-Variance Optimization</option>
                <option value="risk_parity">Risk Parity</option>
              </select>
            </div>

            <div>
              <label className="block text-muted-foreground mb-1">Risk-Free Rate</label>
              <input required type="number" step="any" value={riskFreeRate} onChange={e => setRiskFreeRate(parseFloat(e.target.value))} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary" />
            </div>

            <button type="submit" disabled={isPending} className="w-full mt-6 py-3 bg-primary text-primary-foreground font-sans font-medium rounded-lg hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,229,255,0.2)] disabled:opacity-50">
              {isPending ? "Computing Frontier..." : "Run Optimizer"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-6">
          {result ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatBox title="Expected Return" value={result.expectedReturn} isPercent className="bg-primary/5 border-primary/20" />
                <StatBox title="Portfolio Volatility" value={result.expectedVolatility} isPercent />
                <StatBox title="Sharpe Ratio" value={result.sharpeRatio} />
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <h2 className="text-lg font-medium mb-6 uppercase tracking-wider flex items-center gap-2">
                  <Target className="w-5 h-5 text-accent" /> Efficient Frontier
                </h2>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis type="number" dataKey="risk" name="Volatility" stroke="#94a3b8" tickFormatter={formatPercent} domain={['dataMin - 0.05', 'dataMax + 0.05']} />
                      <YAxis type="number" dataKey="return" name="Return" stroke="#94a3b8" tickFormatter={formatPercent} domain={['auto', 'auto']} />
                      <Tooltip 
                        cursor={{ strokeDasharray: '3 3' }}
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontFamily: 'monospace' }}
                        formatter={(value: number, name: string) => [formatPercent(value), name === 'risk' ? 'Volatility' : 'Expected Return']}
                      />
                      <Scatter name="Frontier" data={result.efficientFrontier} fill="#818cf8">
                         {result.efficientFrontier.map((_, index) => (
                           <Cell key={`cell-${index}`} fill={index === Math.floor(result.efficientFrontier.length/2) ? "#00e5ff" : "#818cf8"} />
                         ))}
                      </Scatter>
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-border">
                  <h2 className="text-lg font-medium uppercase tracking-wider">Optimal Weights</h2>
                </div>
                <table className="w-full text-left text-sm font-mono">
                  <thead className="bg-muted/30 text-muted-foreground uppercase tracking-wider text-xs">
                    <tr>
                      <th className="px-6 py-3 font-medium">Symbol</th>
                      <th className="px-6 py-3 font-medium text-right">Target Weight</th>
                      <th className="px-6 py-3 font-medium text-right">Current Weight</th>
                      <th className="px-6 py-3 font-medium text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {result.weights.map((w) => (
                      <tr key={w.symbol} className="hover:bg-muted/10">
                        <td className="px-6 py-4 font-bold text-foreground">{w.symbol}</td>
                        <td className="px-6 py-4 text-right text-primary">{formatPercent(w.weight)}</td>
                        <td className="px-6 py-4 text-right">{formatPercent(w.currentWeight)}</td>
                        <td className="px-6 py-4 text-center">
                           <Badge variant={w.recommendation === 'buy' ? 'success' : w.recommendation === 'sell' ? 'destructive' : 'outline'}>
                             {w.recommendation}
                           </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="h-full min-h-[500px] glass-panel rounded-2xl flex flex-col items-center justify-center text-muted-foreground font-mono border-dashed border-2 border-border/50">
              <Target className="w-12 h-12 mb-4 opacity-20" />
              <p>Configure constraints and run optimizer to view frontier.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
