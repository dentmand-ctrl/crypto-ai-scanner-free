import { useState, useEffect } from 'react';
import {
  BarChart3, Zap, Eye, Bell, TrendingUp, Activity, PieChart, Lightbulb, Settings,
  RefreshCw, Wifi, WifiOff, TrendingDown, ArrowUp, ArrowDown, Plus, Trash2
} from 'lucide-react';
import './index.css';

// Tab Components
const MarketScanTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">🔍 Market Scan</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="cyberpunk-card bg-slate-800">
          <div className="text-sm text-slate-400">Gainers</div>
          <div className="text-3xl font-bold text-green-400">56</div>
        </div>
        <div className="cyberpunk-card bg-slate-800">
          <div className="text-sm text-slate-400">Losers</div>
          <div className="text-3xl font-bold text-red-400">42</div>
        </div>
        <div className="cyberpunk-card bg-slate-800">
          <div className="text-sm text-slate-400">Opportunities</div>
          <div className="text-3xl font-bold text-cyan-400">12</div>
        </div>
      </div>
    </div>
  </div>
);

const LiveTrackingTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">📊 Live Tracking</h3>
      <div className="space-y-3">
        {['Bitcoin', 'Ethereum', 'Solana'].map(coin => (
          <div key={coin} className="flex items-center justify-between p-3 bg-slate-800 rounded border border-cyan-500/20">
            <span className="text-slate-300">{coin}</span>
            <div className="flex items-center gap-2">
              <span className="text-green-400">↑ 2.5%</span>
              <TrendingUp className="w-4 h-4 text-green-400" />
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const WatchlistTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">⭐ Watchlist</h3>
      <div className="space-y-3">
        {['Bitcoin', 'Ethereum', 'Solana', 'Polkadot'].map(coin => (
          <div key={coin} className="flex items-center justify-between p-3 bg-slate-800 rounded border border-cyan-500/20">
            <span className="text-slate-300">{coin}</span>
            <button className="text-red-400 hover:text-red-300">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const AlertsTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">🔔 Alerts</h3>
      <div className="space-y-3">
        <div className="p-3 bg-green-500/10 border border-green-500/30 rounded">
          <div className="text-green-400 font-bold">Bitcoin ↑ BUY Signal</div>
          <div className="text-sm text-slate-400">Confidence: 78%</div>
        </div>
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
          <div className="text-red-400 font-bold">Ethereum ↓ SELL Signal</div>
          <div className="text-sm text-slate-400">Confidence: 65%</div>
        </div>
      </div>
    </div>
  </div>
);

const PortfolioTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">💼 Portfolio</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="cyberpunk-card bg-slate-800">
          <div className="text-sm text-slate-400">Total Value</div>
          <div className="text-2xl font-bold text-cyan-400">$12,450</div>
        </div>
        <div className="cyberpunk-card bg-slate-800">
          <div className="text-sm text-slate-400">24h Change</div>
          <div className="text-2xl font-bold text-green-400">+$245</div>
        </div>
      </div>
    </div>
  </div>
);

const SentimentTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">😊 Sentiment</h3>
      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 bg-slate-800 rounded">
          <span className="text-slate-300">Fear & Greed Index</span>
          <span className="text-orange-400 font-bold">42 (Fear)</span>
        </div>
        <div className="flex items-center justify-between p-3 bg-slate-800 rounded">
          <span className="text-slate-300">Market Sentiment</span>
          <span className="text-green-400 font-bold">Bullish</span>
        </div>
      </div>
    </div>
  </div>
);

const AnalyticsTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">📈 Analytics</h3>
      <div className="grid grid-cols-2 gap-4">
        <div className="cyberpunk-card bg-slate-800">
          <div className="text-sm text-slate-400">Win Rate</div>
          <div className="text-2xl font-bold text-green-400">68%</div>
        </div>
        <div className="cyberpunk-card bg-slate-800">
          <div className="text-sm text-slate-400">Total ROI</div>
          <div className="text-2xl font-bold text-cyan-400">+245%</div>
        </div>
      </div>
    </div>
  </div>
);

const RecommendationsTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">💡 AI Signals</h3>
      <div className="space-y-3">
        <div className="p-4 bg-slate-800 border border-cyan-500/30 rounded">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-cyan-400">Bitcoin</span>
            <span className="px-2 py-1 bg-green-500/20 text-green-400 rounded text-sm">BUY</span>
          </div>
          <div className="text-sm text-slate-400">Confidence: 82% | Entry: $64,500 | Target: $68,000</div>
        </div>
      </div>
    </div>
  </div>
);

const SettingsTab = () => (
  <div className="space-y-6">
    <div className="cyberpunk-card">
      <h3 className="text-lg font-bold text-cyan-400 mb-4">⚙️ Settings</h3>
      <div className="space-y-4">
        <div>
          <label className="text-slate-300 block mb-2">Refresh Interval (seconds)</label>
          <input type="number" defaultValue="30" className="w-full bg-slate-800 border border-cyan-500/20 rounded px-3 py-2 text-slate-300" />
        </div>
        <div>
          <label className="text-slate-300 block mb-2">Min Confidence (%)</label>
          <input type="number" defaultValue="70" className="w-full bg-slate-800 border border-cyan-500/20 rounded px-3 py-2 text-slate-300" />
        </div>
      </div>
    </div>
  </div>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('market');
  const [isOnline, setIsOnline] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());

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

  useEffect(() => {
    const interval = setInterval(() => setLastUpdate(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const tabs = [
    { id: 'market', label: 'Market Scan', icon: BarChart3, component: MarketScanTab },
    { id: 'tracking', label: 'Live Track', icon: Eye, component: LiveTrackingTab },
    { id: 'watchlist', label: 'Watchlist', icon: Zap, component: WatchlistTab },
    { id: 'alerts', label: 'Alerts', icon: Bell, component: AlertsTab },
    { id: 'portfolio', label: 'Portfolio', icon: TrendingUp, component: PortfolioTab },
    { id: 'sentiment', label: 'Sentiment', icon: Activity, component: SentimentTab },
    { id: 'analytics', label: 'Analytics', icon: PieChart, component: AnalyticsTab },
    { id: 'recommendations', label: 'AI Signals', icon: Lightbulb, component: RecommendationsTab },
    { id: 'settings', label: 'Settings', icon: Settings, component: SettingsTab },
  ];

  const ActiveComponent = tabs.find(t => t.id === activeTab)?.component || MarketScanTab;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-cyan-500/20">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
              🚀 Crypto AI Scanner
            </div>
            <div className={`px-3 py-1 rounded text-sm font-bold ${
              isOnline 
                ? 'bg-green-500/20 text-green-400 border border-green-500/50' 
                : 'bg-red-500/20 text-red-400 border border-red-500/50'
            }`}>
              {isOnline ? (
                <>
                  <Wifi className="w-3 h-3 inline mr-1" /> Online
                </>
              ) : (
                <>
                  <WifiOff className="w-3 h-3 inline mr-1" /> Offline
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm text-slate-400">
            <span>Last: {lastUpdate.toLocaleTimeString()}</span>
            <button onClick={() => window.location.reload()} className="p-2 hover:bg-slate-800 rounded transition">
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="border-b border-cyan-500/20 bg-slate-900/50 sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex gap-1 overflow-x-auto">
            {tabs.map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-3 flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-cyan-400 text-cyan-400'
                      : 'border-transparent text-slate-400 hover:text-cyan-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        <ActiveComponent />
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
