import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Plus, Search, BarChart3, Activity, DollarSign, Check } from "lucide-react";

interface MarketScanTabProps {
  refreshInterval: number;
  onAddToTracking?: (coinId: string, coinName: string, coinSymbol: string) => void;
  trackedCoins?: Array<{ coinId: string; coinName: string; coinSymbol: string }>;
}

function fmt(n: number, decimals = 2) {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(decimals)}`;
}

function fmtPrice(n: number) {
  if (n >= 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(8)}`;
}

export default function MarketScanTab({ refreshInterval, onAddToTracking, trackedCoins = [] }: MarketScanTabProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"rank" | "change" | "volume">("rank");

  const { data: coins, isLoading } = trpc.market.topCoins.useQuery(
    { limit: 100 },
    { refetchInterval: refreshInterval * 1000 }
  );
  const { data: fearGreed } = trpc.market.fearGreed.useQuery(undefined, { refetchInterval: 300000 });

  const trackedIds = new Set(trackedCoins.map(c => c.coinId));

  const filtered = (coins ?? [])
    .filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.symbol.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      if (sortBy === "change") return (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0);
      if (sortBy === "volume") return (b.total_volume ?? 0) - (a.total_volume ?? 0);
      return (a.market_cap_rank ?? 999) - (b.market_cap_rank ?? 999);
    });

  const gainers = (coins ?? []).filter(c => (c.price_change_percentage_24h ?? 0) > 0).length;
  const losers = (coins ?? []).filter(c => (c.price_change_percentage_24h ?? 0) < 0).length;

  const fgColor = fearGreed
    ? fearGreed.value >= 75 ? "text-green-400" : fearGreed.value >= 50 ? "text-yellow-400" : fearGreed.value >= 25 ? "text-orange-400" : "text-red-400"
    : "text-muted-foreground";

  return (
    <div className="space-y-4">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Gainers", value: gainers, icon: TrendingUp, color: "text-green-400" },
          { label: "Losers", value: losers, icon: TrendingDown, color: "text-red-400" },
          { label: "Fear & Greed", value: fearGreed?.value ?? "—", icon: Activity, color: fgColor, sub: fearGreed?.valueClassification },
          { label: "Tracked", value: trackedCoins.length, icon: BarChart3, color: "text-primary" },
        ].map(item => (
          <div key={item.label} className="cyberpunk-card p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground font-mono">{item.label}</p>
              <item.icon className={`h-4 w-4 ${item.color}`} />
            </div>
            <p className={`text-2xl font-orbitron font-bold ${item.color}`}>{item.value}</p>
            {item.sub && <p className="text-xs text-muted-foreground mt-1">{item.sub}</p>}
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            className="cyberpunk-input pl-9"
            placeholder="Search coins..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1">
          {(["rank", "change", "volume"] as const).map(s => (
            <Button
              key={s}
              variant="ghost"
              size="sm"
              onClick={() => setSortBy(s)}
              className={`text-xs font-mono h-9 ${sortBy === s ? "bg-primary/15 text-primary border border-primary/30" : "text-muted-foreground"}`}
            >
              {s.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>

      {/* Coin Table */}
      <div className="cyberpunk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50">
                <th className="text-left p-3 text-xs text-muted-foreground font-mono font-normal">#</th>
                <th className="text-left p-3 text-xs text-muted-foreground font-mono font-normal">COIN</th>
                <th className="text-right p-3 text-xs text-muted-foreground font-mono font-normal">PRICE</th>
                <th className="text-right p-3 text-xs text-muted-foreground font-mono font-normal hidden sm:table-cell">24H</th>
                <th className="text-right p-3 text-xs text-muted-foreground font-mono font-normal hidden md:table-cell">VOLUME</th>
                <th className="text-right p-3 text-xs text-muted-foreground font-mono font-normal hidden lg:table-cell">MKT CAP</th>
                <th className="text-right p-3 text-xs text-muted-foreground font-mono font-normal">TRACK</th>
              </tr>
            </thead>
            <tbody>
              {isLoading
                ? Array.from({ length: 10 }).map((_, i) => (
                  <tr key={i} className="border-b border-border/30">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="p-3"><Skeleton className="h-4 w-full bg-primary/5" /></td>
                    ))}
                  </tr>
                ))
                : filtered.map(coin => {
                  const change = coin.price_change_percentage_24h ?? 0;
                  const isTracked = trackedIds.has(coin.id);
                  return (
                    <tr key={coin.id} className="border-b border-border/30 hover:bg-primary/5 transition-colors">
                      <td className="p-3 text-muted-foreground font-mono text-xs">{coin.market_cap_rank}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          {coin.image && <img src={coin.image} alt={coin.symbol} className="w-6 h-6 rounded-full" />}
                          <div>
                            <p className="font-mono font-medium text-foreground text-sm">{coin.name}</p>
                            <p className="text-xs text-muted-foreground uppercase">{coin.symbol}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-right font-mono font-medium text-foreground">{fmtPrice(coin.current_price)}</td>
                      <td className={`p-3 text-right font-mono text-sm hidden sm:table-cell ${change >= 0 ? "text-green-400" : "text-red-400"}`}>
                        {change >= 0 ? "+" : ""}{change.toFixed(2)}%
                      </td>
                      <td className="p-3 text-right font-mono text-xs text-muted-foreground hidden md:table-cell">{fmt(coin.total_volume)}</td>
                      <td className="p-3 text-right font-mono text-xs text-muted-foreground hidden lg:table-cell">{fmt(coin.market_cap)}</td>
                      <td className="p-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => !isTracked && onAddToTracking?.(coin.id, coin.name, coin.symbol.toUpperCase())}
                          className={`h-7 w-7 p-0 ${isTracked ? "text-green-400" : "text-muted-foreground hover:text-primary"}`}
                          disabled={isTracked}
                        >
                          {isTracked ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
