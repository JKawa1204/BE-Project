import { useState } from "react";
import { useRoute } from "wouter";
import { useGetStockAnalysis } from "@workspace/api-client-react";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatNumber, formatPercent, cn } from "@/lib/utils";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Brain, Search, Activity, Target } from "lucide-react";

export default function Analysis() {
  const [, params] = useRoute("/analysis/:symbol");
  const initialSymbol = params?.symbol || "AAPL";
  
  const [searchInput, setSearchInput] = useState(initialSymbol);
  const [symbol, setSymbol] = useState(initialSymbol);
  
  const { data, isLoading, error } = useGetStockAnalysis(symbol, { period: "1y" });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput) setSymbol(searchInput.toUpperCase());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Technical & ML Analysis</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">AI-driven price predictions and indicators</p>
        </div>
        
        <form onSubmit={handleSearch} className="flex relative">
          <input 
            type="text" 
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Enter Symbol..."
            className="bg-input border border-border rounded-l-lg pl-4 pr-10 py-2 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary uppercase font-mono w-48"
          />
          <button type="submit" className="bg-primary text-primary-foreground px-4 py-2 rounded-r-lg hover:bg-primary/90 transition-colors">
            <Search className="w-4 h-4" />
          </button>
        </form>
      </div>

      {isLoading ? (
        <div className="h-64 flex items-center justify-center font-mono text-primary animate-pulse">Running analysis models for {symbol}...</div>
      ) : error || !data ? (
        <div className="h-64 flex items-center justify-center font-mono text-destructive">Failed to fetch analysis for {symbol}.</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatBox title="Current Price" value={data.currentPrice} isCurrency />
            <StatBox title="RSI (14)" value={data.technicalIndicators.rsi} trend={data.technicalIndicators.rsi > 70 ? 'down' : data.technicalIndicators.rsi < 30 ? 'up' : 'neutral'} subtitle={data.technicalIndicators.rsi > 70 ? 'Overbought' : data.technicalIndicators.rsi < 30 ? 'Oversold' : 'Neutral'} />
            <StatBox title="Implied Volatility" value={data.impliedVolatility} isPercent />
            <StatBox title="MACD Signal" value={data.technicalIndicators.macdSignal} trend={data.technicalIndicators.macd > data.technicalIndicators.macdSignal ? 'up' : 'down'} subtitle={`MACD: ${formatNumber(data.technicalIndicators.macd)}`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 glass-panel rounded-2xl p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-medium uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-5 h-5 text-primary" /> Price Action ({symbol})
                </h2>
                <Badge variant="outline">1 Year</Badge>
              </div>
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.priceHistory}>
                    <defs>
                      <linearGradient id="colorClose" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#00e5ff" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} minTickGap={30} />
                    <YAxis domain={['auto', 'auto']} stroke="#94a3b8" fontSize={12} tickFormatter={(val) => `$${val}`} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontFamily: 'monospace' }}
                      itemStyle={{ color: '#00e5ff' }}
                    />
                    <Area type="monotone" dataKey="close" stroke="#00e5ff" fillOpacity={1} fill="url(#colorClose)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-6">
              <div className="glass-panel rounded-2xl p-6">
                <h2 className="text-lg font-medium uppercase tracking-wider flex items-center gap-2 mb-4">
                  <Brain className="w-5 h-5 text-accent" /> ML Forecasts
                </h2>
                <div className="space-y-4">
                  {data.predictions.map((pred, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-muted/20 border border-border/50">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-mono text-sm font-bold text-foreground">{pred.model}</span>
                        <Badge variant={pred.direction === 'bullish' ? 'success' : pred.direction === 'bearish' ? 'destructive' : 'warning'}>
                          {pred.direction}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm font-mono">
                        <div>
                          <span className="text-muted-foreground block text-xs">Target</span>
                          <span className="text-foreground">{formatCurrency(pred.predictedPrice)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-xs">Exp Return</span>
                          <span className={cn(pred.expectedReturn >= 0 ? "text-success" : "text-destructive")}>
                            {pred.expectedReturn >= 0 ? '+' : ''}{formatPercent(pred.expectedReturn)}
                          </span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                          <span>Model Confidence</span>
                          <span>{formatPercent(pred.confidence)}</span>
                        </div>
                        <div className="w-full bg-background rounded-full h-1.5">
                          <div className="bg-accent h-1.5 rounded-full" style={{ width: `${pred.confidence * 100}%` }}></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6">
                <h2 className="text-lg font-medium uppercase tracking-wider flex items-center gap-2 mb-4">
                  <Target className="w-5 h-5 text-muted-foreground" /> Key Levels
                </h2>
                <div className="space-y-3 font-mono text-sm">
                  <div className="flex justify-between items-center py-2 border-b border-border/50">
                    <span className="text-muted-foreground">Bollinger Upper</span>
                    <span className="text-foreground">{formatCurrency(data.technicalIndicators.bollingerUpper)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b border-border/50">
                    <span className="text-muted-foreground">SMA (50)</span>
                    <span className="text-foreground">{formatCurrency(data.technicalIndicators.sma50)}</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-muted-foreground">Bollinger Lower</span>
                    <span className="text-foreground">{formatCurrency(data.technicalIndicators.bollingerLower)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
