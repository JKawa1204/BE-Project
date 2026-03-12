import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout/AppLayout";
import NotFound from "@/pages/not-found";

// Pages
import Dashboard from "@/pages/dashboard";
import Portfolio from "@/pages/portfolio";
import Analysis from "@/pages/analysis";
import Options from "@/pages/options";
import Volatility from "@/pages/volatility";
import Optimization from "@/pages/optimization";
import Risk from "@/pages/risk";
import Regime from "@/pages/regime";
import Backtest from "@/pages/backtest";
import News from "@/pages/news";
import Stress from "@/pages/stress";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <AppLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/portfolio" component={Portfolio} />
        <Route path="/analysis/:symbol" component={Analysis} />
        <Route path="/options" component={Options} />
        <Route path="/volatility/:symbol" component={Volatility} />
        <Route path="/optimization" component={Optimization} />
        <Route path="/risk" component={Risk} />
        <Route path="/regime/:symbol" component={Regime} />
        <Route path="/backtest" component={Backtest} />
        <Route path="/news" component={News} />
        <Route path="/stress" component={Stress} />
        <Route component={NotFound} />
      </Switch>
    </AppLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
