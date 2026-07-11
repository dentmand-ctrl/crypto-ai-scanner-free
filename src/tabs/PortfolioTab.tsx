import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { TrendingUp, TrendingDown, Plus, X, DollarSign, PieChart, Lock } from "lucide-react";
import { getLoginUrl } from "@/const";

function fmtPrice(n: number) {
  if (n >= 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(8)}`;
}

function fmtUSD(n: number) {
  return `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function PortfolioTab() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ coinId: "", coinSymbol: "", coinName: "", quantity: "", entryPrice: "" });
  const [showClosed, setShowClosed] = useState(false);

  const { data: positions, isLoading } = trpc.portfolio.positions.useQuery(undefined, { enabled: isAuthenticated });
  const { data: allPositions } = trpc.portfolio.allPositions.useQuery(undefined, { enabled: isAuthenticated && showClosed });
  const { data: topCoins } = trpc.market.topCoins.useQuery({ limit: 100 }, { enabled: isAuthenticated });

  const addMutation = trpc.portfolio.addPosition.useMutation({
    onSuccess: () => {
      utils.portfolio.positions.invalidate();
      toast.success("Position added");
      setShowAdd(false);
      setForm({ coinId: "", coinSymbol: "", coinName: "", quantity: "", entryPrice: "" });
    },
    onError: err => toast.error("Failed to add position", { description: err.message }),
  });

  const closeMutation = trpc.portfolio.closePosition.useMutation({
    onSuccess: () => { utils.portfolio.positions.invalidate(); utils.portfolio.allPositions.invalidate(); toast.success("Position closed"); },
    onError: err => toast.error("Failed to close position", { description: err.message }),
  });

  const priceMap = new Map((topCoins ?? []).map(c => [c.id, c.current_price]));

  const enriched = (positions ?? []).map(p => {
    const currentPrice = priceMap.get(p.coinId) ?? parseFloat(p.currentPrice);
    const entry = parseFloat(p.entryPrice);
    const qty = parseFloat(p.quantity);
    const value = currentPrice * qty;
    const cost = entry * qty;
    const pnl = value - cost;
    const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;
    return { ...p, currentPrice, value, cost, pnl, pnlPct };
  });

  const totalValue = enriched.reduce((s, p) => s + p.value, 0);
  const totalCost = enriched.reduce((s, p) => s + p.cost, 0);
  const totalPnl = totalValue - totalCost;
  const totalPnlPct = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;

  const coinSearch = (topCoins ?? []).filter(c =>
    form.coinId && (c.name.toLowerCase().includes(form.coinId.toLowerCase()) || c.symbol.toLowerCase().includes(form.coinId.toLowerCase()))
  ).slice(0, 5);

  if (!isAuthenticated) {
    return (
      <div className="cyberpunk-card p-12 text-center space-y-4">
        <Lock className="h-12 w-12 mx-auto text-muted-foreground/30" />
        <p className="font-orbitron text-muted-foreground">Sign in to manage portfolio</p>
        <Button onClick={() => window.location.href = getLoginUrl()} className="cyberpunk-button">AUTHENTICATE</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Portfolio Value", value: fmtUSD(totalValue), icon: DollarSign, color: "text-primary" },
          { label: "Total Cost", value: fmtUSD(totalCost), icon: PieChart, color: "text-muted-foreground" },
          { label: "Total P&L", value: fmtUSD(totalPnl), icon: totalPnl >= 0 ? TrendingUp : TrendingDown, color: totalPnl >= 0 ? "text-green-400" : "text-red-400" },
          { label: "ROI", value: `${totalPnlPct >= 0 ? "+" : ""}${totalPnlPct.toFixed(2)}%`, icon: totalPnlPct >= 0 ? TrendingUp : TrendingDown, color: totalPnlPct >= 0 ? "text-green-400" : "text-red-400" },
        ].map(item => (
          <div key={item.label} className="cyberpunk-card p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground font-mono">{item.label}</p>
              <item.icon className={`h-4 w-4 ${item.color}`} />
            </div>
            <p className={`text-xl font-orbitron font-bold ${item.color}`}>{item.value}</p>
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-orbitron text-lg font-bold text-foreground">Open Positions</h2>
        <Button onClick={() => setShowAdd(!showAdd)} className="cyberpunk-button text-xs">
          <Plus className="h-3.5 w-3.5 mr-1.5" />
          ADD POSITION
        </Button>
      </div>

      {/* Add Form */}
      {showAdd && (
        <div className="cyberpunk-card p-4 space-y-3 border border-primary/30">
          <p className="font-orbitron text-sm text-primary">New Position</p>
          <div className="relative">
            <input
              className="cyberpunk-input"
              placeholder="Search coin (e.g. bitcoin)"
              value={form.coinId}
              onChange={e => setForm(f => ({ ...f, coinId: e.target.value }))}
            />
            {coinSearch.length > 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1 cyberpunk-card border border-primary/30 rounded-lg overflow-hidden">
                {coinSearch.map(coin => (
                  <button
                    key={coin.id}
                    onClick={() => setForm(f => ({ ...f, coinId: coin.id, coinSymbol: coin.symbol.toUpperCase(), coinName: coin.name, entryPrice: coin.current_price.toString() }))}
                    className="w-full flex items-center gap-2 px-4 py-2 hover:bg-primary/10 transition-colors text-left"
                  >
                    {coin.image && <img src={coin.image} alt={coin.symbol} className="w-5 h-5 rounded-full" />}
                    <span className="text-sm font-mono text-foreground">{coin.name}</span>
                    <span className="text-xs text-muted-foreground ml-auto">{fmtPrice(coin.current_price)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input className="cyberpunk-input" placeholder="Quantity" type="number" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
            <input className="cyberpunk-input" placeholder="Entry Price ($)" type="number" value={form.entryPrice} onChange={e => setForm(f => ({ ...f, entryPrice: e.target.value }))} />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => addMutation.mutate({ coinId: form.coinId, coinSymbol: form.coinSymbol, coinName: form.coinName, quantity: parseFloat(form.quantity), entryPrice: parseFloat(form.entryPrice) })}
              disabled={!form.coinId || !form.quantity || !form.entryPrice || addMutation.isPending}
              className="cyberpunk-button flex-1 text-xs"
            >
              {addMutation.isPending ? "ADDING..." : "ADD POSITION"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setShowAdd(false)} className="text-muted-foreground">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Positions */}
      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 bg-primary/5 rounded-lg" />)}</div>
      ) : enriched.length === 0 ? (
        <div className="cyberpunk-card p-12 text-center space-y-3">
          <PieChart className="h-12 w-12 mx-auto text-muted-foreground/30" />
          <p className="font-orbitron text-muted-foreground">No open positions</p>
          <p className="text-xs text-muted-foreground font-mono">Add your first position to track performance</p>
        </div>
      ) : (
        <div className="space-y-2">
          {enriched.map(pos => (
            <div key={pos.id} className="cyberpunk-card p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div>
                  <p className="font-mono font-medium text-foreground">{pos.coinName}</p>
                  <p className="text-xs text-muted-foreground font-mono">{pos.quantity} {pos.coinSymbol} @ {fmtPrice(parseFloat(pos.entryPrice))}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 ml-auto">
                <div className="text-right">
                  <p className="font-mono font-medium text-foreground">{fmtUSD(pos.value)}</p>
                  <p className={`text-xs font-mono ${pos.pnl >= 0 ? "text-green-400" : "text-red-400"}`}>
                    {pos.pnl >= 0 ? "+" : ""}{fmtUSD(pos.pnl)} ({pos.pnlPct >= 0 ? "+" : ""}{pos.pnlPct.toFixed(2)}%)
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => closeMutation.mutate({ positionId: pos.id, exitPrice: pos.currentPrice })}
                  className="h-8 text-xs font-mono text-muted-foreground hover:text-red-400"
                >
                  CLOSE
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
