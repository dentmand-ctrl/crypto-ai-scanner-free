import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  TrendingUp, TrendingDown, Zap, Plus, X, RefreshCw, Brain, AlertTriangle,
  Target, Shield, Activity
} from "lucide-react";

interface TrackedCoin {
  coinId: string;
  coinName: string;
  coinSymbol: string;
}

interface LiveTrackingTabProps {
  refreshInterval: number;
  trackedCoins: TrackedCoin[];
  onRemoveFromTracking: (coinId: string) => void;
  onAddToTracking: (coinId: string, coinName: string, coinSymbol: string) => void;
}

function fmtPrice(n: number) {
  if (n >= 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(8)}`;
}

function CoinCard({ coin, refreshInterval }: { coin: TrackedCoin; refreshInterval: number }) {
  const { isAuthenticated } = useAuth();
  const [isGenerating, setIsGenerating] = useState(false);
  const [prediction, setPrediction] = useState<null | {
    direction: "UP" | "DOWN"; confidenceScore: number; riskLevel: string;
    suggestedEntryPrice: number; targetPrice: number; stopLoss: number;
    reasoning: string; keySignals: string[];
    indicators?: { rsi: number; trend: string; macdCrossover: string; rsiSignal: string; volumeSpike: boolean };
  }>(null);

  const { data: details, isLoading } = trpc.market.coinDetails.useQuery(
    { coinId: coin.coinId },
    { refetchInterval: refreshInterval * 1000 }
  );

  const generateMutation = trpc.predictions.generate.useMutation({
    onSuccess: (data) => {
      setPrediction(data);
      if (data.confidenceScore >= 75) {
        toast.success(`🔥 High confidence signal: ${coin.coinSymbol} ${data.direction}`, {
          description: `${data.confidenceScore}% confidence — notification sent`,
        });
      }
      setIsGenerating(false);
    },
    onError: (err) => {
      toast.error("Failed to generate prediction", { description: err.message });
      setIsGenerating(false);
    },
  });

  const handleGeneratePrediction = () => {
    if (!details || !isAuthenticated) return;
    setIsGenerating(true);
    generateMutation.mutate({
      coinId: coin.coinId, coinSymbol: coin.coinSymbol, coinName: coin.coinName,
      currentPrice: details.current_price, priceChange24h: details.price_change_percentage_24h ?? 0,
      volume: details.total_volume ?? 0, marketCap: details.market_cap ?? 0, timeframe: "15m",
    });
  };

  const change = details?.price_change_percentage_24h ?? 0;
  const riskColors = { LOW: "text-green-400", MEDIUM: "text-yellow-400", HIGH: "text-red-400" };

  return (
    <div className="cyberpunk-card p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {details?.image && <img src={details.image} alt={coin.coinSymbol} className="w-8 h-8 rounded-full" />}
          <div>
            <p className="font-orbitron font-bold text-foreground">{coin.coinName}</p>
            <p className="text-xs text-muted-foreground uppercase font-mono">{coin.coinSymbol}</p>
          </div>
        </div>
        {isLoading ? (
          <Skeleton className="h-8 w-24 bg-primary/5" />
        ) : (
          <div className="text-right">
            <p className="font-mono font-bold text-lg text-foreground">{details ? fmtPrice(details.current_price) : "—"}</p>
            <p className={`text-xs font-mono ${change >= 0 ? "text-green-400" : "text-red-400"}`}>
              {change >= 0 ? "+" : ""}{change.toFixed(2)}%
            </p>
          </div>
        )}
      </div>

      {/* Stats */}
      {details && (
        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            ["24H HIGH", `$${details.high_24h?.toFixed(2) ?? "—"}`],
            ["24H LOW", `$${details.low_24h?.toFixed(2) ?? "—"}`],
            ["RANK", `#${details.market_cap_rank ?? "—"}`],
          ].map(([label, value]) => (
            <div key={label} className="bg-background/50 rounded p-2">
              <p className="text-[10px] text-muted-foreground font-mono">{label}</p>
              <p className="text-xs font-mono font-medium text-foreground mt-0.5">{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* AI Prediction */}
      {prediction && (
        <div className={`rounded border p-3 space-y-2 ${prediction.direction === "UP" ? "border-green-500/30 bg-green-500/5" : "border-red-500/30 bg-red-500/5"}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {prediction.direction === "UP"
                ? <TrendingUp className="h-4 w-4 text-green-400" />
                : <TrendingDown className="h-4 w-4 text-red-400" />}
              <span className={`font-orbitron text-sm font-bold ${prediction.direction === "UP" ? "text-green-400" : "text-red-400"}`}>
                {prediction.direction}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-xs font-mono ${riskColors[prediction.riskLevel as keyof typeof riskColors] ?? "text-yellow-400"}`}>
                {prediction.riskLevel} RISK
              </span>
              <Badge className={`text-xs font-mono ${prediction.confidenceScore >= 75 ? "bg-green-500/20 text-green-400 border-green-500/30" : "bg-primary/20 text-primary border-primary/30"}`}>
                {prediction.confidenceScore}%
              </Badge>
            </div>
          </div>
          <Progress value={prediction.confidenceScore} className="h-1.5 bg-background/50" />
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div>
              <p className="text-muted-foreground font-mono">ENTRY</p>
              <p className="font-mono text-foreground">{fmtPrice(prediction.suggestedEntryPrice)}</p>
            </div>
            <div>
              <p className="text-muted-foreground font-mono">TARGET</p>
              <p className="font-mono text-green-400">{fmtPrice(prediction.targetPrice)}</p>
            </div>
            <div>
              <p className="text-muted-foreground font-mono">STOP</p>
              <p className="font-mono text-red-400">{fmtPrice(prediction.stopLoss)}</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground font-mono leading-relaxed">{prediction.reasoning}</p>
          {prediction.keySignals?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {prediction.keySignals.map((sig, i) => (
                <span key={i} className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded font-mono">{sig}</span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Action */}
      {isAuthenticated && (
        <Button
          onClick={handleGeneratePrediction}
          disabled={isGenerating || !details}
          className="cyberpunk-button w-full text-xs"
        >
          {isGenerating ? (
            <><RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />ANALYZING...</>
          ) : (
            <><Brain className="h-3.5 w-3.5 mr-2" />GENERATE AI PREDICTION</>
          )}
        </Button>
      )}
    </div>
  );
}

export default function LiveTrackingTab({ refreshInterval, trackedCoins, onRemoveFromTracking, onAddToTracking }: LiveTrackingTabProps) {
  const DEFAULT_COINS = ["bitcoin", "ethereum", "solana"];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-orbitron text-lg font-bold text-foreground">Live Tracking</h2>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">Real-time data + AI predictions</p>
        </div>
        <Badge className="bg-green-500/15 text-green-400 border-green-500/30 font-mono text-xs">
          <Activity className="h-3 w-3 mr-1" />
          LIVE
        </Badge>
      </div>

      {trackedCoins.length === 0 ? (
        <div className="cyberpunk-card p-12 text-center space-y-3">
          <Zap className="h-12 w-12 mx-auto text-muted-foreground/30" />
          <p className="font-orbitron text-muted-foreground">No coins tracked</p>
          <p className="text-xs text-muted-foreground font-mono">Add coins from the Market Scan tab</p>
          <Button
            variant="ghost"
            size="sm"
            className="text-primary text-xs font-mono"
            onClick={() => DEFAULT_COINS.forEach(id => onAddToTracking(id, id.charAt(0).toUpperCase() + id.slice(1), id.slice(0, 3).toUpperCase()))}
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add default coins
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {trackedCoins.map(coin => (
            <div key={coin.coinId} className="relative group">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRemoveFromTracking(coin.coinId)}
                className="absolute top-2 right-2 z-10 h-6 w-6 p-0 text-muted-foreground hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
              <CoinCard coin={coin} refreshInterval={refreshInterval} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
