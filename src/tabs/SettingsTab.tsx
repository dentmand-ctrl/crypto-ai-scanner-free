import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Settings, Bell, RefreshCw, Target, Shield, Save, Lock } from "lucide-react";
import { getLoginUrl } from "@/const";

interface SettingsTabProps {
  onRefreshIntervalChange?: (interval: number) => void;
}

export default function SettingsTab({ onRefreshIntervalChange }: SettingsTabProps) {
  const { isAuthenticated, user } = useAuth();
  const utils = trpc.useUtils();
  const { data: settings, isLoading } = trpc.settings.get.useQuery(undefined, { enabled: isAuthenticated });

  const [confidenceThreshold, setConfidenceThreshold] = useState(65);
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [alertSensitivity, setAlertSensitivity] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    if (settings) {
      setConfidenceThreshold(settings.confidenceThreshold ?? 65);
      setRefreshInterval(settings.refreshInterval ?? 30);
      setAlertSensitivity((settings.alertSensitivity as "LOW" | "MEDIUM" | "HIGH") ?? "MEDIUM");
      setNotificationsEnabled(settings.notificationsEnabled === 1);
    }
  }, [settings]);

  const updateMutation = trpc.settings.update.useMutation({
    onSuccess: () => {
      utils.settings.get.invalidate();
      toast.success("Settings saved");
      onRefreshIntervalChange?.(refreshInterval);
    },
    onError: err => toast.error("Failed to save settings", { description: err.message }),
  });

  const handleSave = () => {
    updateMutation.mutate({
      confidenceThreshold,
      refreshInterval,
      alertSensitivity,
      notificationsEnabled: notificationsEnabled ? 1 : 0,
    });
  };

  if (!isAuthenticated) {
    return (
      <div className="cyberpunk-card p-12 text-center space-y-4">
        <Lock className="h-12 w-12 mx-auto text-muted-foreground/30" />
        <p className="font-orbitron text-muted-foreground">Sign in to manage settings</p>
        <Button onClick={() => window.location.href = getLoginUrl()} className="cyberpunk-button">AUTHENTICATE</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="font-orbitron text-lg font-bold text-foreground">Settings</h2>
        <p className="text-xs text-muted-foreground font-mono mt-0.5">Configure your trading intelligence preferences</p>
      </div>

      {/* User Info */}
      <div className="cyberpunk-card p-4 flex items-center gap-4">
        <div className="w-10 h-10 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center">
          <Shield className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="font-mono font-medium text-foreground">{user?.name ?? "Anonymous"}</p>
          <p className="text-xs text-muted-foreground font-mono">{user?.email ?? user?.openId}</p>
        </div>
        <div className="ml-auto">
          <span className="text-xs font-mono bg-primary/15 text-primary px-2 py-1 rounded border border-primary/30">
            {user?.role?.toUpperCase() ?? "USER"}
          </span>
        </div>
      </div>

      {/* AI Confidence Threshold */}
      <div className="cyberpunk-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          <p className="font-orbitron text-sm font-bold text-foreground">AI Confidence Threshold</p>
        </div>
        <p className="text-xs text-muted-foreground font-mono">Only show predictions above this confidence level. Push notifications sent at 75%+.</p>
        <div className="space-y-3">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-muted-foreground">Min Confidence</span>
            <span className="text-primary font-bold">{confidenceThreshold}%</span>
          </div>
          <Slider
            value={[confidenceThreshold]}
            onValueChange={([v]) => setConfidenceThreshold(v ?? 65)}
            min={30} max={95} step={5}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>30% (More signals)</span>
            <span>95% (Fewer, higher quality)</span>
          </div>
        </div>
      </div>

      {/* Refresh Interval */}
      <div className="cyberpunk-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-primary" />
          <p className="font-orbitron text-sm font-bold text-foreground">Data Refresh Interval</p>
        </div>
        <p className="text-xs text-muted-foreground font-mono">How often to refresh market data. Lower = more API calls.</p>
        <div className="space-y-3">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-muted-foreground">Refresh every</span>
            <span className="text-primary font-bold">{refreshInterval}s</span>
          </div>
          <Slider
            value={[refreshInterval]}
            onValueChange={([v]) => setRefreshInterval(v ?? 30)}
            min={10} max={120} step={10}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>10s (Real-time)</span>
            <span>120s (Conservative)</span>
          </div>
        </div>
      </div>

      {/* Alert Sensitivity */}
      <div className="cyberpunk-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-primary" />
          <p className="font-orbitron text-sm font-bold text-foreground">Alert Sensitivity</p>
        </div>
        <p className="text-xs text-muted-foreground font-mono">Controls how aggressively the system generates alerts.</p>
        <div className="flex gap-2">
          {(["LOW", "MEDIUM", "HIGH"] as const).map(level => (
            <button
              key={level}
              onClick={() => setAlertSensitivity(level)}
              className={`flex-1 py-2 rounded border text-xs font-mono font-bold transition-all ${alertSensitivity === level
                ? level === "LOW" ? "border-green-500/60 bg-green-500/15 text-green-400"
                  : level === "MEDIUM" ? "border-yellow-500/60 bg-yellow-500/15 text-yellow-400"
                  : "border-red-500/60 bg-red-500/15 text-red-400"
                : "border-border/50 bg-background/50 text-muted-foreground hover:border-border"
              }`}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications */}
      <div className="cyberpunk-card p-5">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <p className="font-orbitron text-sm font-bold text-foreground">Push Notifications</p>
            </div>
            <p className="text-xs text-muted-foreground font-mono">Receive owner notifications for high-confidence signals (≥75%)</p>
          </div>
          <Switch
            checked={notificationsEnabled}
            onCheckedChange={setNotificationsEnabled}
          />
        </div>
      </div>

      {/* Save */}
      <Button
        onClick={handleSave}
        disabled={updateMutation.isPending}
        className="cyberpunk-button w-full"
      >
        {updateMutation.isPending ? (
          <><RefreshCw className="h-4 w-4 mr-2 animate-spin" />SAVING...</>
        ) : (
          <><Save className="h-4 w-4 mr-2" />SAVE SETTINGS</>
        )}
      </Button>
    </div>
  );
}
