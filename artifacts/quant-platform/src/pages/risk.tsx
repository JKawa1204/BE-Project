import { useEffect } from "react";
import { useCalculateRisk, useGetPortfolio } from "@workspace/api-client-react";
import { StatBox } from "@/components/ui/StatBox";
import { formatPercent, formatNumber } from "@/lib/utils";
import { ShieldAlert, AlertOctagon, Info, LogIn } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

export default function Risk() {
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const { data: assets } = useGetPortfolio({ query: { enabled: isAuthenticated } });
  const { mutate: calcRisk, data: risk, isPending } = useCalculateRisk();

  useEffect(() => {
    if (assets && assets.length > 0) {
      // Auto-run risk calculation based on current portfolio
      const totalVal = assets.reduce((sum, a) => sum + a.marketValue, 0);
      const symbols = assets.map(a => a.symbol);
      const weights = assets.map(a => a.marketValue / totalVal);
      calcRisk({ data: { symbols, weights, confidenceLevel: 0.95 } });
    }
  }, [assets, calcRisk]);

  if (authLoading) return <div className="flex h-64 items-center justify-center text-primary font-mono text-sm animate-pulse">Authenticating...</div>;

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground font-mono">Sign in to view risk metrics for your portfolio</p>
        <button onClick={login} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-colors font-semibold text-sm">
          <LogIn className="w-4 h-4" /> Sign in
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Risk Engine</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Tail risk metrics and drawdown analysis</p>
      </div>

      {!assets || assets.length === 0 ? (
        <div className="glass-panel p-8 text-center text-muted-foreground font-mono">
          Add assets to your portfolio to view risk metrics.
        </div>
      ) : isPending ? (
        <div className="h-64 flex items-center justify-center font-mono text-destructive animate-pulse">
          <ShieldAlert className="w-6 h-6 mr-3" /> Calculating tail risk...
        </div>
      ) : risk ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatBox 
              title="Value at Risk (95%)" 
              value={risk.var95} 
              isPercent 
              trend="down"
              className="border-destructive/30 shadow-[0_0_15px_rgba(239,68,68,0.1)]"
              icon={<AlertOctagon className="w-5 h-5 text-destructive" />}
            />
            <StatBox 
              title="Conditional VaR" 
              value={risk.cvar95} 
              isPercent 
              trend="down"
              subtitle="Expected Shortfall"
            />
            <StatBox title="Max Drawdown" value={risk.maxDrawdown} isPercent trend="down" />
            <StatBox title="Portfolio Beta" value={risk.beta} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            <div className="glass-panel rounded-2xl p-6">
               <h2 className="text-lg font-medium mb-6 uppercase tracking-wider border-b border-border/50 pb-4">Performance Ratios</h2>
               <div className="space-y-6">
                 <div>
                   <div className="flex justify-between mb-2 font-mono text-sm">
                     <span className="text-muted-foreground">Sharpe Ratio</span>
                     <span className="font-bold text-foreground">{formatNumber(risk.sharpeRatio)}</span>
                   </div>
                   <div className="w-full bg-background rounded-full h-2">
                     <div className="bg-primary h-2 rounded-full" style={{ width: `${Math.min(100, Math.max(0, risk.sharpeRatio * 20 + 50))}%` }}></div>
                   </div>
                 </div>
                 <div>
                   <div className="flex justify-between mb-2 font-mono text-sm">
                     <span className="text-muted-foreground">Sortino Ratio</span>
                     <span className="font-bold text-foreground">{formatNumber(risk.sortinoRatio)}</span>
                   </div>
                   <div className="w-full bg-background rounded-full h-2">
                     <div className="bg-accent h-2 rounded-full" style={{ width: `${Math.min(100, Math.max(0, risk.sortinoRatio * 20 + 50))}%` }}></div>
                   </div>
                 </div>
                 <div>
                   <div className="flex justify-between mb-2 font-mono text-sm">
                     <span className="text-muted-foreground flex items-center gap-1">Information Ratio <Info className="w-3 h-3"/></span>
                     <span className="font-bold text-foreground">{formatNumber(risk.informationRatio)}</span>
                   </div>
                   <div className="w-full bg-background rounded-full h-2">
                     <div className="bg-success h-2 rounded-full" style={{ width: `${Math.min(100, Math.max(0, risk.informationRatio * 50 + 50))}%` }}></div>
                   </div>
                 </div>
               </div>
            </div>

            <div className="glass-panel rounded-2xl p-6">
               <h2 className="text-lg font-medium mb-6 uppercase tracking-wider border-b border-border/50 pb-4">Risk Profile Analysis</h2>
               <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                 The current portfolio exhibits a beta of <strong className="text-foreground">{formatNumber(risk.beta)}</strong> relative to the market benchmark. 
                 With an annualized volatility of <strong className="text-foreground">{formatPercent(risk.volatility)}</strong>, 
                 the 95% Value at Risk indicates that there is a 5% probability of losing more than <strong className="text-destructive">{formatPercent(risk.var95)}</strong> in a single trading day under normal market conditions.
               </p>
               <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-xl mt-4">
                 <div className="flex items-start gap-3">
                   <AlertOctagon className="w-5 h-5 text-destructive mt-0.5" />
                   <div>
                     <h4 className="text-sm font-bold text-destructive uppercase">Tail Risk Warning</h4>
                     <p className="text-xs text-muted-foreground mt-1">
                       The Conditional VaR (Expected Shortfall) suggests that in worst-case scenarios exceeding the 95% threshold, average losses could reach {formatPercent(risk.cvar95)}.
                     </p>
                   </div>
                 </div>
               </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
