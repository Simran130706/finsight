"use client";
import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Filter, Download, LayoutTemplate, MapPin, Users } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ScatterChart, Scatter, ZAxis, Cell } from 'recharts';

export default function Analytics() {
  const [timeRange, setTimeRange] = useState('YTD');
  const [queryMetric, setQueryMetric] = useState('SUM');
  const [queryDimension, setQueryDimension] = useState('region');
  const [queryResults, setQueryResults] = useState<any[]>([]);
  const [isQuerying, setIsQuerying] = useState(false);

  const handleExport = () => {
    window.open('http://127.0.0.1:8000/api/analytics/reports/export', '_blank');
  };

  const executeQuery = async () => {
    setIsQuerying(true);
    try {
      const response = await fetch('http://127.0.0.1:8000/api/analytics/query-builder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ metric: queryMetric, dimension: queryDimension })
      });
      if(response.ok) {
        const data = await response.json();
        setQueryResults(data.data || []);
      }
    } catch(err) {
      console.error("Query failed", err);
    }
    setIsQuerying(false);
  };

  const historicalTrends = [
    { date: 'Jan', revenue: 4000000, txCount: 2400 },
    { date: 'Feb', revenue: 3000000, txCount: 1398 },
    { date: 'Mar', revenue: 2000000, txCount: 9800 },
    { date: 'Apr', revenue: 2780000, txCount: 3908 },
    { date: 'May', revenue: 1890000, txCount: 4800 },
    { date: 'Jun', revenue: 2390000, txCount: 3800 },
    { date: 'Jul', revenue: 3490000, txCount: 4300 },
  ];

  const regionalRisk = [
    { region: 'North America', score: 2.1, volume: 15000 },
    { region: 'Europe', score: 1.8, volume: 12000 },
    { region: 'Asia Pacific', score: 4.5, volume: 8000 },
    { region: 'LATAM', score: 5.2, volume: 3000 },
    { region: 'MENA', score: 3.8, volume: 2500 },
  ];

  const scatterData = [
    { amount: 100, risk: 1.2, z: 200 },
    { amount: 1200, risk: 2.5, z: 260 },
    { amount: 150, risk: 1.5, z: 400 },
    { amount: 2000, risk: 4.8, z: 280 },
    { amount: 5000, risk: 6.2, z: 500 },
    { amount: 50, risk: 1.1, z: 200 },
    { amount: 15000, risk: 9.5, z: 600 },
    { amount: 8000, risk: 7.1, z: 300 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold flex items-center">
            <BarChart3 className="mr-3 text-indigo-500" size={32} />
            Advanced Analytics
          </h1>
          <p className="text-slate-400 mt-1">Deep drill-down insights and business intelligence</p>
        </div>
        <div className="flex space-x-3">
            <button className="flex items-center space-x-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-medium rounded-lg transition-colors border border-slate-700 shadow-sm">
                <Filter size={16} />
                <span>Filters</span>
            </button>
            <button onClick={handleExport} className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-lg shadow-indigo-600/20 transition-all">
                <Download size={16} />
                <span>Export Report (CSV)</span>
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg relative overflow-hidden">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold text-slate-200">Revenue & Volume Trends</h3>
                <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700 shadow-inner">
                    {['1W', '1M', '3M', 'YTD', '1Y'].map(t => (
                        <button 
                            key={t}
                            onClick={() => setTimeRange(t)}
                            className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${timeRange === t ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                        >
                            {t}
                        </button>
                    ))}
                </div>
            </div>
            <ResponsiveContainer width="100%" height={350}>
                <AreaChart data={historicalTrends}>
                <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" tickFormatter={(value) => `₹${value / 100000}L`} />
                <Tooltip 
                    contentStyle={{backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px'}}
                    itemStyle={{color: '#e2e8f0'}}
                />
                <Area type="monotone" dataKey="revenue" stroke="#10b981" fillOpacity={1} fill="url(#colorRev)" strokeWidth={2} />
                </AreaChart>
            </ResponsiveContainer>
        </div>

        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-200 mb-6 flex items-center"><MapPin size={18} className="mr-2 text-indigo-400"/> Regional Risk Analysis</h3>
            <ResponsiveContainer width="100%" height={350}>
                <BarChart data={regionalRisk} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={true} vertical={false} opacity={0.5} />
                    <XAxis type="number" stroke="#94a3b8" domain={[0, 10]} />
                    <YAxis dataKey="region" type="category" stroke="#94a3b8" width={90} />
                    <Tooltip 
                        contentStyle={{backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px'}}
                        cursor={{fill: '#334155', opacity: 0.4}}
                    />
                    <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                        {regionalRisk.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.score > 5 ? '#ef4444' : entry.score > 3 ? '#f59e0b' : '#3b82f6'} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-200 mb-6 flex items-center"><LayoutTemplate size={18} className="mr-2 text-indigo-400"/> Transaction Amount vs Risk Profile</h3>
            <ResponsiveContainer width="100%" height={300}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                    <XAxis type="number" dataKey="amount" name="Amount" stroke="#94a3b8" tickFormatter={(v) => `₹${v.toLocaleString()}`} />
                    <YAxis type="number" dataKey="risk" name="Risk Score" stroke="#94a3b8" domain={[0, 10]} />
                    <ZAxis type="number" dataKey="z" range={[60, 400]} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '8px'}} />
                    <Scatter name="Transactions" data={scatterData} fill="#8b5cf6" opacity={0.6} />
                </ScatterChart>
            </ResponsiveContainer>
        </div>

        <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
            <h3 className="text-lg font-semibold text-slate-200 mb-6 flex items-center"><Users size={18} className="mr-2 text-emerald-400"/> Top High-Volume Customers</h3>
            <div className="space-y-4">
                {[
                    { name: 'Global Tech Corp', vol: '₹4.2 Cr', risk: 'Low', tx: 450 },
                    { name: 'Nexon Trading', vol: '₹3.8 Cr', risk: 'Medium', tx: 890 },
                    { name: 'SecureBank LLC', vol: '₹2.5 Cr', risk: 'Low', tx: 120 },
                    { name: 'Unknown Entity A', vol: '₹1.9 Cr', risk: 'High', tx: 12 },
                    { name: 'Alpha Retail', vol: '₹1.2 Cr', risk: 'Low', tx: 4000 },
                ].map((c, i) => (
                    <motion.div initial={{opacity:0, x:20}} whileInView={{opacity:1, x:0}} viewport={{once: true}} transition={{delay: i*0.1}} key={i} className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg border border-slate-700/50 hover:border-indigo-500/30 transition-colors">
                        <div>
                            <p className="font-semibold text-slate-200">{c.name}</p>
                            <p className="text-sm text-slate-500">{c.tx} transactions</p>
                        </div>
                        <div className="text-right">
                            <p className="font-bold text-indigo-400">{c.vol}</p>
                            <span className={`text-xs px-2 py-0.5 rounded-full mt-1 inline-block ${c.risk === 'High' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : c.risk === 'Medium' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'}`}>{c.risk} Risk</span>
                        </div>
                    </motion.div>
                ))}
            </div>
        </div>
      </div>

      {/* Query Builder Section */}
      <div className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg mt-8">
          <h3 className="text-xl font-bold text-slate-200 mb-6 flex items-center">
              <Filter size={20} className="mr-3 text-indigo-400"/>
              Custom Query Builder
          </h3>
          
          <div className="flex flex-col md:flex-row gap-4 mb-8">
              <div className="flex-1">
                  <label className="block text-sm text-slate-400 mb-2">Metric</label>
                  <select 
                      value={queryMetric} 
                      onChange={(e) => setQueryMetric(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-indigo-500"
                  >
                      <option value="SUM">Total Sum (Volume)</option>
                      <option value="COUNT">Transaction Count</option>
                      <option value="AVG">Average Risk Score</option>
                  </select>
              </div>
              <div className="flex-1">
                  <label className="block text-sm text-slate-400 mb-2">Dimension (Group By)</label>
                  <select 
                      value={queryDimension} 
                      onChange={(e) => setQueryDimension(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-indigo-500"
                  >
                      <option value="region">Region</option>
                      <option value="customer_segment">Customer Segment</option>
                      <option value="transaction_type">Transaction Type</option>
                  </select>
              </div>
              <div className="flex items-end">
                  <button 
                      onClick={executeQuery}
                      disabled={isQuerying}
                      className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 font-bold rounded-lg shadow-lg shadow-indigo-600/20 transition-colors h-[50px]"
                  >
                      {isQuerying ? 'Executing...' : 'Run Query'}
                  </button>
              </div>
          </div>

          {queryResults.length > 0 && (
              <div className="border border-slate-700 rounded-lg overflow-hidden">
                  <table className="w-full text-left">
                      <thead className="bg-slate-900 text-slate-400 text-sm">
                          <tr>
                              <th className="p-4 border-b border-slate-800">{queryDimension}</th>
                              <th className="p-4 border-b border-slate-800">{queryMetric} Value</th>
                          </tr>
                      </thead>
                      <tbody>
                          {queryResults.map((r, i) => (
                              <tr key={i} className="border-b border-slate-800/50 hover:bg-slate-700/30">
                                  <td className="p-4 text-slate-200 capitalize">{r.name}</td>
                                  <td className="p-4 text-indigo-400 font-mono font-bold">
                                      {queryMetric === 'AVG' ? r.value.toFixed(2) : queryMetric === 'SUM' ? `₹${r.value.toLocaleString()}` : r.value.toLocaleString()}
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          )}
      </div>

    </div>
  );
}
