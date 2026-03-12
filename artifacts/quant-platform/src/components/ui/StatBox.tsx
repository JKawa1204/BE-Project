import { cn, formatNumber } from "@/lib/utils";
import { ReactNode } from "react";

interface StatBoxProps {
  title: string;
  value: string | number;
  subtitle?: ReactNode;
  trend?: "up" | "down" | "neutral";
  icon?: ReactNode;
  className?: string;
  isCurrency?: boolean;
  isPercent?: boolean;
}

export function StatBox({ title, value, subtitle, trend, icon, className, isCurrency, isPercent }: StatBoxProps) {
  let displayValue = value;
  if (typeof value === 'number') {
    if (isCurrency) displayValue = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
    else if (isPercent) displayValue = new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: 2 }).format(value);
    else displayValue = formatNumber(value);
  }

  return (
    <div className={cn("glass-panel rounded-2xl p-5 relative overflow-hidden group", className)}>
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      <div className="flex justify-between items-start mb-4">
        <h3 className="text-sm font-medium text-muted-foreground tracking-wide uppercase">{title}</h3>
        {icon && <div className="text-primary/50">{icon}</div>}
      </div>
      <div className="flex items-baseline gap-2">
        <div className={cn(
          "text-3xl font-bold font-mono tracking-tight",
          trend === 'up' && "text-success",
          trend === 'down' && "text-destructive",
          !trend && "text-foreground"
        )}>
          {displayValue}
        </div>
      </div>
      {subtitle && (
        <div className="mt-2 text-xs font-mono text-muted-foreground">
          {subtitle}
        </div>
      )}
    </div>
  );
}
