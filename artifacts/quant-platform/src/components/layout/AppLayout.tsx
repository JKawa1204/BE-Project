import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Menu } from "lucide-react";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Sidebar />
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="h-16 border-b border-border/50 bg-background/50 backdrop-blur-xl sticky top-0 z-40 flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-4 lg:hidden">
            <button className="p-2 -ml-2 text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted">
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-lg tracking-wider text-foreground">
              QUANT<span className="text-primary">EDGE</span>
            </span>
          </div>
          <div className="flex-1" />
          <div className="flex items-center gap-4 text-sm font-mono text-muted-foreground">
            <div className="hidden sm:flex items-center gap-2">
              <span>MKT:</span>
              <span className="text-success">OPEN</span>
            </div>
            <div className="h-4 w-px bg-border hidden sm:block" />
            <span>UTC {new Date().toISOString().substring(11, 16)}</span>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />
          {children}
        </main>
      </div>
    </div>
  );
}
