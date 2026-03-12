import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Briefcase, 
  LineChart, 
  Calculator, 
  Activity, 
  Target, 
  ShieldAlert, 
  Compass, 
  History, 
  Globe, 
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/portfolio", label: "Portfolio", icon: Briefcase },
  { href: "/analysis/AAPL", label: "Analysis", icon: LineChart },
  { href: "/options", label: "Options", icon: Calculator },
  { href: "/volatility/SPY", label: "Volatility", icon: Activity },
  { href: "/optimization", label: "Optimization", icon: Target },
  { href: "/risk", label: "Risk Engine", icon: ShieldAlert },
  { href: "/regime/SPY", label: "Regime", icon: Compass },
  { href: "/backtest", label: "Backtest", icon: History },
  { href: "/news", label: "News Intelligence", icon: Globe },
  { href: "/stress", label: "Stress Test", icon: Zap },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-sidebar border-r border-sidebar-border hidden lg:flex flex-col z-50">
      <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2 text-primary">
          <Zap className="w-6 h-6 fill-primary/20" />
          <span className="font-bold text-lg tracking-wider text-foreground">
            QUANT<span className="text-primary">EDGE</span>
          </span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
        <div className="text-xs font-mono font-bold text-sidebar-foreground/50 mb-4 px-3 uppercase tracking-widest">
          Core Modules
        </div>
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href.split('/')[1]));
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} className={cn(
              "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 group",
              isActive 
                ? "bg-primary/10 text-primary quant-glow" 
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
            )}>
              <Icon className={cn("w-4 h-4 transition-colors", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
              {item.label}
            </Link>
          );
        })}
      </div>
      <div className="p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-3 py-2 bg-sidebar-accent rounded-lg">
          <div className="w-2 h-2 rounded-full bg-success animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          <span className="text-xs font-mono text-muted-foreground">SYSTEM ONLINE</span>
        </div>
      </div>
    </aside>
  );
}
