import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { Menu, LogIn, LogOut, User } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();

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
              <span className="text-green-400">OPEN</span>
            </div>
            <div className="h-4 w-px bg-border hidden sm:block" />
            <span className="hidden sm:block">UTC {new Date().toISOString().substring(11, 16)}</span>
            <div className="h-4 w-px bg-border" />
            {isLoading ? (
              <span className="text-xs opacity-50 font-mono">...</span>
            ) : isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                {user.profileImageUrl ? (
                  <img src={user.profileImageUrl} alt="Profile" className="w-7 h-7 rounded-full border border-primary/40 object-cover" />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center">
                    <User className="w-3.5 h-3.5 text-primary" />
                  </div>
                )}
                <span className="hidden sm:block text-xs text-foreground/80 max-w-[120px] truncate">
                  {user.firstName || user.email || "User"}
                </span>
                <button
                  onClick={logout}
                  className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border border-border/50 hover:border-primary/50 hover:text-foreground transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:block">Sign out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={login}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-colors font-semibold"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in</span>
              </button>
            )}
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
