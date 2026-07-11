import { trpc } from "@/lib/trpc";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, TrendingUp, TrendingDown, Minus, BarChart3 } from "lucide-react";

function fmtPrice(n: number) {
  if (n >= 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(8)}`;
}

function fmtB(n: number) {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  return `$${n.toLocaleString()}`;
}

function FearGreedGauge({ value, label }: { value: number; label: string }) {
  const angle = (value / 100) * 180 - 90;
  const color = value >= 75 ? "#4ade80" : value >= 55 ? "#a3e635" : value >= 45 ? "#facc15" : value >= 25 ? "#fb923c" : "#f87171";

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-48 h-24 overflow-hidden">
        {/* Gauge arc */}
        <svg viewBox="0 0 200 100" className="w-full h-full">
          {/* Background arc */}
          <path d="M 10 100 A 90 90 0 0 1 190 100" fill="none" stroke="oklch(0.22 0.04 265)" strokeWidth="16" strokeLinecap="round" />
          {/* Colored arc */}
          <path
            d="M 10 100 A 90 90 0 0 1 190 100"
            fill="none"
            stroke={color}
            strokeWidth="16"
            strokeLinecap="round"
            strokeDasharray={`${(value / 100) * 283} 283`}
            style={{ filter: `drop-shadow(0 0 8px ${color}80)` }}
          />
          {/* Needle */}
          <g transform={`translate(100, 100) rotate(${angle})`}>
            <line x1="0" y1="0" x2="0" y2="-70" stroke={color} strokeWidth="3" strokeLinecap="round" />
            <circle cx="0" cy="0" r="5" fill={color} />
          </g>
        </svg>
      </div>
      <div className="text-center">
        <p className="font-orbitron text-4xl font-bold" style={{ color }}>{value}</p>
        <p className="font-mono text-sm mt-1" style={{ color }}>{label}</p>
      </div>
    </div>
  );
}

export default function SentimentTab() {
  const { data: fearGreed, isLoading: fgLoading } = trpc.market.fearGreed.useQuery(undefined, { refetchInterval: 300000 });
  const { data: coins, isLoading: coinsLoading } = trpc.market.topCoins.useQuery({ limit: 50 }, { refetchInterval: 60000 });

  const gainers = (coins ?? []).filter(c => (c.price_change_percentage_24h ?? 0) > 0);
  const losers = (coins ?? []).filter(c => (c.price_change_percentage_24h ?? 0) < 0);
  const neutral = (coins ?? []).filter(c => (c.price_change_percentage_24h ?? 0) === 0);
  const totalCoins = (coins ?? []).length;
  const gainersRatio = totalCoins > 0 ? (gainers.length / totalCoins) * 100 : 0;

  const topGainers = [...(coins ?? [])].sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0)).slice(0, 5);
  const topLosers = [...(coins ?? [])].sort((a, b) => (a.price_change_percentage_24h ?? 0) - (b.price_change_percentage_24h ?? 0)).slice(0, 5);
  const topVolume = [...(coins ?? [])].sort((a, b) => (b.total_volume ?? 0) - (a.total_volume ?? 0)).slice(0, 5);

  const overallSentiment = gainersRatio > 60 ? "BULLISH" : gainersRatio < 40 ? "BEARISH" : "NEUTRAL";
  const sentimentColor = overallSentiment === "BULLISH" ? "text-green-400" : overallSentiment === "BEARISH" ? "text-red-400" : "text-yellow-400";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-orbitron text-lg font-bold text-foreground">Market Sentiment</h2>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">Real-time market mood analysis</p>
        </div>
        <div className={`flex items-center gap-2 font-orbitron text-sm font-bold ${sentimentColor}`}>
          {overallSentiment === "BULLISH" ? <TrendingUp className="h-4 w-4" /> : overallSentiment === "BEARISH" ? <TrendingDown className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
          {overallSentiment}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Fear & Greed */}
        <div className="cyberpunk-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <p className="font-orbitron text-sm font-bold text-foreground">Fear & Greed Index</p>
          </div>
          {fgLoading ? (
            <Skeleton className="h-40 bg-primary/5 rounded" />
          ) : fearGreed ? (
            <FearGreedGauge value={fearGreed.value} label={fearGreed.valueClassification} />
          ) : (
            <p className="text-muted-foreground text-sm font-mono text-center py-8">Data unavailable</p>
          )}
          <div className="grid grid-cols-5 gap-1 text-center text-[10px] font-mono">
            {[["0-25", "Extreme\nFear", "#f87171"], ["25-45", "Fear", "#fb923c"], ["45-55", "Neutral", "#facc15"], ["55-75", "Greed", "#a3e635"], ["75-100", "Extreme\nGreed", "#4ade80"]].map(([range, label, color]) => (
              <div key={range} className="space-y-0.5">
                <div className="h-1.5 rounded-full" style={{ background: color }} />
                <p className="text-muted-foreground leading-tight whitespace-pre-line">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Market Breadth */}
        <div className="cyberpunk-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            <p className="font-orbitron text-sm font-bold text-foreground">Market Breadth</p>
          </div>
          {coinsLoading ? (
            <Skeleton className="h-40 bg-primary/5 rounded" />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-sm">
                <div className="flex-1 bg-background/50 rounded-full overflow-hidden h-4 flex">
                  <div className="bg-green-500 h-full transition-all" style={{ width: `${gainersRatio}%` }} />
                  <div className="bg-red-500 h-full transition-all" style={{ width: `${(losers.length / totalCoins) * 100}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-green-500/10 border border-green-500/20 rounded p-3">
                  <p className="font-orbitron text-2xl font-bold text-green-400">{gainers.length}</p>
                  <p className="text-xs text-muted-foreground font-mono">GAINERS</p>
                </div>
                <div className="bg-background/50 border border-border/50 rounded p-3">
                  <p className="font-orbitron text-2xl font-bold text-muted-foreground">{neutral.length}</p>
                  <p className="text-xs text-muted-foreground font-mono">NEUTRAL</p>
                </div>
                <div className="bg-red-500/10 border border-red-500/20 rounded p-3">
                  <p className="font-orbitron text-2xl font-bold text-red-400">{losers.length}</p>
                  <p className="text-xs text-muted-foreground font-mono">LOSERS</p>
                </div>
              </div>
              <p className="text-center text-xs font-mono text-muted-foreground">
                {gainersRatio.toFixed(1)}% of top {totalCoins} coins advancing
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Top Movers */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { title: "Top Gainers", coins: topGainers, color: "text-green-400", sign: "+" },
          { title: "Top Losers", coins: topLosers, color: "text-red-400", sign: "" },
          { title: "Top Volume", coins: topVolume, color: "text-primary", isVolume: true },
        ].map(({ title, coins: list, color, sign, isVolume }) => (
          <div key={title} className="cyberpunk-card p-4 space-y-3">
            <p className="font-orbitron text-sm font-bold text-foreground">{title}</p>
            {coinsLoading
              ? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 bg-primary/5 rounded" />)
              : list.map(coin => (
                <div key={coin.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {coin.image && <img src={coin.image} alt={coin.symbol} className="w-5 h-5 rounded-full" />}
                    <span className="text-xs font-mono text-foreground">{coin.symbol.toUpperCase()}</span>
                  </div>
                  <span className={`text-xs font-mono font-medium ${color}`}>
                    {isVolume
                      ? fmtB(coin.total_volume ?? 0)
                      : `${sign}${(coin.price_change_percentage_24h ?? 0).toFixed(2)}%`}
                  </span>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
