import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart3, Zap, Eye, Bell, TrendingUp, Activity, PieChart, Lightbulb, Settings,
  LogOut, Wifi, WifiOff, RefreshCw, Shield
} from 'lucide-react';
import MarketScanTab from './tabs/MarketScanTab';
import LiveTrackingTab from './tabs/LiveTrackingTab';
import WatchlistTab from './tabs/WatchlistTab';
import AlertsTab from './tabs/AlertsTab';
import PortfolioTab from './tabs/PortfolioTab';
import SentimentTab from './tabs/SentimentTab';
import AnalyticsTab from './tabs/AnalyticsTab';
import RecommendationsTab from './tabs/RecommendationsTab';
import SettingsTab from './tabs/SettingsTab';

export default function Dashboard({ user }) {
  const [activeTab, setActiveTab] = useState('market');
  const [trackedCoins, setTrackedCoins] = useState([
    { coinId: 'bitcoin', coinName: 'Bitcoin', coinSymbol: 'BTC' },
    { coinId: 'ethereum', coinName: 'Ethereum', coinSymbol: 'ETH' },
    { coinId: 'solana', coinName: 'Solana', coinSymbol: 'SOL' },
  ]);
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [lastUpdate, setLastUpdate] = useState(new Date());
  const [isOnline, setIsOnline] = useState(true);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const interval = setInterval(() => setLastUpdate(new Date()), refreshInterval * 1000);
    return () => clearInterval(interval);
  }, [refreshInterval]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleAddCoin = (coin) => {
    if (!trackedCoins.find(c => c.coinId === coin.coinId)) {
      setTrackedCoins([...trackedCoins, coin]);
    }
  };

  const handleRemoveCoin = (coinId) => {
    setTrackedCoins(trackedCoins.filter(c => c.coinId !== coinId));
  };

  const handleCreateAlert = (alert) => {
    setAlerts([...alerts, { ...alert, id: Date.now() }]);
  };

  const handleDeleteAlert = (alertId) => {
    setAlerts(alerts.filter(a => a.id !== alertId));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-cyan-500/20">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
              🚀 Crypto AI Scanner
            </div>
            <Badge
              variant="outline"
              className={`${
                isOnline
                  ? 'bg-green-500/20 text-green-400 border-green-500/50'
                  : 'bg-red-500/20 text-red-400 border-red-500/50'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="w-3 h-3 mr-1" /> Online
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 mr-1" /> Offline
                </>
              )}
            </Badge>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm text-slate-400">
              Last update: {lastUpdate.toLocaleTimeString()}
            </div>
            <div className="text-sm text-slate-400">
              {user?.name || 'Trader'}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="p-2 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-cyan-400"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-9 bg-slate-800/50 border border-cyan-500/20 p-1 mb-8">
            <TabsTrigger value="market" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Market Scan</span>
            </TabsTrigger>
            <TabsTrigger value="tracking" className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              <span className="hidden sm:inline">Live Track</span>
            </TabsTrigger>
            <TabsTrigger value="watchlist" className="flex items-center gap-2">
              <Zap className="w-4 h-4" />
              <span className="hidden sm:inline">Watchlist</span>
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              <span className="hidden sm:inline">Alerts</span>
            </TabsTrigger>
            <TabsTrigger value="portfolio" className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              <span className="hidden sm:inline">Portfolio</span>
            </TabsTrigger>
            <TabsTrigger value="sentiment" className="flex items-center gap-2">
              <Activity className="w-4 h-4" />
              <span className="hidden sm:inline">Sentiment</span>
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <PieChart className="w-4 h-4" />
              <span className="hidden sm:inline">Analytics</span>
            </TabsTrigger>
            <TabsTrigger value="recommendations" className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4" />
              <span className="hidden sm:inline">AI Signals</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="market" className="space-y-6">
            <MarketScanTab />
          </TabsContent>

          <TabsContent value="tracking" className="space-y-6">
            <LiveTrackingTab trackedCoins={trackedCoins} />
          </TabsContent>

          <TabsContent value="watchlist" className="space-y-6">
            <WatchlistTab
              trackedCoins={trackedCoins}
              onAddCoin={handleAddCoin}
              onRemoveCoin={handleRemoveCoin}
            />
          </TabsContent>

          <TabsContent value="alerts" className="space-y-6">
            <AlertsTab
              alerts={alerts}
              onCreateAlert={handleCreateAlert}
              onDeleteAlert={handleDeleteAlert}
            />
          </TabsContent>

          <TabsContent value="portfolio" className="space-y-6">
            <PortfolioTab />
          </TabsContent>

          <TabsContent value="sentiment" className="space-y-6">
            <SentimentTab />
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <AnalyticsTab />
          </TabsContent>

          <TabsContent value="recommendations" className="space-y-6">
            <RecommendationsTab />
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <SettingsTab
              refreshInterval={refreshInterval}
              onRefreshIntervalChange={setRefreshInterval}
            />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-cyan-500/20 bg-slate-900/50 mt-12 py-6">
        <div className="max-w-7xl mx-auto px-6 text-center text-slate-500 text-sm">
          🤖 100% Free Crypto AI Scanner • Powered by CoinGecko • No LLM Costs • No Billing Required
        </div>
      </footer>
    </div>
  );
}
