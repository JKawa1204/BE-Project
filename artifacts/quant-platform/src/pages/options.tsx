import { useState } from "react";
import { useAnalyzeOption } from "@workspace/api-client-react";
import { OptionAnalysisRequestOptionType } from "@workspace/api-client-react/src/generated/api.schemas";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/utils";
import { Calculator, Play, AlertTriangle } from "lucide-react";

export default function Options() {
  const { mutate: analyze, data: result, isPending } = useAnalyzeOption();
  
  const [form, setForm] = useState({
    underlyingPrice: 150.00,
    strikePrice: 155.00,
    timeToExpiry: 30 / 365, // approx 1 month in years
    riskFreeRate: 0.05,
    volatility: 0.25,
    optionType: "call" as OptionAnalysisRequestOptionType,
    marketPrice: 3.50
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    analyze({ data: form });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Black-Scholes Pricing</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Theoretical derivatives valuation & Greeks</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-6 text-lg font-medium uppercase tracking-wider border-b border-border/50 pb-4">
            <Calculator className="w-5 h-5 text-primary" /> Parameters
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4 font-mono text-sm">
            <div>
              <label className="block text-muted-foreground mb-1">Option Type</label>
              <select value={form.optionType} onChange={e => setForm({...form, optionType: e.target.value as any})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary">
                <option value="call">Call</option>
                <option value="put">Put</option>
              </select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-muted-foreground mb-1">Underlying ($)</label>
                <input required type="number" step="any" value={form.underlyingPrice} onChange={e => setForm({...form, underlyingPrice: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Strike ($)</label>
                <input required type="number" step="any" value={form.strikePrice} onChange={e => setForm({...form, strikePrice: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-muted-foreground mb-1">Time to Expiry (Yrs)</label>
                <input required type="number" step="any" value={form.timeToExpiry} onChange={e => setForm({...form, timeToExpiry: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Volatility (σ)</label>
                <input required type="number" step="any" value={form.volatility} onChange={e => setForm({...form, volatility: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-muted-foreground mb-1">Risk-Free Rate</label>
                <input required type="number" step="any" value={form.riskFreeRate} onChange={e => setForm({...form, riskFreeRate: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Market Price ($)</label>
                <input type="number" step="any" value={form.marketPrice || ''} onChange={e => setForm({...form, marketPrice: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2.5 text-foreground focus:outline-none focus:border-primary" placeholder="Optional" />
              </div>
            </div>

            <button type="submit" disabled={isPending} className="w-full mt-6 py-3 bg-primary text-primary-foreground font-sans font-medium rounded-lg hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(0,229,255,0.2)] disabled:opacity-50">
              {isPending ? "Calculating..." : <><Play className="w-4 h-4 fill-current" /> Execute Model</>}
            </button>
          </form>
        </div>

        <div className="lg:col-span-8 space-y-6">
          {result ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatBox 
                  title="Theoretical Price" 
                  value={result.theoreticalPrice} 
                  isCurrency 
                  className="bg-primary/5 border-primary/20"
                />
                <StatBox 
                  title="Intrinsic Value" 
                  value={result.intrinsicValue} 
                  isCurrency 
                />
                <StatBox 
                  title="Time Value" 
                  value={result.timeValue} 
                  isCurrency 
                />
              </div>

              {result.marketPrice && result.mispricingStatus !== "fairly_priced" && (
                <div className="glass-panel rounded-2xl p-4 flex items-center justify-between border-l-4 border-l-warning bg-warning/5">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="w-6 h-6 text-warning" />
                    <div>
                      <h4 className="font-bold text-foreground">Market Mispricing Detected</h4>
                      <p className="text-sm text-muted-foreground font-mono">
                        Model deviation: {formatPercent(result.mispricing || 0)}
                      </p>
                    </div>
                  </div>
                  <Badge variant={result.mispricingStatus === 'underpriced' ? 'success' : 'destructive'} className="text-sm px-3 py-1">
                    {result.mispricingStatus}
                  </Badge>
                </div>
              )}

              <div className="glass-panel rounded-2xl p-6">
                <h2 className="text-lg font-medium mb-6 uppercase tracking-wider">The Greeks</h2>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                  <div className="p-4 bg-muted/20 rounded-xl border border-border/50 text-center">
                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-widest font-bold">Delta</div>
                    <div className="font-mono text-xl text-foreground">{formatNumber(result.greeks.delta, 4)}</div>
                  </div>
                  <div className="p-4 bg-muted/20 rounded-xl border border-border/50 text-center">
                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-widest font-bold">Gamma</div>
                    <div className="font-mono text-xl text-foreground">{formatNumber(result.greeks.gamma, 4)}</div>
                  </div>
                  <div className="p-4 bg-muted/20 rounded-xl border border-border/50 text-center">
                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-widest font-bold">Theta</div>
                    <div className="font-mono text-xl text-destructive">{formatNumber(result.greeks.theta, 4)}</div>
                  </div>
                  <div className="p-4 bg-muted/20 rounded-xl border border-border/50 text-center">
                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-widest font-bold">Vega</div>
                    <div className="font-mono text-xl text-foreground">{formatNumber(result.greeks.vega, 4)}</div>
                  </div>
                  <div className="p-4 bg-muted/20 rounded-xl border border-border/50 text-center">
                    <div className="text-xs text-muted-foreground mb-1 uppercase tracking-widest font-bold">Rho</div>
                    <div className="font-mono text-xl text-foreground">{formatNumber(result.greeks.rho, 4)}</div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full min-h-[400px] glass-panel rounded-2xl flex flex-col items-center justify-center text-muted-foreground font-mono border-dashed border-2">
              <Calculator className="w-12 h-12 mb-4 opacity-20" />
              <p>Awaiting model parameters to generate pricing.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
