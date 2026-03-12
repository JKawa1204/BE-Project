import { useState } from "react";
import { useRunBacktest } from "@workspace/api-client-react";
import { BacktestRequestStrategy } from "@workspace/api-client-react/src/generated/api.schemas";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { History, Play } from "lucide-react";

export default function Backtest() {
  const { mutate: run, data: result, isPending } = useRunBacktest();
  
  const [form, setForm] = useState({
    symbol: "AAPL",
    strategy: "ml_prediction" as BacktestRequestStrategy,
    initialCapital: 100000,
    period: "5y"
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    run({ data: form });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Strategy Backtesting</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Historical simulation and performance metrics</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6 text-lg font-medium uppercase tracking-wider border-b border-border/50 pb-4">
            <History className="w-5 h-5 text-primary" /> Configuration
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-5 font-mono text-sm">
            <div>
              <label className="block text-muted-foreground mb-1">Target Symbol</label>
              <input required type="text" value={form.symbol} onChange={e => setForm({...form, symbol: e.target.value.toUpperCase()})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary uppercase" />
            </div>
            
            <div>
              <label className="block text-muted-foreground mb-1">Strategy Algorithm</label>
              <select value={form.strategy} onChange={e => setForm({...form, strategy: e.target.value as any})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary">
                <option value="ml_prediction">Machine Learning Ensemble</option>
                <option value="moving_average">Moving Average Crossover</option>
                <option value="rsi">RSI Mean Reversion</option>
                <option value="buy_hold">Buy & Hold (Benchmark)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-muted-foreground mb-1">Initial Capital</label>
                <input required type="number" step="any" value={form.initialCapital} onChange={e => setForm({...form, initialCapital: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Lookback Period</label>
                <select value={form.period} onChange={e => setForm({...form, period: e.target.value})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary">
                  <option value="1y">1 Year</option>
                  <option value="3y">3 Years</option>
                  <option value="5y">5 Years</option>
                  <option value="max">Max</option>
                </select>
              </div>
            </div>

            <button type="submit" disabled={isPending} className="w-full mt-6 py-3 bg-primary text-primary-foreground font-sans font-medium rounded-lg hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,229,255,0.2)] disabled:opacity-50">
              {isPending ? "Simulating..." : <><Play className="w-4 h-4 fill-current" /> Run Simulation</>}
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-6">
          {result ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatBox title="Total Return" value={result.totalReturn} isPercent trend={result.totalReturn >= 0 ? 'up' : 'down'} className="col-span-2" />
                <StatBox title="Win Rate" value={result.winRate} isPercent />
                <StatBox title="Max Drawdown" value={result.maxDrawdown} isPercent trend="down" />
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <h2 className="text-lg font-medium mb-6 uppercase tracking-wider">Equity Curve</h2>
                <div className="h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={result.equityCurve}>
                      <defs>
                        <linearGradient id="colorEq" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#00e5ff" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} minTickGap={50} />
                      <YAxis domain={['auto', 'auto']} stroke="#94a3b8" fontSize={12} tickFormatter={(val) => `$${(val/1000).toFixed(0)}k`} tickLine={false} axisLine={false} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontFamily: 'monospace' }}
                        itemStyle={{ color: '#00e5ff' }}
                        formatter={(val: number) => formatCurrency(val)}
                      />
                      <Area type="monotone" dataKey="value" stroke="#00e5ff" strokeWidth={2} fillOpacity={1} fill="url(#colorEq)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-border flex justify-between items-center">
                  <h2 className="text-lg font-medium uppercase tracking-wider">Trade Log</h2>
                  <Badge variant="outline">{result.totalTrades} Trades Executed</Badge>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  <table className="w-full text-left text-sm font-mono">
                    <thead className="bg-muted/30 text-muted-foreground uppercase tracking-wider text-xs sticky top-0 backdrop-blur-md">
                      <tr>
                        <th className="px-6 py-3 font-medium">Date</th>
                        <th className="px-6 py-3 font-medium">Action</th>
                        <th className="px-6 py-3 font-medium text-right">Exec Price</th>
                        <th className="px-6 py-3 font-medium text-right">Portfolio Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {result.trades.map((trade, idx) => (
                        <tr key={idx} className="hover:bg-muted/10">
                          <td className="px-6 py-3 text-muted-foreground">{trade.date}</td>
                          <td className="px-6 py-3">
                            <Badge variant={trade.action === 'buy' ? 'success' : trade.action === 'sell' ? 'destructive' : 'outline'}>
                              {trade.action}
                            </Badge>
                          </td>
                          <td className="px-6 py-3 text-right">{formatCurrency(trade.price)}</td>
                          <td className="px-6 py-3 text-right text-foreground font-bold">{formatCurrency(trade.portfolioValue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full min-h-[500px] glass-panel rounded-2xl flex flex-col items-center justify-center text-muted-foreground font-mono border-dashed border-2 border-border/50">
              <History className="w-12 h-12 mb-4 opacity-20" />
              <p>Configure strategy parameters to run simulation.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
