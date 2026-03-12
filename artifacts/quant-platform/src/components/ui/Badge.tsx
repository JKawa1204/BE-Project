import { cn } from "@/lib/utils";
import { ReactNode } from "react";

export function Badge({ children, variant = "default", className }: { children: ReactNode, variant?: "default" | "success" | "destructive" | "warning" | "outline", className?: string }) {
  return (
    <span className={cn(
      "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium font-mono uppercase border",
      variant === "default" && "bg-primary/10 text-primary border-primary/20",
      variant === "success" && "bg-success/10 text-success border-success/20",
      variant === "destructive" && "bg-destructive/10 text-destructive border-destructive/20",
      variant === "warning" && "bg-amber-500/10 text-amber-500 border-amber-500/20",
      variant === "outline" && "bg-transparent text-muted-foreground border-border",
      className
    )}>
      {children}
    </span>
  );
}
