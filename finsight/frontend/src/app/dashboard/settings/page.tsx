"use client";
import { useState, useEffect } from 'react';
import { Save, Shield, Database, Activity, User, Server } from 'lucide-react';

export default function Settings() {
  const [activeTab, setActiveTab] = useState('general');
  const [systemHealth, setSystemHealth] = useState<any>(null);

  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/system/health')
      .then(res => res.json())
      .then(data => setSystemHealth(data))
      .catch(console.error);
  }, []);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="pb-4 border-b border-slate-800">
        <h1 className="text-3xl font-bold">Platform Settings</h1>
        <p className="text-slate-400 mt-1">Manage your warehouse configuration and user preferences</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-1 space-y-1">
            <button 
                onClick={() => setActiveTab('general')}
                className={`w-full flex items-center p-3 rounded-lg transition-all ${activeTab === 'general' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
                <User size={18} className="mr-3" /> Profile
            </button>
            <button 
                onClick={() => setActiveTab('database')}
                className={`w-full flex items-center p-3 rounded-lg transition-all ${activeTab === 'database' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
                <Database size={18} className="mr-3" /> Data Warehouse
            </button>
            <button 
                onClick={() => setActiveTab('security')}
                className={`w-full flex items-center p-3 rounded-lg transition-all ${activeTab === 'security' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
                <Shield size={18} className="mr-3" /> Security
            </button>
            <button 
                onClick={() => setActiveTab('health')}
                className={`w-full flex items-center p-3 rounded-lg transition-all ${activeTab === 'health' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
            >
                <Activity size={18} className="mr-3" /> System Health
            </button>
        </div>

        <div className="md:col-span-3 bg-slate-800 p-8 rounded-xl border border-slate-700 shadow-xl">
            {activeTab === 'general' && (
                <div className="space-y-6">
                    <h3 className="text-xl font-semibold border-b border-slate-700 pb-4">User Profile</h3>
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-2">Display Name</label>
                            <input type="text" defaultValue="Admin User" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-indigo-500 focus:outline-none" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-2">Email Address</label>
                            <input type="email" defaultValue="admin@finsight.com" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-slate-400 cursor-not-allowed focus:outline-none" disabled />
                        </div>
                        <div className="col-span-2">
                            <label className="block text-sm font-medium text-slate-400 mb-2">Role</label>
                            <input type="text" defaultValue="System Administrator" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-slate-400 cursor-not-allowed focus:outline-none" disabled />
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'database' && (
                <div className="space-y-6">
                    <h3 className="text-xl font-semibold border-b border-slate-700 pb-4">Warehouse Configuration</h3>
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">PostgreSQL Connection String</label>
                        <input type="password" defaultValue="postgresql://postgres:password@localhost:5432/finsight" className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white focus:border-indigo-500 focus:outline-none" />
                        <p className="text-xs text-slate-500 mt-2">Used for ETL pipelines and data ingestion modules.</p>
                    </div>
                    <div className="grid grid-cols-2 gap-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-2">Auto-ETL Trigger</label>
                            <select className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white outline-none">
                                <option>Midnight (Daily)</option>
                                <option>Hourly</option>
                                <option>On Upload</option>
                                <option>Manual Only</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-400 mb-2">Data Retention Policy</label>
                            <select className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-white outline-none">
                                <option>Keep Forever (Star Schema)</option>
                                <option>Archive after 7 Years</option>
                                <option>Purge Staging after 30 Days</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'security' && (
                <div className="space-y-6">
                    <h3 className="text-xl font-semibold border-b border-slate-700 pb-4">Security Preferences</h3>
                    <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg border border-slate-700">
                        <div>
                            <h4 className="font-medium text-white">Two-Factor Authentication</h4>
                            <p className="text-sm text-slate-400">Add an extra layer of security to your account</p>
                        </div>
                        <button className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm font-medium transition-colors">Enable 2FA</button>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg border border-slate-700">
                        <div>
                            <h4 className="font-medium text-white">Risk Tolerance Threshold</h4>
                            <p className="text-sm text-slate-400">Transactions above this score are flagged</p>
                        </div>
                        <input type="number" defaultValue="8.0" step="0.5" min="0" max="10" className="w-20 bg-slate-800 border border-slate-600 rounded-lg px-3 py-1.5 text-white text-center" />
                    </div>
                </div>
            )}

            {activeTab === 'health' && (
                <div className="space-y-6">
                    <h3 className="text-xl font-semibold border-b border-slate-700 pb-4 flex items-center"><Server className="mr-2 text-indigo-400" /> Platform System Monitoring</h3>
                    
                    {systemHealth ? (
                      <div className="grid grid-cols-2 gap-6">
                        <div className="bg-slate-900/50 p-6 rounded-lg border border-slate-700">
                          <p className="text-sm text-slate-400 uppercase tracking-widest mb-1">API Response Time</p>
                          <p className="text-3xl font-bold text-emerald-400">{systemHealth.api_response_ms} ms</p>
                        </div>
                        <div className="bg-slate-900/50 p-6 rounded-lg border border-slate-700">
                          <p className="text-sm text-slate-400 uppercase tracking-widest mb-1">ETL Success Rate (Last 10)</p>
                          <p className="text-3xl font-bold text-indigo-400">{systemHealth.etl_success_rate}</p>
                        </div>
                        <div className="bg-slate-900/50 p-6 rounded-lg border border-slate-700">
                          <p className="text-sm text-slate-400 uppercase tracking-widest mb-1">Staging Queue Size</p>
                          <p className="text-3xl font-bold text-amber-400">{systemHealth.pending_queue_size}</p>
                        </div>
                        <div className="bg-slate-900/50 p-6 rounded-lg border border-slate-700">
                          <p className="text-sm text-slate-400 uppercase tracking-widest mb-1">Warehouse Fact Size</p>
                          <p className="text-3xl font-bold text-blue-400">{systemHealth.warehouse_size}</p>
                        </div>
                        <div className="col-span-2 flex items-center p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                          <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse mr-3"></div>
                          <p className="font-medium text-emerald-400">All Core Backend Services Online</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-slate-400 border border-slate-700 rounded-lg p-8 text-center bg-slate-900/50">
                          Loading metrics...
                      </div>
                    )}
                </div>
            )}

            <div className="mt-8 pt-6 border-t border-slate-700 flex justify-end">
                <button className="flex items-center space-x-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-lg transition-all active:scale-[0.98]">
                    <Save size={18} />
                    <span>Save Changes</span>
                </button>
            </div>
        </div>
      </div>
    </div>
  );
}
