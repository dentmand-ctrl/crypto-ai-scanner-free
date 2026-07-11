import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Bell, BellOff, Check, CheckCheck, AlertTriangle, TrendingUp, TrendingDown, Zap } from "lucide-react";
import { getLoginUrl } from "@/const";

const ALERT_TYPE_CONFIG = {
  PRICE_ABOVE: { icon: TrendingUp, label: "Price Above", color: "text-green-400", bg: "bg-green-500/10 border-green-500/30" },
  PRICE_BELOW: { icon: TrendingDown, label: "Price Below", color: "text-red-400", bg: "bg-red-500/10 border-red-500/30" },
  PREDICTION_HIGH_CONFIDENCE: { icon: Zap, label: "High Confidence Signal", color: "text-primary", bg: "bg-primary/10 border-primary/30" },
};

function fmtPrice(n: number) {
  if (n >= 1000) return `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  if (n >= 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(8)}`;
}

export default function AlertsTab() {
  const { isAuthenticated } = useAuth();
  const utils = trpc.useUtils();
  const { data: alerts, isLoading } = trpc.alerts.list.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: 15000 });

  const dismissMutation = trpc.alerts.dismiss.useMutation({
    onSuccess: () => { utils.alerts.list.invalidate(); },
    onError: err => toast.error("Failed to dismiss", { description: err.message }),
  });

  const dismissAllMutation = trpc.alerts.dismissAll.useMutation({
    onSuccess: () => { utils.alerts.list.invalidate(); toast.success("All alerts dismissed"); },
    onError: err => toast.error("Failed to dismiss all", { description: err.message }),
  });

  const activeAlerts = (alerts ?? []).filter(a => !a.dismissed);
  const dismissedAlerts = (alerts ?? []).filter(a => a.dismissed);

  if (!isAuthenticated) {
    return (
      <div className="cyberpunk-card p-12 text-center space-y-4">
        <Bell className="h-12 w-12 mx-auto text-muted-foreground/30" />
        <p className="font-orbitron text-muted-foreground">Sign in to view alerts</p>
        <Button onClick={() => window.location.href = getLoginUrl()} className="cyberpunk-button">AUTHENTICATE</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-orbitron text-lg font-bold text-foreground">Alerts</h2>
          <p className="text-xs text-muted-foreground font-mono mt-0.5">
            {activeAlerts.length} active · {dismissedAlerts.length} dismissed
          </p>
        </div>
        {activeAlerts.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dismissAllMutation.mutate()}
            className="text-xs font-mono text-muted-foreground hover:text-foreground"
          >
            <CheckCheck className="h-3.5 w-3.5 mr-1.5" />
            Dismiss All
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full bg-primary/5 rounded-lg" />
          ))}
        </div>
      ) : alerts?.length === 0 ? (
        <div className="cyberpunk-card p-12 text-center space-y-3">
          <BellOff className="h-12 w-12 mx-auto text-muted-foreground/30" />
          <p className="font-orbitron text-muted-foreground">No alerts yet</p>
          <p className="text-xs text-muted-foreground font-mono">
            Alerts are triggered automatically when AI predictions exceed 75% confidence or price thresholds are hit.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Active Alerts */}
          {activeAlerts.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Active</p>
              {activeAlerts.map(alert => {
                const config = ALERT_TYPE_CONFIG[alert.alertType] ?? ALERT_TYPE_CONFIG.PREDICTION_HIGH_CONFIDENCE;
                const Icon = config.icon;
                return (
                  <div key={alert.id} className={`cyberpunk-card border p-4 flex items-center justify-between gap-4 ${config.bg} animate-pulse-glow`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-background/50`}>
                        <Icon className={`h-4 w-4 ${config.color}`} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-mono font-medium text-foreground text-sm">{alert.coinName}</p>
                          <Badge className="text-[10px] font-mono bg-background/50 text-muted-foreground border-border/50">
                            {alert.coinSymbol}
                          </Badge>
                        </div>
                        <p className={`text-xs font-mono ${config.color}`}>{config.label}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          Trigger: {fmtPrice(parseFloat(alert.triggerPrice))} · {new Date(alert.triggeredAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => dismissMutation.mutate({ alertId: alert.id })}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-green-400 shrink-0"
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Dismissed Alerts */}
          {dismissedAlerts.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Dismissed</p>
              {dismissedAlerts.slice(0, 10).map(alert => {
                const config = ALERT_TYPE_CONFIG[alert.alertType] ?? ALERT_TYPE_CONFIG.PREDICTION_HIGH_CONFIDENCE;
                const Icon = config.icon;
                return (
                  <div key={alert.id} className="cyberpunk-card p-4 flex items-center gap-3 opacity-50">
                    <Icon className={`h-4 w-4 ${config.color} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <p className="font-mono text-sm text-foreground truncate">{alert.coinName} — {config.label}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {fmtPrice(parseFloat(alert.triggerPrice))} · {new Date(alert.triggeredAt).toLocaleString()}
                      </p>
                    </div>
                    <Check className="h-4 w-4 text-green-400 shrink-0" />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
