import { useGetPortfolioSummary, useGetPortfolio } from "@workspace/api-client-react";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, LineChart, Line, XAxis, YAxis, CartesianGrid, AreaChart, Area } from "recharts";
import { Activity, DollarSign, TrendingUp, Shield, LogIn, BarChart3, Zap } from "lucide-react";
import { formatCurrency, formatPercent } from "@/lib/utils";
import { useAuth } from "@workspace/replit-auth-web";

const COLORS = ["#00e5ff", "#818cf8", "#10b981", "#f59e0b", "#ef4444", "#a78bfa"];

function SignInPrompt({ login }: { login: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-[calc(100vh-160px)] gap-8">
      <div className="text-center space-y-4">
        <div className="w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto">
          <BarChart3 className="w-10 h-10 text-primary" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight">
          QUANT<span className="text-primary">EDGE</span>
        </h1>
        <p className="text-muted-foreground font-mono text-sm max-w-md">
          AI-driven quantitative finance platform. Portfolio analytics, ML price prediction,
          options pricing, regime detection and more.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-2xl w-full">
        {[
          { icon: <TrendingUp className="w-5 h-5 text-primary" />, label: "ML Predictions", desc: "ARIMA · LSTM · XGBoost" },
          { icon: <Shield className="w-5 h-5 text-primary" />, label: "Risk Analytics", desc: "VaR · CVaR · GARCH" },
          { icon: <Zap className="w-5 h-5 text-primary" />, label: "Optimization", desc: "Sharpe · Risk-Parity" },
        ].map((f) => (
          <div key={f.label} className="glass-panel rounded-xl p-4 text-center space-y-2">
            <div className="flex justify-center">{f.icon}</div>
            <div className="font-semibold text-sm">{f.label}</div>
            <div className="text-xs text-muted-foreground font-mono">{f.desc}</div>
          </div>
        ))}
      </div>

      <button
        onClick={login}
        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-colors"
      >
        <LogIn className="w-4 h-4" />
        Sign in with Replit to continue
      </button>
    </div>
  );
}

export default function Dashboard() {
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const { data: summary, isLoading: summaryLoading, error: summaryError } = useGetPortfolioSummary({
    query: { enabled: isAuthenticated },
  });
  const { data: assets, isLoading: assetsLoading } = useGetPortfolio({
    query: { enabled: isAuthenticated },
  });

  if (authLoading) {
    return <div className="flex h-96 items-center justify-center font-mono text-primary animate-pulse text-sm">Initializing...</div>;
  }

  if (!isAuthenticated) {
    return <SignInPrompt login={login} />;
  }

  if (summaryLoading || assetsLoading) {
    return (
      <div className="flex flex-col h-96 items-center justify-center gap-3">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
        <span className="font-mono text-sm text-primary">Loading portfolio engine...</span>
      </div>
    );
  }

  if (summaryError || !summary) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="text-center space-y-2">
          <p className="text-muted-foreground font-mono">No portfolio data yet.</p>
          <p className="text-xs text-muted-foreground">Add assets in the Portfolio section to get started.</p>
        </div>
      </div>
    );
  }

  const pieData = Object.entries(summary.allocationByType).map(([name, value]) => ({ name, value }));
  const trend = summary.totalPnl >= 0 ? "up" : "down";

  // Equity curve simulation from summary data (monotone trend towards totalValue)
  const totalValue = summary.totalValue;
  const totalCost = summary.totalCost ?? totalValue * 0.9;
  const equityHistory = Array.from({ length: 60 }).map((_, i) => {
    const t = i / 59;
    const drift = (totalValue - totalCost) * t;
    const noise = totalCost * 0.012 * (Math.sin(i * 0.7) + Math.cos(i * 0.4) * 0.5);
    return {
      date: `T-${59 - i}`,
      value: parseFloat((totalCost + drift + noise).toFixed(2)),
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Portfolio Terminal</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            System status: <span className="text-green-400">Online</span> · {summary.assetCount} position{summary.assetCount !== 1 ? "s" : ""} active
          </p>
        </div>
        <Badge variant="outline" className="font-mono text-xs hidden sm:flex">
          <Activity className="w-3 h-3 mr-1.5" /> Live
        </Badge>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox
          title="Gross Exposure"
          value={summary.totalValue}
          isCurrency
          icon={<DollarSign className="w-5 h-5" />}
          subtitle={<span className="text-muted-foreground">{summary.assetCount} positions</span>}
        />
        <StatBox
          title="Net P&L"
          value={summary.totalPnl}
          isCurrency
          trend={trend}
          icon={<Activity className="w-5 h-5" />}
          subtitle={
            <span className={trend === "up" ? "text-green-400" : "text-red-400"}>
              {trend === "up" ? "+" : ""}{formatPercent(summary.totalPnlPercent)} total
            </span>
          }
        />
        <StatBox
          title="Sharpe Ratio"
          value={parseFloat(summary.sharpeRatio.toFixed(3))}
          icon={<TrendingUp className="w-5 h-5" />}
          trend={summary.sharpeRatio > 1 ? "up" : summary.sharpeRatio > 0 ? "neutral" : "down"}
          subtitle={
            <span className={summary.sharpeRatio > 1 ? "text-green-400" : "text-muted-foreground"}>
              {summary.sharpeRatio > 2 ? "Excellent" : summary.sharpeRatio > 1 ? "Good" : summary.sharpeRatio > 0 ? "Moderate" : "Poor"}
            </span>
          }
        />
        <StatBox
          title="Portfolio Beta"
          value={parseFloat(summary.beta.toFixed(3))}
          icon={<Shield className="w-5 h-5" />}
          subtitle={<span className="text-muted-foreground">Vol: {formatPercent(summary.volatility)}</span>}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6">
          <h2 className="text-base font-medium mb-4 uppercase tracking-wider text-muted-foreground">Equity Curve (Simulated)</h2>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityHistory}>
                <defs>
                  <linearGradient id="equity-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#00e5ff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="date" stroke="#475569" fontSize={11} tickLine={false} axisLine={false} interval={14} />
                <YAxis stroke="#475569" fontSize={11} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", fontFamily: "monospace", fontSize: 12 }}
                  itemStyle={{ color: "#00e5ff" }}
                  formatter={(v: number) => [formatCurrency(v), "Portfolio Value"]}
                />
                <Area type="monotone" dataKey="value" stroke="#00e5ff" strokeWidth={2} fill="url(#equity-grad)" dot={false} activeDot={{ r: 4, fill: "#00e5ff" }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-medium mb-4 uppercase tracking-wider text-muted-foreground">Allocation</h2>
          {pieData.length === 0 ? (
            <div className="flex h-[280px] items-center justify-center text-muted-foreground text-sm font-mono">
              No assets yet
            </div>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="45%" innerRadius={55} outerRadius={80} paddingAngle={4} dataKey="value">
                    {pieData.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#1e293b", fontFamily: "monospace", fontSize: 12 }}
                    formatter={(v: number) => [formatCurrency(v), "Value"]}
                  />
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontFamily: "monospace", fontSize: "11px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {assets && assets.length > 0 && (
        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-base font-medium mb-4 uppercase tracking-wider text-muted-foreground">Positions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm font-mono">
              <thead>
                <tr className="text-left text-xs text-muted-foreground border-b border-border/50">
                  <th className="pb-3 pr-4">Symbol</th>
                  <th className="pb-3 pr-4">Type</th>
                  <th className="pb-3 pr-4 text-right">Qty</th>
                  <th className="pb-3 pr-4 text-right">Entry</th>
                  <th className="pb-3 pr-4 text-right">Current</th>
                  <th className="pb-3 pr-4 text-right">Market Value</th>
                  <th className="pb-3 text-right">P&L</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((a) => (
                  <tr key={a.id} className="border-b border-border/20 hover:bg-muted/10">
                    <td className="py-2.5 pr-4 font-semibold text-foreground">{a.symbol}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground uppercase text-xs">{a.assetType}</td>
                    <td className="py-2.5 pr-4 text-right">{a.quantity}</td>
                    <td className="py-2.5 pr-4 text-right">{formatCurrency(a.buyPrice)}</td>
                    <td className="py-2.5 pr-4 text-right">{formatCurrency(a.currentPrice)}</td>
                    <td className="py-2.5 pr-4 text-right">{formatCurrency(a.marketValue)}</td>
                    <td className={`py-2.5 text-right ${a.pnl >= 0 ? "text-green-400" : "text-red-400"}`}>
                      {a.pnl >= 0 ? "+" : ""}{formatCurrency(a.pnl)} ({a.pnl >= 0 ? "+" : ""}{a.pnlPercent.toFixed(2)}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
