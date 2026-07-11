import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, TrendingUp, TrendingDown, Target, Award, AlertTriangle, Lock, BarChart3 } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import { getLoginUrl } from "@/const";

const OUTCOME_COLORS = { WIN: "#4ade80", LOSS: "#f87171", NEUTRAL: "#facc15", PENDING: "#94a3b8" };

export default function AnalyticsTab() {
  const { isAuthenticated } = useAuth();
  const { data: metrics, isLoading } = trpc.analytics.liveMetrics.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 60000 });

  if (!isAuthenticated) {
    return (
      <div className="cyberpunk-card p-12 text-center space-y-4">
        <Lock className="h-12 w-12 mx-auto text-muted-foreground/30" />
        <p className="font-orbitron text-muted-foreground">Sign in to view analytics</p>
        <Button onClick={() => window.location.href = getLoginUrl()} className="cyberpunk-button">AUTHENTICATE</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 bg-primary/5 rounded-lg" />)}
        </div>
        <Skeleton className="h-64 bg-primary/5 rounded-lg" />
      </div>
    );
  }

  const winRate = metrics?.winRate ?? 0;
  const totalROI = metrics?.totalROI ?? 0;
  const bestTrade = metrics?.bestTrade ?? 0;
  const worstTrade = metrics?.worstTrade ?? 0;
  const totalSignals = metrics?.totalSignals ?? 0;
  const resolvedSignals = metrics?.resolvedSignals ?? 0;
  const pendingSignals = metrics?.pendingSignals ?? 0;

  const statCards = [
    { label: "Win Rate", value: `${winRate.toFixed(1)}%`, icon: Target, color: winRate >= 50 ? "text-green-400" : "text-red-400", sub: `${metrics?.winningSignals ?? 0}W / ${metrics?.losingSignals ?? 0}L` },
    { label: "Total ROI", value: `${totalROI >= 0 ? "+" : ""}${totalROI.toFixed(2)}%`, icon: TrendingUp, color: totalROI >= 0 ? "text-green-400" : "text-red-400", sub: `${resolvedSignals} resolved signals` },
    { label: "Best Trade", value: `+${bestTrade.toFixed(2)}%`, icon: Award, color: "text-green-400", sub: "All time best" },
    { label: "Worst Trade", value: `${worstTrade.toFixed(2)}%`, icon: AlertTriangle, color: "text-red-400", sub: "All time worst" },
  ];

  // Build chart data from recent signals
  const recentSignals = metrics?.recentSignals ?? [];
  const chartData = recentSignals.slice().reverse().map((s, i) => ({
    name: `${s.coinSymbol}`,
    pnl: parseFloat(s.profitLossPercent ?? "0"),
    confidence: s.confidenceScore,
    outcome: s.outcome,
  }));

  const outcomeBreakdown = [
    { name: "WIN", value: metrics?.winningSignals ?? 0, color: OUTCOME_COLORS.WIN },
    { name: "LOSS", value: metrics?.losingSignals ?? 0, color: OUTCOME_COLORS.LOSS },
    { name: "PENDING", value: pendingSignals, color: OUTCOME_COLORS.PENDING },
  ].filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-orbitron text-lg font-bold text-foreground">Analytics</h2>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">{totalSignals} total signals generated</p>
        </div>
        <Badge className="bg-primary/15 text-primary border-primary/30 font-mono text-xs">
          <BarChart3 className="h-3 w-3 mr-1" />
          LIVE
        </Badge>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map(card => (
          <div key={card.label} className="cyberpunk-card p-4">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs text-muted-foreground font-mono">{card.label}</p>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </div>
            <p className={`text-xl font-orbitron font-bold ${card.color}`}>{card.value}</p>
            <p className="text-xs text-muted-foreground font-mono mt-1">{card.sub}</p>
          </div>
        ))}
      </div>

      {totalSignals === 0 ? (
        <div className="cyberpunk-card p-12 text-center space-y-3">
          <PieChart className="h-12 w-12 mx-auto text-muted-foreground/30" />
          <p className="font-orbitron text-muted-foreground">No signal data yet</p>
          <p className="text-xs text-muted-foreground font-mono">Generate predictions in the Live Tracking tab to build your analytics history.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* P&L Chart */}
          {chartData.length > 0 && (
            <div className="cyberpunk-card p-4 space-y-3">
              <p className="font-orbitron text-sm font-bold text-foreground">Recent Signal P&L (%)</p>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.04 265)" />
                  <XAxis dataKey="name" tick={{ fill: "oklch(0.58 0.02 250)", fontSize: 10, fontFamily: "JetBrains Mono" }} />
                  <YAxis tick={{ fill: "oklch(0.58 0.02 250)", fontSize: 10, fontFamily: "JetBrains Mono" }} />
                  <Tooltip
                    contentStyle={{ background: "oklch(0.11 0.025 265)", border: "1px solid oklch(0.82 0.20 195 / 30%)", borderRadius: "0.5rem", fontFamily: "JetBrains Mono", fontSize: 12 }}
                    formatter={(value: number) => [`${value >= 0 ? "+" : ""}${value.toFixed(2)}%`, "P&L"]}
                  />
                  <Bar dataKey="pnl" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={index} fill={entry.pnl >= 0 ? OUTCOME_COLORS.WIN : OUTCOME_COLORS.LOSS} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Outcome Breakdown */}
          {outcomeBreakdown.length > 0 && (
            <div className="cyberpunk-card p-4 space-y-3">
              <p className="font-orbitron text-sm font-bold text-foreground">Signal Outcomes</p>
              <div className="space-y-3">
                {outcomeBreakdown.map(item => (
                  <div key={item.name} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span style={{ color: item.color }}>{item.name}</span>
                      <span className="text-muted-foreground">{item.value} ({totalSignals > 0 ? ((item.value / totalSignals) * 100).toFixed(1) : 0}%)</span>
                    </div>
                    <div className="h-2 bg-background/50 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${totalSignals > 0 ? (item.value / totalSignals) * 100 : 0}%`, background: item.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="bg-background/50 rounded p-3 text-center">
                  <p className="font-orbitron text-lg font-bold text-primary">{metrics?.profitFactor?.toFixed(2) ?? "0.00"}</p>
                  <p className="text-xs text-muted-foreground font-mono">Profit Factor</p>
                </div>
                <div className="bg-background/50 rounded p-3 text-center">
                  <p className="font-orbitron text-lg font-bold text-primary">{metrics?.averageReturn?.toFixed(2) ?? "0.00"}%</p>
                  <p className="text-xs text-muted-foreground font-mono">Avg Return</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Signal History Table */}
      {recentSignals.length > 0 && (
        <div className="cyberpunk-card overflow-hidden">
          <div className="p-4 border-b border-border/50">
            <p className="font-orbitron text-sm font-bold text-foreground">Recent Signals</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border/30">
                  {["COIN", "DIRECTION", "CONFIDENCE", "ENTRY", "TARGET", "OUTCOME", "TIME"].map(h => (
                    <th key={h} className="text-left p-3 text-muted-foreground font-mono font-normal">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentSignals.map(sig => (
                  <tr key={sig.id} className="border-b border-border/20 hover:bg-primary/5 transition-colors">
                    <td className="p-3 font-mono font-medium text-foreground">{sig.coinSymbol}</td>
                    <td className="p-3">
                      <span className={`font-mono font-bold ${sig.direction === "UP" ? "text-green-400" : "text-red-400"}`}>{sig.direction}</span>
                    </td>
                    <td className="p-3 font-mono text-primary">{sig.confidenceScore}%</td>
                    <td className="p-3 font-mono text-muted-foreground">${parseFloat(sig.entryPrice).toFixed(2)}</td>
                    <td className="p-3 font-mono text-muted-foreground">{sig.targetPrice ? `$${parseFloat(sig.targetPrice).toFixed(2)}` : "—"}</td>
                    <td className="p-3">
                      <Badge className="text-[10px] font-mono" style={{ background: `${OUTCOME_COLORS[sig.outcome]}20`, color: OUTCOME_COLORS[sig.outcome], border: `1px solid ${OUTCOME_COLORS[sig.outcome]}40` }}>
                        {sig.outcome}
                      </Badge>
                    </td>
                    <td className="p-3 font-mono text-muted-foreground">{new Date(sig.generatedAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
