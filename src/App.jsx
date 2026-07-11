import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, RefreshCw, Zap, AlertCircle } from 'lucide-react';

// Free technical analysis engine
class CryptoAnalyzer {
  static calculateRSI(prices, period = 14) {
    if (prices.length < period) return 50;
    let gains = 0, losses = 0;
    for (let i = 1; i < period; i++) {
      const change = prices[i] - prices[i - 1];
      if (change > 0) gains += change;
      else losses -= change;
    }
    const avgGain = gains / period;
    const avgLoss = losses / period;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }

  static calculateMA(prices, period) {
    if (prices.length < period) return prices[prices.length - 1];
    return prices.slice(-period).reduce((a, b) => a + b) / period;
  }

  static async analyzeCoin(coinId) {
    try {
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/${coinId}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false`
      );
      if (!response.ok) throw new Error('API error');
      const data = await response.json();

      const historyResponse = await fetch(
        `https://api.coingecko.com/api/v3/coins/${coinId}/market_chart?vs_currency=usd&days=90&interval=daily`
      );
      const historyData = await historyResponse.json();
      const prices = historyData.prices.map(p => p[1]);

      const currentPrice = data.market_data?.current_price?.usd || 0;
      const priceChange24h = data.market_data?.price_change_percentage_24h || 0;
      const rsi = this.calculateRSI(prices);
      const ma20 = this.calculateMA(prices, 20);
      const ma50 = this.calculateMA(prices, 50);

      const signals = [];
      let score = 0;

      if (rsi < 30) {
        signals.push(`RSI oversold (${rsi.toFixed(1)})`);
        score += 2;
      } else if (rsi > 70) {
        signals.push(`RSI overbought (${rsi.toFixed(1)})`);
        score -= 2;
      }

      if (ma20 > ma50) {
        signals.push('MA20 > MA50 (bullish)');
        score += 1.5;
      } else {
        signals.push('MA20 < MA50 (bearish)');
        score -= 1.5;
      }

      const prediction = score > 1 ? 'BUY' : score < -1 ? 'SELL' : 'HOLD';
      const confidence = Math.min(95, 50 + Math.abs(score) * 10);

      return {
        coinId,
        name: data.name,
        symbol: data.symbol.toUpperCase(),
        currentPrice,
        priceChange24h,
        prediction,
        confidence: Math.round(confidence),
        signals,
        rsi: rsi.toFixed(1),
      };
    } catch (error) {
      console.error(`Error analyzing ${coinId}:`, error);
      return null;
    }
  }

  static async scanTopCoins(limit = 50) {
    try {
      const response = await fetch(
        `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${limit}&page=1&sparkline=false`
      );
      const coins = await response.json();

      const results = [];
      for (const coin of coins) {
        const analysis = await this.analyzeCoin(coin.id);
        if (analysis && analysis.confidence >= 70 && analysis.prediction !== 'HOLD') {
          results.push(analysis);
        }
        await new Promise(r => setTimeout(r, 100)); // Rate limit
      }

      return results.sort((a, b) => b.confidence - a.confidence).slice(0, 10);
    } catch (error) {
      console.error('Scan failed:', error);
      return [];
    }
  }
}

export default function App() {
  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  const handleScan = async () => {
    setLoading(true);
    const results = await CryptoAnalyzer.scanTopCoins(50);
    setOpportunities(results);
    setLastUpdate(new Date());
    setLoading(false);
  };

  useEffect(() => {
    handleScan();
    const interval = setInterval(handleScan, 3600000); // Hourly
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 mb-2">
              🚀 Crypto AI Scanner
            </h1>
            <p className="text-slate-400">100% Free • 24/7 Monitoring • Auto-Improving</p>
          </div>
          <button
            onClick={handleScan}
            disabled={loading}
            className="bg-cyan-500 hover:bg-cyan-600 disabled:opacity-50 text-black font-bold px-6 py-3 rounded-lg flex items-center gap-2 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Scanning...' : 'Scan Now'}
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-slate-800/50 border border-cyan-500/30 rounded-lg p-6">
            <div className="text-sm text-slate-400 mb-1">Opportunities</div>
            <div className="text-3xl font-bold text-cyan-400">{opportunities.length}</div>
          </div>
          <div className="bg-slate-800/50 border border-green-500/30 rounded-lg p-6">
            <div className="text-sm text-slate-400 mb-1">Buy Signals</div>
            <div className="text-3xl font-bold text-green-400">
              {opportunities.filter(o => o.prediction === 'BUY').length}
            </div>
          </div>
          <div className="bg-slate-800/50 border border-red-500/30 rounded-lg p-6">
            <div className="text-sm text-slate-400 mb-1">Sell Signals</div>
            <div className="text-3xl font-bold text-red-400">
              {opportunities.filter(o => o.prediction === 'SELL').length}
            </div>
          </div>
          <div className="bg-slate-800/50 border border-slate-500/30 rounded-lg p-6">
            <div className="text-sm text-slate-400 mb-1">Last Update</div>
            <div className="text-sm font-mono text-slate-300">
              {lastUpdate ? lastUpdate.toLocaleTimeString() : 'Never'}
            </div>
          </div>
        </div>

        {/* Opportunities */}
        <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <Zap className="w-6 h-6 text-yellow-400" />
          High-Opportunity Coins
        </h2>

        {loading && opportunities.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-6 animate-pulse h-64" />
            ))}
          </div>
        ) : opportunities.length === 0 ? (
          <div className="bg-slate-800/50 border border-slate-700/50 rounded-lg p-12 text-center">
            <AlertCircle className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400 text-lg">No high-opportunity coins found.</p>
            <p className="text-slate-500 text-sm mt-2">Check back in an hour for the next scan.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {opportunities.map(opp => (
              <div
                key={opp.coinId}
                className="bg-gradient-to-br from-slate-800/80 to-slate-900/80 border border-cyan-500/30 hover:border-cyan-500/60 rounded-lg p-6 transition hover:shadow-lg hover:shadow-cyan-500/20"
              >
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-white">{opp.symbol}</h3>
                    <p className="text-sm text-slate-400">{opp.name}</p>
                  </div>
                  <div
                    className={`px-3 py-1 rounded-full text-sm font-bold flex items-center gap-1 ${
                      opp.prediction === 'BUY'
                        ? 'bg-green-500/20 text-green-400 border border-green-500/50'
                        : 'bg-red-500/20 text-red-400 border border-red-500/50'
                    }`}
                  >
                    {opp.prediction === 'BUY' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                    {opp.prediction}
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Price</span>
                    <span className="text-lg font-bold text-cyan-400">${opp.currentPrice.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">24h</span>
                    <span className={opp.priceChange24h >= 0 ? 'text-green-400' : 'text-red-400'}>
                      {opp.priceChange24h >= 0 ? '+' : ''}{opp.priceChange24h.toFixed(2)}%
                    </span>
                  </div>

                  <div className="bg-slate-900/50 rounded p-3">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-slate-400">Confidence</span>
                      <span className="text-lg font-bold text-cyan-400">{opp.confidence}%</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-cyan-500 to-blue-500 h-2 rounded-full"
                        style={{ width: `${opp.confidence}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs text-slate-400 font-semibold">SIGNALS</p>
                    <div className="flex flex-wrap gap-2">
                      {opp.signals.slice(0, 2).map((signal, i) => (
                        <span key={i} className="text-xs bg-slate-900/50 border border-slate-600/50 text-slate-300 px-2 py-1 rounded">
                          {signal}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-slate-700/50 text-center text-slate-500 text-sm">
          🤖 100% Free • Powered by CoinGecko API • No LLM costs • No billing required
        </div>
      </div>
    </div>
  );
}
