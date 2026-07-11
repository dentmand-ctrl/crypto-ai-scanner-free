import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Lightbulb, Brain, TrendingUp, TrendingDown, RefreshCw, Target, Shield, Zap, Lock, Activity, BarChart2, Layers, AlertTriangle } from "lucide-react";
import { getLoginUrl } from "@/const";

function fmtPrice(n: number) {
  if (n >= 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(8)}`;
}

const RISK_COLORS = { LOW: "text-green-400 border-green-500/30 bg-green-500/10", MEDIUM: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10", HIGH: "text-red-400 border-red-500/30 bg-red-500/10" };
const TIMEFRAME_LABELS = { "15m": "15 Minutes", "1h": "1 Hour", "4h": "4 Hours", "1d": "1 Day" };

interface PredictionData {
  direction: "UP" | "DOWN";
  confidenceScore: number;
  riskLevel: string;
  suggestedEntryPrice: number;
  targetPrice: number;
  stopLoss: number;
  reasoning: string;
  keySignals: string[];
  ensembleScore?: number;
  marketRegime?: string;
  confluenceScore?: number;
  riskRewardRatio?: number;
}

interface MultiPrediction {
  "15m": PredictionData;
  "1h": PredictionData;
  "4h": PredictionData;
  "1d": PredictionData;
}

const REGIME_COLORS: Record<string, string> = {
  trending_up: "text-green-400",
  trending_down: "text-red-400",
  ranging: "text-yellow-400",
  volatile: "text-orange-400",
};

function PredictionCard({ timeframe, pred }: { timeframe: string; pred: PredictionData }) {
  const riskClass = RISK_COLORS[pred.riskLevel as keyof typeof RISK_COLORS] ?? RISK_COLORS.MEDIUM;
  const isUp = pred.direction === "UP";
  const isHighConf = pred.confidenceScore >= 75;
  const rr = pred.riskRewardRatio ?? (Math.abs(pred.targetPrice - pred.suggestedEntryPrice) / Math.max(0.001, Math.abs(pred.suggestedEntryPrice - pred.stopLoss)));
  const regimeColor = REGIME_COLORS[pred.marketRegime ?? "ranging"] ?? "text-yellow-400";

  return (
    <div className={`cyberpunk-card p-4 space-y-3 border transition-all duration-300 ${isUp ? "border-green-500/20 hover:border-green-500/40" : "border-red-500/20 hover:border-red-500/40"} ${isHighConf ? "ring-1 ring-yellow-400/30" : ""}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-orbitron text-xs font-bold text-muted-foreground">{TIMEFRAME_LABELS[timeframe as keyof typeof TIMEFRAME_LABELS] ?? timeframe}</span>
          {pred.marketRegime && (
            <span className={`text-[10px] font-mono ${regimeColor}`}>
              {pred.marketRegime.replace("_", " ").toUpperCase()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {isHighConf && <Zap className="h-3.5 w-3.5 text-yellow-400 animate-pulse" />}
          <Badge className={`text-[10px] font-mono border ${riskClass}`}>{pred.riskLevel}</Badge>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {isUp ? <TrendingUp className="h-5 w-5 text-green-400" /> : <TrendingDown className="h-5 w-5 text-red-400" />}
          <span className={`font-orbitron text-xl font-bold ${isUp ? "text-green-400" : "text-red-400"}`}>{pred.direction}</span>
        </div>
        <div className="text-right">
          <p className="font-orbitron text-2xl font-bold text-primary">{pred.confidenceScore}%</p>
          <p className="text-[10px] text-muted-foreground font-mono">CONFIDENCE</p>
        </div>
      </div>

      <Progress value={pred.confidenceScore} className="h-1.5 bg-background/50" />

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="bg-background/50 rounded p-2 border border-white/5">
          <p className="text-muted-foreground font-mono">ENTRY</p>
          <p className="font-mono text-foreground font-medium">{fmtPrice(pred.suggestedEntryPrice)}</p>
        </div>
        <div className="bg-green-500/10 rounded p-2 border border-green-500/20">
          <p className="text-muted-foreground font-mono">TARGET</p>
          <p className="font-mono text-green-400 font-medium">{fmtPrice(pred.targetPrice)}</p>
        </div>
        <div className="bg-red-500/10 rounded p-2 border border-red-500/20">
          <p className="text-muted-foreground font-mono">STOP</p>
          <p className="font-mono text-red-400 font-medium">{fmtPrice(pred.stopLoss)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-muted-foreground font-mono">
          <Target className="h-3.5 w-3.5" />
          <span>Risk/Reward:</span>
          <span className={`font-bold ${rr >= 2 ? "text-green-400" : rr >= 1.5 ? "text-yellow-400" : "text-red-400"}`}>
            {rr.toFixed(2)}:1
          </span>
        </div>
        {pred.confluenceScore !== undefined && (
          <div className="text-muted-foreground font-mono">
            Confluence: <span className="text-primary font-bold">{pred.confluenceScore.toFixed(0)}%</span>
          </div>
        )}
      </div>

      {pred.ensembleScore !== undefined && (
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
            <span>BEAR</span>
            <span className="font-bold" style={{ color: pred.ensembleScore > 20 ? "#22c55e" : pred.ensembleScore < -20 ? "#ef4444" : "#eab308" }}>
              ENSEMBLE: {pred.ensembleScore > 0 ? "+" : ""}{pred.ensembleScore?.toFixed(0)}
            </span>
            <span>BULL</span>
          </div>
          <div className="relative h-2 bg-background/50 rounded-full overflow-hidden">
            <div className="absolute inset-y-0 left-1/2 w-px bg-white/20" />
            <div
              className="absolute inset-y-0 rounded-full transition-all duration-500"
              style={{
                left: pred.ensembleScore >= 0 ? "50%" : `${((pred.ensembleScore + 100) / 2)}%`,
                width: `${Math.abs(pred.ensembleScore) / 2}%`,
                background: pred.ensembleScore > 20 ? "#22c55e" : pred.ensembleScore < -20 ? "#ef4444" : "#eab308",
                boxShadow: `0 0 6px ${pred.ensembleScore > 20 ? "#22c55e" : pred.ensembleScore < -20 ? "#ef4444" : "#eab308"}`,
              }}
            />
          </div>
        </div>
      )}

      <p className="text-xs text-muted-foreground font-mono leading-relaxed border-t border-white/5 pt-2">{pred.reasoning}</p>

      {pred.keySignals?.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {pred.keySignals.map((sig, i) => (
            <span key={i} className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded font-mono">{sig}</span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RecommendationsTab() {
  const { isAuthenticated } = useAuth();
  const [selectedCoin, setSelectedCoin] = useState<{ id: string; name: string; symbol: string } | null>(null);
  const [predictions, setPredictions] = useState<MultiPrediction | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [search, setSearch] = useState("");

  const { data: topCoins } = trpc.market.topCoins.useQuery({ limit: 50 });
  const predictMutation = trpc.predictions.predictMultiTimeframe.useMutation({
    onSuccess: (data) => {
      setPredictions(data as MultiPrediction);
      setIsGenerating(false);
      const p15m = data["15m"];
      if (p15m && p15m.confidenceScore >= 75) {
        toast.success(`🔥 High confidence signal detected!`, {
          description: `${selectedCoin?.symbol} ${p15m.direction} — ${p15m.confidenceScore}% confidence`,
        });
      }
    },
    onError: (err) => {
      toast.error("Failed to generate predictions", { description: err.message });
      setIsGenerating(false);
    },
  });

  const handleGenerate = () => {
    if (!selectedCoin || !isAuthenticated) return;
    const coin = (topCoins ?? []).find(c => c.id === selectedCoin.id);
    if (!coin) return;
    setIsGenerating(true);
    setPredictions(null);
    predictMutation.mutate({
      coinId: coin.id, coinSymbol: coin.symbol.toUpperCase(), coinName: coin.name,
      currentPrice: coin.current_price, priceChange24h: coin.price_change_percentage_24h ?? 0,
      volume: coin.total_volume ?? 0, marketCap: coin.market_cap ?? 0,
    });
  };

  const filteredCoins = (topCoins ?? []).filter(c =>
    !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.symbol.toLowerCase().includes(search.toLowerCase())
  ).slice(0, 20);

  if (!isAuthenticated) {
    return (
      <div className="cyberpunk-card p-12 text-center space-y-4">
        <Lock className="h-12 w-12 mx-auto text-muted-foreground/30" />
        <p className="font-orbitron text-muted-foreground">Sign in to get AI recommendations</p>
        <Button onClick={() => window.location.href = getLoginUrl()} className="cyberpunk-button">AUTHENTICATE</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-orbitron text-lg font-bold text-foreground">AI Recommendations</h2>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">Multi-timeframe AI trading signals</p>
        </div>
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary neon-text" />
          <span className="font-orbitron text-xs text-primary">GPT-4o MINI</span>
        </div>
      </div>

      {/* Coin Selector */}
      <div className="cyberpunk-card p-4 space-y-3">
        <p className="font-orbitron text-sm font-bold text-foreground">Select Coin for Analysis</p>
        <div className="relative">
          <input
            className="cyberpunk-input"
            placeholder="Search coin..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-48 overflow-y-auto">
          {filteredCoins.map(coin => (
            <button
              key={coin.id}
              onClick={() => { setSelectedCoin({ id: coin.id, name: coin.name, symbol: coin.symbol.toUpperCase() }); setSearch(""); setPredictions(null); }}
              className={`flex items-center gap-2 p-2 rounded border text-xs font-mono transition-all ${selectedCoin?.id === coin.id ? "border-primary/60 bg-primary/15 text-primary" : "border-border/50 bg-background/50 text-muted-foreground hover:border-primary/30 hover:text-foreground"}`}
            >
              {coin.image && <img src={coin.image} alt={coin.symbol} className="w-5 h-5 rounded-full shrink-0" />}
              <span className="truncate">{coin.symbol.toUpperCase()}</span>
            </button>
          ))}
        </div>

        {selectedCoin && (
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              <span className="font-mono text-sm text-foreground">
                {selectedCoin.name} ({selectedCoin.symbol})
              </span>
            </div>
            <Button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="cyberpunk-button text-xs"
            >
              {isGenerating ? (
                <><RefreshCw className="h-3.5 w-3.5 mr-2 animate-spin" />ANALYZING...</>
              ) : (
                <><Brain className="h-3.5 w-3.5 mr-2" />GENERATE SIGNALS</>
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Loading */}
      {isGenerating && (
        <div className="cyberpunk-card p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full border-2 border-primary animate-spin border-t-transparent neon-glow" />
          <p className="font-orbitron text-primary text-sm">AI analyzing {selectedCoin?.name}...</p>
          <p className="text-xs text-muted-foreground font-mono">Calculating RSI, MACD, Bollinger Bands, and generating multi-timeframe predictions</p>
        </div>
      )}

      {/* Predictions Grid */}
      {predictions && !isGenerating && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-yellow-400" />
            <p className="font-orbitron text-sm font-bold text-foreground">
              {selectedCoin?.name} — Multi-Timeframe Analysis
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(["15m", "1h", "4h", "1d"] as const).map(tf => (
              <PredictionCard key={tf} timeframe={tf} pred={predictions[tf]} />
            ))}
          </div>
        </div>
      )}

      {!selectedCoin && !isGenerating && !predictions && (
        <div className="cyberpunk-card p-12 text-center space-y-3">
          <Brain className="h-12 w-12 mx-auto text-muted-foreground/30" />
          <p className="font-orbitron text-muted-foreground">Select a coin to generate AI signals</p>
          <p className="text-xs text-muted-foreground font-mono">
            The AI will analyze technical indicators and generate predictions for 15m, 1h, 4h, and 1d timeframes.
          </p>
        </div>
      )}
    </div>
  );
}
