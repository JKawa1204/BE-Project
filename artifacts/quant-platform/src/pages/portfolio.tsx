import { useState } from "react";
import { useGetPortfolio, useAddAsset, useDeleteAsset } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/Badge";
import { formatCurrency, formatPercent, cn } from "@/lib/utils";
import { Plus, Trash2, Search, LogIn } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@workspace/replit-auth-web";

export default function Portfolio() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const { data: assets, isLoading } = useGetPortfolio({ query: { enabled: isAuthenticated } });
  const { mutate: addAsset, isPending: isAdding } = useAddAsset();
  const { mutate: deleteAsset, isPending: isDeleting } = useDeleteAsset();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    assetName: "", symbol: "", assetType: "stock" as "stock" | "option", quantity: 0, buyPrice: 0
  });

  const filteredAssets = assets?.filter(a =>
    a.symbol.toLowerCase().includes(search.toLowerCase()) ||
    a.assetName.toLowerCase().includes(search.toLowerCase())
  ) || [];

  if (authLoading) return <div className="flex h-64 items-center justify-center text-primary font-mono text-sm animate-pulse">Authenticating...</div>;

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-muted-foreground font-mono">Sign in to manage your portfolio</p>
        <button onClick={login} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 transition-colors font-semibold text-sm">
          <LogIn className="w-4 h-4" /> Sign in
        </button>
      </div>
    );
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    addAsset({ data: form }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
        queryClient.invalidateQueries({ queryKey: ["/api/portfolio/summary"] });
      }
    });
  };

  const handleDelete = (id: number) => {
    deleteAsset({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/portfolio"] });
        queryClient.invalidateQueries({ queryKey: ["/api/portfolio/summary"] });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Holdings</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Manage portfolio assets and execution</p>
        </div>
        <button 
          onClick={() => setIsDialogOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 font-medium rounded-lg transition-all shadow-[0_0_15px_rgba(0,229,255,0.3)] hover:shadow-[0_0_20px_rgba(0,229,255,0.5)]"
        >
          <Plus className="w-4 h-4" /> Add Asset
        </button>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden flex flex-col">
        <div className="p-4 border-b border-border flex items-center gap-3">
          <Search className="w-5 h-5 text-muted-foreground" />
          <input 
            type="text" 
            placeholder="Search symbol or name..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground flex-1 font-mono text-sm"
          />
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm font-mono whitespace-nowrap">
            <thead className="bg-muted/30 text-muted-foreground uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4 font-medium">Asset</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium text-right">Qty</th>
                <th className="px-6 py-4 font-medium text-right">Avg Cost</th>
                <th className="px-6 py-4 font-medium text-right">Mkt Price</th>
                <th className="px-6 py-4 font-medium text-right">Market Value</th>
                <th className="px-6 py-4 font-medium text-right">Unrealized P&L</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr><td colSpan={8} className="px-6 py-8 text-center text-muted-foreground">Loading assets...</td></tr>
              ) : filteredAssets.length === 0 ? (
                <tr><td colSpan={8} className="px-6 py-8 text-center text-muted-foreground">No assets found.</td></tr>
              ) : (
                filteredAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-muted/10 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-foreground">{asset.symbol}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[150px]">{asset.assetName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={asset.assetType === 'stock' ? 'default' : 'warning'}>{asset.assetType}</Badge>
                    </td>
                    <td className="px-6 py-4 text-right">{asset.quantity}</td>
                    <td className="px-6 py-4 text-right">{formatCurrency(asset.buyPrice)}</td>
                    <td className="px-6 py-4 text-right">{formatCurrency(asset.currentPrice)}</td>
                    <td className="px-6 py-4 text-right font-medium">{formatCurrency(asset.marketValue)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className={cn("font-medium", asset.pnl >= 0 ? "text-success" : "text-destructive")}>
                        {asset.pnl >= 0 ? '+' : ''}{formatCurrency(asset.pnl)}
                      </div>
                      <div className={cn("text-xs", asset.pnl >= 0 ? "text-success/80" : "text-destructive/80")}>
                        {asset.pnl >= 0 ? '+' : ''}{formatPercent(asset.pnlPercent)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleDelete(asset.id)}
                        disabled={isDeleting}
                        className="text-muted-foreground hover:text-destructive transition-colors p-2 rounded-md hover:bg-destructive/10 disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-panel rounded-2xl w-full max-w-md p-6 shadow-2xl border border-white/10 animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-bold mb-4">Execute Trade Entry</h2>
            <form onSubmit={handleAdd} className="space-y-4 font-mono text-sm">
              <div>
                <label className="block text-muted-foreground mb-1">Symbol</label>
                <input required type="text" value={form.symbol} onChange={e => setForm({...form, symbol: e.target.value.toUpperCase()})} className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary uppercase" placeholder="AAPL" />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Asset Name</label>
                <input required type="text" value={form.assetName} onChange={e => setForm({...form, assetName: e.target.value})} className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" placeholder="Apple Inc." />
              </div>
              <div>
                <label className="block text-muted-foreground mb-1">Type</label>
                <select value={form.assetType} onChange={e => setForm({...form, assetType: e.target.value as any})} className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary">
                  <option value="stock">Stock</option>
                  <option value="option">Option</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-muted-foreground mb-1">Quantity</label>
                  <input required type="number" step="any" value={form.quantity || ''} onChange={e => setForm({...form, quantity: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="block text-muted-foreground mb-1">Execution Price</label>
                  <input required type="number" step="any" value={form.buyPrice || ''} onChange={e => setForm({...form, buyPrice: parseFloat(e.target.value)})} className="w-full bg-input border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsDialogOpen(false)} className="px-4 py-2 rounded-lg text-muted-foreground hover:bg-muted font-sans font-medium transition-colors">Cancel</button>
                <button type="submit" disabled={isAdding} className="px-4 py-2 bg-primary text-primary-foreground font-sans font-medium rounded-lg hover:bg-primary/90 transition-all disabled:opacity-50">
                  {isAdding ? "Executing..." : "Confirm Entry"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
