import { useState } from "react";
import { useRoute } from "wouter";
import { useGetVolatilityForecast } from "@workspace/api-client-react";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { formatPercent, cn } from "@/lib/utils";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Search, Activity } from "lucide-react";

export default function Volatility() {
  const [, params] = useRoute("/volatility/:symbol");
  const initialSymbol = params?.symbol || "SPY";
  
  const [searchInput, setSearchInput] = useState(initialSymbol);
  const [symbol, setSymbol] = useState(initialSymbol);
  
  const { data, isLoading, error } = useGetVolatilityForecast(symbol);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput) setSymbol(searchInput.toUpperCase());
  };

  const getRegimeColor = (regime: string) => {
    switch(regime) {
      case 'low': return 'success';
      case 'high': return 'warning';
      case 'extreme': return 'destructive';
      default: return 'default';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Volatility Surface</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">GARCH forecasting and regime classification</p>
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
        <div className="h-64 flex items-center justify-center font-mono text-primary animate-pulse">Running GARCH models...</div>
      ) : error || !data ? (
        <div className="h-64 flex items-center justify-center font-mono text-destructive">Failed to fetch volatility surface.</div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatBox title="Historical Vol" value={data.historicalVolatility} isPercent />
            <StatBox title="Implied Vol (IV)" value={data.impliedVolatility} isPercent />
            <StatBox 
              title="30D Forecast" 
              value={data.forecastedVolatility} 
              isPercent 
              className="bg-accent/5 border-accent/20"
              trend={data.forecastedVolatility > data.historicalVolatility ? 'up' : 'down'}
            />
            <div className="glass-panel rounded-2xl p-5 flex flex-col justify-center">
              <h3 className="text-sm font-medium text-muted-foreground tracking-wide uppercase mb-2">Current Regime</h3>
              <div>
                <Badge variant={getRegimeColor(data.volRegime)} className="text-lg px-3 py-1">
                  {data.volRegime} Volatility
                </Badge>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-6">
             <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-medium uppercase tracking-wider flex items-center gap-2">
                  <Activity className="w-5 h-5 text-accent" /> Term Structure Forecast
                </h2>
              </div>
              <div className="h-[400px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.forecast}>
                    <defs>
                      <linearGradient id="colorVol" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis domain={['auto', 'auto']} stroke="#94a3b8" fontSize={12} tickFormatter={(val) => formatPercent(val)} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontFamily: 'monospace' }}
                      itemStyle={{ color: '#818cf8' }}
                      formatter={(val: number) => formatPercent(val)}
                    />
                    <Area type="monotone" dataKey="volatility" stroke="#818cf8" strokeWidth={2} fillOpacity={1} fill="url(#colorVol)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
          </div>
        </>
      )}
    </div>
  );
}
