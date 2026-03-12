import { useState } from "react";
import { useRoute } from "wouter";
import { useDetectMarketRegime } from "@workspace/api-client-react";
import { StatBox } from "@/components/ui/StatBox";
import { formatPercent, formatNumber } from "@/lib/utils";
import { Compass, Search, TrendingUp, TrendingDown, ArrowRightLeft, Zap } from "lucide-react";

export default function Regime() {
  const [, params] = useRoute("/regime/:symbol");
  const initialSymbol = params?.symbol || "SPY";
  
  const [searchInput, setSearchInput] = useState(initialSymbol);
  const [symbol, setSymbol] = useState(initialSymbol);
  
  const { data, isLoading, error } = useDetectMarketRegime(symbol);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput) setSymbol(searchInput.toUpperCase());
  };

  const getRegimeIcon = (regime: string) => {
    switch(regime) {
      case 'bull': return <TrendingUp className="w-16 h-16 text-success" />;
      case 'bear': return <TrendingDown className="w-16 h-16 text-destructive" />;
      case 'high_volatility': return <Zap className="w-16 h-16 text-warning" />;
      case 'sideways': return <ArrowRightLeft className="w-16 h-16 text-muted-foreground" />;
      default: return <Compass className="w-16 h-16" />;
    }
  };

  return (
    <div className="space-y-6">
       <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Market Regime</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Hidden Markov Model classification</p>
        </div>
        
        <form onSubmit={handleSearch} className="flex relative">
          <input 
            type="text" 
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Enter Symbol..."
            className="bg-input border border-border rounded-l-lg pl-4 pr-10 py-2 text-foreground focus:outline-none focus:border-primary uppercase font-mono w-48"
          />
          <button type="submit" className="bg-primary text-primary-foreground px-4 py-2 rounded-r-lg hover:bg-primary/90 transition-colors">
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center font-mono text-primary animate-pulse">Classifying regime state...</div>
      ) : error || !data ? (
        <div className="h-64 flex items-center justify-center font-mono text-destructive">Failed to detect regime.</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 glass-panel rounded-2xl p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-accent/10 rounded-full blur-[80px]" />
             
             <div className="mb-6 animate-bounce-slow">
               {getRegimeIcon(data.regime)}
             </div>
             
             <h2 className="text-4xl font-bold tracking-tighter uppercase mb-2">
                {data.regime.replace('_', ' ')}
             </h2>
             <p className="text-muted-foreground font-mono mb-8">Current State Detected</p>
             
             <div className="w-full bg-background/50 rounded-xl p-4 border border-white/5">
                <div className="flex justify-between text-sm mb-2 font-mono">
                  <span className="text-muted-foreground">Model Confidence</span>
                  <span className="text-primary font-bold">{formatPercent(data.confidence)}</span>
                </div>
                <div className="w-full bg-background rounded-full h-1.5">
                  <div className="bg-primary h-1.5 rounded-full" style={{ width: `${data.confidence * 100}%` }}></div>
                </div>
             </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
             <div className="glass-panel rounded-2xl p-6">
               <h3 className="text-lg font-medium mb-4 uppercase tracking-wider">Regime Description</h3>
               <p className="text-foreground/80 leading-relaxed text-lg">
                 {data.description}
               </p>
             </div>

             <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatBox 
                  title="Trend Strength" 
                  value={data.indicators.trend} 
                  trend={data.indicators.trend > 0 ? 'up' : 'down'}
                  subtitle="Directional bias"
                />
                <StatBox 
                  title="Realized Vol" 
                  value={data.indicators.volatility} 
                  isPercent
                  subtitle="Current fluctuations"
                />
                <StatBox 
                  title="Momentum" 
                  value={data.indicators.momentum} 
                  trend={data.indicators.momentum > 0 ? 'up' : 'down'}
                  subtitle="Velocity"
                />
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
