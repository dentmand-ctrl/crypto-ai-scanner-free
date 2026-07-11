import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Eye, Plus, Trash2, Bell, Search, Star } from "lucide-react";
import { getLoginUrl } from "@/const";

function fmtPrice(n: number) {
  if (n >= 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(8)}`;
}

export default function WatchlistTab() {
  const { isAuthenticated } = useAuth();
  const [search, setSearch] = useState("");
  const [addingCoin, setAddingCoin] = useState(false);
  const [newCoinId, setNewCoinId] = useState("");
  const [newCoinSymbol, setNewCoinSymbol] = useState("");
  const [newCoinName, setNewCoinName] = useState("");

  const utils = trpc.useUtils();
  const { data: watchlist, isLoading } = trpc.watchlist.list.useQuery(undefined, { enabled: isAuthenticated });
  const { data: topCoins } = trpc.market.topCoins.useQuery({ limit: 100 }, { enabled: isAuthenticated });

  const addMutation = trpc.watchlist.add.useMutation({
    onSuccess: () => {
      utils.watchlist.list.invalidate();
      toast.success("Added to watchlist");
      setAddingCoin(false);
      setNewCoinId(""); setNewCoinSymbol(""); setNewCoinName("");
    },
    onError: err => toast.error("Failed to add", { description: err.message }),
  });

  const removeMutation = trpc.watchlist.remove.useMutation({
    onSuccess: () => { utils.watchlist.list.invalidate(); toast.success("Removed from watchlist"); },
    onError: err => toast.error("Failed to remove", { description: err.message }),
  });

  const handleAddFromSearch = (coinId: string, symbol: string, name: string) => {
    addMutation.mutate({ coinId, coinSymbol: symbol.toUpperCase(), coinName: name });
  };

  const filtered = (watchlist ?? []).filter(w =>
    !search || w.coinName.toLowerCase().includes(search.toLowerCase()) || w.coinSymbol.toLowerCase().includes(search.toLowerCase())
  );

  const searchResults = search
    ? (topCoins ?? []).filter(c =>
      (c.name.toLowerCase().includes(search.toLowerCase()) || c.symbol.toLowerCase().includes(search.toLowerCase())) &&
      !(watchlist ?? []).some(w => w.coinId === c.id)
    ).slice(0, 5)
    : [];

  const priceMap = new Map((topCoins ?? []).map(c => [c.id, c]));

  if (!isAuthenticated) {
    return (
      <div className="cyberpunk-card p-12 text-center space-y-4">
        <Eye className="h-12 w-12 mx-auto text-muted-foreground/30" />
        <p className="font-orbitron text-muted-foreground">Sign in to manage your watchlist</p>
        <Button onClick={() => window.location.href = getLoginUrl()} className="cyberpunk-button">AUTHENTICATE</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-orbitron text-lg font-bold text-foreground">Watchlist</h2>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">{watchlist?.length ?? 0} coins tracked</p>
        </div>
      </div>

      {/* Search / Add */}
      <div className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="cyberpunk-input pl-9"
            placeholder="Search or add a coin..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        {searchResults.length > 0 && (
          <div className="absolute z-20 top-full left-0 right-0 mt-1 cyberpunk-card border border-primary/30 rounded-lg overflow-hidden">
            {searchResults.map(coin => (
              <button
                key={coin.id}
                onClick={() => { handleAddFromSearch(coin.id, coin.symbol, coin.name); setSearch(""); }}
                className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-primary/10 transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  {coin.image && <img src={coin.image} alt={coin.symbol} className="w-5 h-5 rounded-full" />}
                  <span className="text-sm font-mono text-foreground">{coin.name}</span>
                  <span className="text-xs text-muted-foreground uppercase">{coin.symbol}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-foreground">{fmtPrice(coin.current_price)}</span>
                  <Plus className="h-3.5 w-3.5 text-primary" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Watchlist */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full bg-primary/5 rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="cyberpunk-card p-12 text-center space-y-3">
          <Star className="h-12 w-12 mx-auto text-muted-foreground/30" />
          <p className="font-orbitron text-muted-foreground">Your watchlist is empty</p>
          <p className="text-xs text-muted-foreground font-mono">Search for coins above to add them</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(item => {
            const liveData = priceMap.get(item.coinId);
            const change = liveData?.price_change_percentage_24h ?? 0;
            return (
              <div key={item.id} className="cyberpunk-card p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {liveData?.image && <img src={liveData.image} alt={item.coinSymbol} className="w-8 h-8 rounded-full" />}
                  <div>
                    <p className="font-mono font-medium text-foreground">{item.coinName}</p>
                    <p className="text-xs text-muted-foreground uppercase font-mono">{item.coinSymbol}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 ml-auto">
                  {liveData && (
                    <>
                      <div className="text-right">
                        <p className="font-mono font-medium text-foreground">{fmtPrice(liveData.current_price)}</p>
                        <p className={`text-xs font-mono ${change >= 0 ? "text-green-400" : "text-red-400"}`}>
                          {change >= 0 ? "+" : ""}{change.toFixed(2)}%
                        </p>
                      </div>
                    </>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeMutation.mutate({ watchlistId: item.id })}
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
