import { useState, useEffect } from 'react';
import Dashboard from './Dashboard';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate user login for free tier
    setUser({
      id: 1,
      name: 'Crypto Trader',
      email: 'trader@crypto.ai',
      role: 'user',
    });
    setLoading(false);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-cyan-400 font-bold">Loading Crypto AI Scanner...</p>
        </div>
      </div>
    );
  }

  return <Dashboard user={user} />;
}
