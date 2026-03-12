import { useGetPortfolioSummary, useGetPortfolio } from "@workspace/api-client-react";
import { StatBox } from "@/components/ui/StatBox";
import { Badge } from "@/components/ui/Badge";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts";
import { Activity, DollarSign, Percent, TrendingUp, Shield } from "lucide-react";
import { formatCurrency, formatPercent } from "@/lib/utils";

const COLORS = ['#00e5ff', '#818cf8', '#10b981', '#f59e0b', '#ef4444'];

export default function Dashboard() {
  const { data: summary, isLoading: summaryLoading } = useGetPortfolioSummary();
  const { data: assets, isLoading: assetsLoading } = useGetPortfolio();

  if (summaryLoading || assetsLoading) {
    return <div className="flex h-96 items-center justify-center font-mono text-primary animate-pulse">Loading engine...</div>;
  }

  if (!summary || !assets) return <div>No data available</div>;

  const pieData = Object.entries(summary.allocationByType).map(([name, value]) => ({ name, value }));
  const trend = summary.totalPnl >= 0 ? "up" : "down";

  // Mock historical data for the chart since the summary endpoint doesn't return time series
  const mockHistory = Array.from({ length: 30 }).map((_, i) => ({
    date: `Day ${i+1}`,
    value: summary.totalValue * (1 - 0.05 + Math.random() * 0.1)
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Portfolio Terminal</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">System status: Normal | Alpha generation active</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatBox 
          title="Gross Exposure" 
          value={summary.totalValue} 
          isCurrency 
          icon={<DollarSign className="w-5 h-5" />}
          subtitle={<span className="text-muted-foreground">Total deployed capital</span>}
        />
        <StatBox 
          title="Net P&L" 
          value={summary.totalPnl} 
          isCurrency 
          trend={trend}
          icon={<Activity className="w-5 h-5" />}
          subtitle={<span className={trend === 'up' ? 'text-success' : 'text-destructive'}>
            {trend === 'up' ? '+' : ''}{formatPercent(summary.totalPnlPercent)} overall
          </span>}
        />
        <StatBox 
          title="Sharpe Ratio" 
          value={summary.sharpeRatio} 
          icon={<TrendingUp className="w-5 h-5" />}
          trend={summary.sharpeRatio > 1 ? "up" : "neutral"}
          subtitle="Risk-adjusted return"
        />
        <StatBox 
          title="Systematic Beta" 
          value={summary.beta} 
          icon={<Shield className="w-5 h-5" />}
          subtitle={`Volatility: ${formatPercent(summary.volatility)}`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6">
          <h2 className="text-lg font-medium mb-6 uppercase tracking-wider">Equity Curve</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(val) => `$${(val/1000).toFixed(1)}k`} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontFamily: 'monospace' }}
                  itemStyle={{ color: '#00e5ff' }}
                  formatter={(val: number) => formatCurrency(val)}
                />
                <Line type="monotone" dataKey="value" stroke="#00e5ff" strokeWidth={2} dot={false} activeDot={{ r: 6, fill: '#00e5ff' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <h2 className="text-lg font-medium mb-6 uppercase tracking-wider">Allocation</h2>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', fontFamily: 'monospace' }}
                  formatter={(val: number) => formatPercent(val)}
                />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontFamily: 'monospace', fontSize: '12px' }}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
