"use client";
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, AlertTriangle, Eye, Activity, Filter } from 'lucide-react';

export default function RiskMonitoring() {
  const [activeTab, setActiveTab] = useState('anomalies');
  const [liveTransactions, setLiveTransactions] = useState<any[]>([]);

  const [riskData, setRiskData] = useState<any>({
    criticalAlerts: 0,
    accountsUnderWatch: 0,
    globalRiskIndex: 0.0,
    suspiciousAccounts: []
  });

  useEffect(() => {
    const fetchRiskStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://127.0.0.1:8000/api/analytics/risk/monitoring', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setRiskData(data);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchRiskStats();
  }, []);

  useEffect(() => {
    const ws = new WebSocket('ws://127.0.0.1:8000/ws/risk');
    ws.onmessage = (event) => {
      const newTx = JSON.parse(event.data);
      setLiveTransactions((prev) => [newTx, ...prev].slice(0, 50)); // Keep last 50
    };
    return () => ws.close();
  }, []);

  const highRiskTx = [
    { id: 'TX-8921', account: 'ACC-1102', amount: 45000, maxGeoScore: 9.8, type: 'Wire Transfer', date: '2 mins ago' },
    { id: 'TX-8920', account: 'ACC-8391', amount: 12500, maxGeoScore: 8.5, type: 'Online Purchase', date: '15 mins ago' },
    { id: 'TX-8845', account: 'ACC-4498', amount: 33000, maxGeoScore: 9.1, type: 'Wire Transfer', date: '1 hr ago' },
  ];
  
  const displayTx = liveTransactions.length > 0 
    ? liveTransactions.map(tx => ({
        id: tx.id, account: tx.account, amount: tx.amount, maxGeoScore: tx.risk_score, type: tx.type, date: tx.timestamp
      }))
    : highRiskTx;
 
  const suspiciousAccounts = riskData.suspiciousAccounts.length > 0 ? riskData.suspiciousAccounts : [
    { id: 'CUST-A201', name: 'Global Traders LLC', score: 98, triggers: ['Velocity', 'High Amount'], status: 'Under Review' },
    { id: 'CUST-B092', name: 'Johnathon Smith', score: 85, triggers: ['Geolocation'], status: 'Flagged' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-3xl font-bold text-red-500 flex items-center">
            <ShieldAlert className="mr-3" size={32} />
            Risk Monitoring Dashboard
          </h1>
          <p className="text-slate-400 mt-1">Real-time fraud detection and anomaly alerts</p>
        </div>
        <div className="px-4 py-2 bg-red-500/10 border border-red-500/30 rounded-lg text-sm text-red-400 font-medium animate-pulse">
            System Monitoring Active
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-800 p-6 rounded-xl border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)] relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
                <AlertTriangle size={100} className="text-red-500" />
            </div>
            <p className="text-slate-400 text-sm font-medium mb-2 relative z-10">Critical Alerts</p>
            <h3 className="text-4xl font-bold text-red-500 relative z-10">{riskData.criticalAlerts}</h3>
            <p className="text-xs text-red-400 mt-2 flex items-center relative z-10"><Activity size={12} className="mr-1"/> Critical risk detected</p>
        </div>
        <div className="bg-slate-800 p-6 rounded-xl border border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.1)] relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-10">
                <Eye size={100} className="text-amber-500" />
            </div>
            <p className="text-slate-400 text-sm font-medium mb-2 relative z-10">Accounts Under Watch</p>
            <h3 className="text-4xl font-bold text-amber-500 relative z-10">{riskData.accountsUnderWatch}</h3>
            <p className="text-xs text-amber-400 mt-2 flex items-center relative z-10"><Activity size={12} className="mr-1"/> Needs manual review</p>
        </div>
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 relative overflow-hidden">
            <p className="text-slate-400 text-sm font-medium mb-2 relative z-10">Global Risk Index</p>
            <h3 className="text-4xl font-bold text-indigo-400 relative z-10">{riskData.globalRiskIndex} / 10</h3>
            <p className="text-xs text-emerald-400 mt-2 flex items-center relative z-10">Live network health</p>
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 mt-8 shadow-lg">
        <div className="border-b border-slate-700">
            <div className="flex px-6 pt-4 space-x-6">
                <button 
                    onClick={() => setActiveTab('anomalies')}
                    className={`pb-4 px-2 font-medium transition-colors border-b-2 ${activeTab === 'anomalies' ? 'border-red-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
                >
                    High-Risk Transactions
                </button>
                <button 
                    onClick={() => setActiveTab('accounts')}
                    className={`pb-4 px-2 font-medium transition-colors border-b-2 ${activeTab === 'accounts' ? 'border-amber-500 text-white' : 'border-transparent text-slate-400 hover:text-slate-300'}`}
                >
                    Suspicious Accounts
                </button>
            </div>
        </div>

        <div className="p-0 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            {activeTab === 'anomalies' && (
              <>
                <thead>
                  <tr className="bg-slate-900/50 text-slate-400 text-sm">
                    <th className="p-4 font-medium border-b border-slate-700">Transaction ID</th>
                    <th className="p-4 font-medium border-b border-slate-700">Account</th>
                    <th className="p-4 font-medium border-b border-slate-700">Amount</th>
                    <th className="p-4 font-medium border-b border-slate-700">Risk Score</th>
                    <th className="p-4 font-medium border-b border-slate-700">Time</th>
                    <th className="p-4 font-medium border-b border-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayTx.map((tx, idx) => (
                    <motion.tr initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} transition={{delay: idx*0.1}} key={idx} className="border-b border-slate-800/50 hover:bg-slate-700/30 transition-colors">
                      <td className="p-4 text-indigo-400 font-mono text-sm">{tx.id}</td>
                      <td className="p-4 text-slate-300">{tx.account}</td>
                      <td className="p-4 font-semibold text-slate-200">₹{tx.amount.toLocaleString()}</td>
                      <td className="p-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-red-500/20 text-red-400 border border-red-500/30">
                          {tx.maxGeoScore} / 10
                        </span>
                      </td>
                      <td className="p-4 text-sm text-slate-400">{tx.date}</td>
                      <td className="p-4">
                        <button className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded transition-colors shadow shadow-indigo-600/20">Review</button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </>
            )}

            {activeTab === 'accounts' && (
              <>
                <thead>
                  <tr className="bg-slate-900/50 text-slate-400 text-sm">
                    <th className="p-4 font-medium border-b border-slate-700">Customer ID</th>
                    <th className="p-4 font-medium border-b border-slate-700">Name</th>
                    <th className="p-4 font-medium border-b border-slate-700">Risk Score</th>
                    <th className="p-4 font-medium border-b border-slate-700">Triggers</th>
                    <th className="p-4 font-medium border-b border-slate-700">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {suspiciousAccounts.map((acc, idx) => (
                    <motion.tr initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} transition={{delay: idx*0.1}} key={idx} className="border-b border-slate-800/50 hover:bg-slate-700/30 transition-colors">
                      <td className="p-4 text-indigo-400 font-mono text-sm">{acc.id}</td>
                      <td className="p-4 font-medium text-slate-200">{acc.name}</td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                           <div className="w-16 h-2 bg-slate-700 rounded-full overflow-hidden">
                               <div className={`h-full ${acc.score > 90 ? 'bg-red-500' : 'bg-amber-500'}`} style={{width: `${acc.score}%`}} />
                           </div>
                           <span className={`text-xs font-bold ${acc.score > 90 ? 'text-red-400' : 'text-amber-400'}`}>{acc.score}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                            {acc.triggers.map(t => <span key={t} className="text-xs px-2 py-0.5 bg-slate-700 text-slate-300 rounded border border-slate-600">{t}</span>)}
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${acc.status === 'Under Review' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                          {acc.status}
                        </span>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </>
            )}
          </table>
        </div>
      </div>
    </div>
  );
}
