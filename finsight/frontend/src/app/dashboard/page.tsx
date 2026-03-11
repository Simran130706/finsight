"use client";
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Activity, CreditCard, ShieldAlert, HeartPulse, AlertTriangle, UserX } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';

export default function Dashboard() {
  const [summary, setSummary] = useState({
    totalTransactions: 0,
    alertsToday: 0,
    avgRiskScore: 0,
    systemHealth: '100%'
  });

  const [charts, setCharts] = useState({
    volumeOverTime: [],
    riskDistribution: [],
  });
  
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);
  const [suspiciousAccounts, setSuspiciousAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': `Bearer ${token}` };

        const summaryRes = await fetch('http://127.0.0.1:8000/api/analytics/dashboard/summary', { headers });
        if (summaryRes.ok) {
          const summaryData = await summaryRes.json();
          setSummary(summaryData);
        }

        const chartsRes = await fetch('http://127.0.0.1:8000/api/analytics/dashboard/charts', { headers });
        if (chartsRes.ok) {
          const chartsData = await chartsRes.json();
          setCharts({
            volumeOverTime: chartsData.volumeOverTime || [],
            riskDistribution: chartsData.regionDistribution || [],
          });
          setRecentAlerts(chartsData.recentAlerts || []);
          setSuspiciousAccounts(chartsData.suspiciousAccounts || []);
        }
        setLoading(false);
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold">Platform Overview</h1>
          <p className="text-slate-400 mt-1">Bank Transaction Risk Monitoring</p>
        </div>
        <div className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-sm text-emerald-400 font-medium flex items-center">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse mr-2"></div>
          Monitoring Active
        </div>
      </div>

      {/* Top Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="Total Transactions" value={summary.totalTransactions.toLocaleString()} icon={CreditCard} color="text-indigo-500" />
        <StatCard title="Alerts Today" value={summary.alertsToday} icon={ShieldAlert} color="text-amber-500" />
        <StatCard title="Average Risk Score" value={summary.avgRiskScore.toFixed(2)} icon={Activity} color="text-red-500" />
        <StatCard title="System Health" value={summary.systemHealth} icon={HeartPulse} color="text-emerald-500" />
      </div>

      {/* Middle Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Transaction Volume Trend">
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={charts.volumeOverTime}>
              <defs>
                <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" />
              <Tooltip contentStyle={{backgroundColor: '#1e293b', borderColor: '#334155'}} />
              <Area type="monotone" dataKey="volume" stroke="#6366f1" fillOpacity={1} fill="url(#colorVolume)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="High Risk Transactions by Region">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={charts.riskDistribution} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
              <XAxis type="number" stroke="#94a3b8" />
              <YAxis dataKey="name" type="category" stroke="#94a3b8" width={100} />
              <Tooltip contentStyle={{backgroundColor: '#1e293b', borderColor: '#334155'}} />
              <Bar dataKey="value" fill="#ef4444" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Bottom Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-slate-700 font-semibold flex items-center text-amber-400">
            <AlertTriangle className="mr-2" size={20} /> Recent Alerts
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900/50 text-slate-400 text-sm">
                  <th className="p-4 font-medium border-b border-slate-700">Alert ID</th>
                  <th className="p-4 font-medium border-b border-slate-700">Account</th>
                  <th className="p-4 font-medium border-b border-slate-700">Amount</th>
                  <th className="p-4 font-medium border-b border-slate-700">Location</th>
                  <th className="p-4 font-medium border-b border-slate-700 text-right">Risk Score</th>
                </tr>
              </thead>
              <tbody>
                {recentAlerts.length > 0 ? recentAlerts.map((alert, idx) => (
                  <tr key={idx} className="border-b border-slate-800 hover:bg-slate-900/30 transition-colors cursor-pointer">
                    <td className="p-4 text-indigo-400 font-mono text-sm">{alert.id}</td>
                    <td className="p-4 text-slate-300 font-medium">{alert.account}</td>
                    <td className="p-4 font-mono text-slate-300">{alert.amount}</td>
                    <td className="p-4 text-sm text-slate-400">{alert.location}</td>
                    <td className="p-4 text-right">
                      <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/10 text-red-500 border border-red-500/20">
                        {alert.score.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                )) : <tr><td colSpan={5} className="p-4 text-center text-slate-400">No alerts triggered yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden">
          <div className="p-6 border-b border-slate-700 font-semibold flex items-center text-red-500">
            <UserX className="mr-2" size={20} /> Suspicious Accounts
          </div>
          <div className="p-2 min-h-[200px]">
            {suspiciousAccounts.length > 0 ? suspiciousAccounts.map((acc, idx) => (
              <div key={idx} className="p-4 hover:bg-slate-900/30 transition-colors rounded-lg flex items-center justify-between border-b border-slate-800 last:border-0 cursor-pointer">
                <div>
                  <h4 className="font-medium text-slate-200">{acc.id}</h4>
                  <p className="text-xs text-slate-400">{acc.owner}</p>
                </div>
                <div className="text-right">
                  <div className={`text-xs font-medium px-2 py-0.5 rounded ${acc.status === 'Frozen' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>
                    {acc.status}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{acc.flags} Flags</p>
                </div>
              </div>
            )) : <div className="p-4 flex h-full items-center justify-center text-slate-400">No high-risk accounts found.</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, color }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-800 p-6 rounded-xl border border-slate-700 hover:border-slate-600 transition-all flex items-center justify-between shadow-lg group hover:shadow-indigo-900/20"
    >
      <div>
        <p className="text-slate-400 text-sm font-medium mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-white group-hover:text-indigo-400 transition-colors">{value}</h3>
      </div>
      <div className={`p-4 rounded-xl bg-slate-900/80 ${color} shadow-inner`}>
        <Icon size={28} />
      </div>
    </motion.div>
  );
}

function ChartCard({ title, children }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg"
    >
      <h3 className="text-lg font-semibold mb-6 text-slate-300">{title}</h3>
      {children}
    </motion.div>
  );
}
