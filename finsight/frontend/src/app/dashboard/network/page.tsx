"use client";
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, Search, AlertTriangle, Info, MapPin, Activity, X } from 'lucide-react';

export default function FraudNetworkExplorer() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [insights, setInsights] = useState<any>(null);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNetworkData();
  }, []);

  const fetchNetworkData = async () => {
    try {
      setLoading(true);
      const res = await fetch('http://127.0.0.1:8000/api/network/transactions', {
         headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      
      setInsights(data.insights);
      
      // Transform nodes for React Flow
      const flowNodes = data.nodes.map((n: any, i: number) => {
        // Simple force-directed fallback (circular layout for now)
        const radius = Math.min(300, data.nodes.length * 5);
        const angle = (i / data.nodes.length) * 2 * Math.PI;
        
        let bgColor = '#1e293b'; // Slate 800
        let borderColor = '#3b82f6';
        let glow = '';
        
        if (n.risk >= 6) {
           borderColor = '#ef4444';
           glow = '0 0 15px rgba(239, 68, 68, 0.4)';
        } else if (n.risk >= 4) {
           borderColor = '#f59e0b';
           glow = '0 0 10px rgba(245, 158, 11, 0.3)';
        }
        
        return {
          id: n.id,
          position: { 
            x: 400 + radius * Math.cos(angle) + (Math.random() * 80 - 40), 
            y: 300 + radius * Math.sin(angle) + (Math.random() * 80 - 40) 
          },
          data: { label: n.id, risk: n.risk, txs: n.total_tx, amt: n.total_amount },
          style: {
            background: bgColor,
            color: '#e2e8f0',
            border: `2px solid ${borderColor}`,
            borderRadius: '50%',
            width: 70,
            height: 70,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 'bold',
            fontSize: '11px',
            boxShadow: glow,
          }
        };
      });

      // Transform edges for React Flow
      const flowEdges = data.edges.map((e: any) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        animated: true,
        label: `₹${(e.amount).toLocaleString()}`,
        labelStyle: { fill: '#94a3b8', fontSize: 10, fontWeight: 500 },
        labelBgStyle: { fill: '#0f172a', fillOpacity: 0.9 },
        style: { stroke: e.risk >= 6 ? '#ef4444' : '#4f46e5', strokeWidth: 1.5 },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: e.risk >= 6 ? '#ef4444' : '#4f46e5',
        },
        data: { risk: e.risk, time: e.timestamp, amount: e.amount }
      }));

      setNodes(flowNodes);
      setEdges(flowEdges);
      setLoading(false);
    } catch(err) {
      console.error(err);
      setLoading(false);
    }
  };

  const onNodeClick = useCallback((event: any, node: any) => {
    setSelectedNode(node);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold text-indigo-400 flex items-center">
            <Network className="mr-3" size={32} />
            Fraud Network Explorer
          </h1>
          <p className="text-slate-400 mt-1">Visualize account relationships and detect hidden money laundering chains</p>
        </div>
        <div className="flex gap-3">
            <button onClick={fetchNetworkData} className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm text-slate-300 font-medium transition flex items-center">
                <Activity size={16} className="mr-2" /> Refresh Network
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 h-[750px]">
        {/* Main Network Graph */}
        <div className="lg:col-span-3 bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden relative h-full">
           {loading ? (
              <div className="flex items-center justify-center h-full">
                  <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
           ) : (
              <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={onNodeClick}
                fitView
                className="bg-slate-900"
                minZoom={0.2}
              >
                <Controls className="bg-slate-800 border-slate-700 fill-slate-300 text-slate-300" />
                <MiniMap 
                    nodeColor={(n: any) => n.style?.borderColor as string} 
                    maskColor="rgba(15, 23, 42, 0.8)"
                    style={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                />
                <Background color="#334155" gap={20} size={1} />
              </ReactFlow>
           )}
           
           <div className="absolute top-4 left-4 z-10 hidden md:flex items-center space-x-4 bg-slate-900/90 p-3 rounded-xl border border-slate-700 backdrop-blur shadow-lg">
              <div className="flex items-center"><div className="w-4 h-4 rounded-full border-2 border-blue-500 bg-slate-800 mr-2"></div><span className="text-xs font-semibold text-slate-300">Normal</span></div>
              <div className="flex items-center"><div className="w-4 h-4 rounded-full border-2 border-amber-500 bg-slate-800 mr-2 shadow-[0_0_8px_rgba(245,158,11,0.4)]"></div><span className="text-xs font-semibold text-slate-300">Monitored</span></div>
              <div className="flex items-center"><div className="w-4 h-4 rounded-full border-2 border-red-500 bg-slate-800 mr-2 shadow-[0_0_8px_rgba(239,68,68,0.5)]"></div><span className="text-xs font-semibold text-slate-300">High Risk</span></div>
           </div>
        </div>

        {/* Sidebar Insights & Node Details */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 shadow-xl overflow-hidden flex flex-col h-full">
            <div className="p-4 border-b border-slate-700 font-bold text-slate-200 sticky top-0 bg-slate-800/90 backdrop-blur z-10 flex items-center shadow-sm">
                 {selectedNode ? 'Account Inspection' : 'Network Insights'}
            </div>
            
            <div className="p-4 flex-1 overflow-y-auto">
               <AnimatePresence mode="wait">
                 {selectedNode ? (
                    <motion.div 
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                        className="space-y-5"
                        key="inspector"
                    >
                        <div className="flex justify-between items-start">
                           <div>
                              <p className="text-xs text-slate-400 uppercase font-semibold tracking-wider">Account ID</p>
                              <h3 className="text-2xl font-bold text-slate-100 font-mono mt-1">{selectedNode.data.label}</h3>
                           </div>
                           <button onClick={() => setSelectedNode(null)} className="text-slate-400 hover:text-white bg-slate-700/50 hover:bg-slate-700 p-1.5 rounded-lg transition-colors">
                               <X size={18} />
                           </button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                           <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
                               <p className="text-xs text-slate-400 font-medium mb-1">Total Volume</p>
                               <p className="font-semibold text-indigo-400 text-lg">₹{selectedNode.data.amt.toLocaleString()}</p>
                           </div>
                           <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-700/50">
                               <p className="text-xs text-slate-400 font-medium mb-1">Transfers</p>
                               <p className="font-semibold text-slate-200 text-lg">{selectedNode.data.txs}</p>
                           </div>
                        </div>
                        
                        <div className="bg-slate-900/60 p-4 rounded-lg border border-slate-700/50">
                            <p className="text-xs text-slate-400 font-medium mb-3">Detected Risk Score</p>
                            <div className="flex items-center">
                               <div className="flex-1 h-2.5 bg-slate-800 rounded-full overflow-hidden mr-4 border border-slate-700">
                                   <div 
                                      className={`h-full ${selectedNode.data.risk >= 6 ? 'bg-red-500' : selectedNode.data.risk >= 4 ? 'bg-amber-500' : 'bg-blue-500'}`}
                                      style={{ width: `${Math.min(100, selectedNode.data.risk * 10)}%` }}
                                   ></div>
                               </div>
                               <span className={`font-bold ${selectedNode.data.risk >= 6 ? 'text-red-400' : selectedNode.data.risk >= 4 ? 'text-amber-400' : 'text-blue-400'}`}>
                                 {selectedNode.data.risk.toFixed(1)} / 10
                               </span>
                            </div>
                        </div>
                        
                        <div className="mt-6 pt-5 border-t border-slate-700/80">
                           <h4 className="text-sm font-semibold text-slate-300 mb-3 flex items-center uppercase tracking-wide"><Activity size={14} className="mr-2"/> Status Actions</h4>
                           <div className="space-y-3">
                               <button className="w-full py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/30 font-semibold rounded-lg transition-colors flex justify-center items-center">
                                   Freeze Account
                               </button>
                               <button className="w-full py-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border border-amber-500/30 font-semibold rounded-lg transition-colors flex justify-center items-center">
                                   Flag for Manual Review
                               </button>
                           </div>
                        </div>
                    </motion.div>
                 ) : (
                    <motion.div 
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                        className="space-y-6"
                        key="insights"
                    >
                        {insights?.hub_accounts?.length > 0 && (
                            <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl shadow-[0_0_15px_rgba(245,158,11,0.05)]">
                                <h4 className="text-amber-500 font-bold flex items-center mb-2">
                                    <AlertTriangle size={18} className="mr-2" /> Central Receivers (Hubs)
                                </h4>
                                <p className="text-xs text-amber-200/70 mb-4 leading-relaxed">Accounts demonstrating abnormally high incoming transaction density.</p>
                                <div className="space-y-2">
                                    {insights.hub_accounts.map((acc: string) => (
                                        <div key={acc} className="flex items-center justify-between text-sm bg-slate-900/60 px-3 py-2.5 border border-amber-500/20 rounded-lg">
                                            <span className="font-mono text-slate-200 font-medium">{acc}</span>
                                            <span className="text-[10px] uppercase tracking-wider font-bold bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded border border-amber-500/30">Hub</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {insights?.circular_transfers?.length > 0 && (
                            <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl shadow-[0_0_15px_rgba(239,68,68,0.05)] mt-4">
                                <h4 className="text-red-500 font-bold flex items-center mb-2">
                                    <AlertTriangle size={18} className="mr-2" /> Circular Money Trails
                                </h4>
                                <p className="text-xs text-red-200/70 mb-4 leading-relaxed">Accounts forming a closed loop, typical of complex laundering or layering phases.</p>
                                <div className="space-y-2">
                                    {insights.circular_transfers.map((chain: any, idx: number) => (
                                        <div key={idx} className="flex items-center text-xs bg-slate-900/60 px-3 py-2 border border-red-500/20 rounded-lg overflow-x-auto whitespace-nowrap">
                                            {chain.path.map((node: string, nIdx: number) => (
                                                <React.Fragment key={nIdx}>
                                                    <span className="font-mono text-slate-200 font-medium">{node}</span>
                                                    {nIdx < chain.path.length - 1 && <span className="mx-2 text-red-500">→</span>}
                                                </React.Fragment>
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        
                        <div className="bg-slate-900/60 p-5 rounded-xl border border-slate-700/50">
                             <h4 className="text-indigo-400 font-bold flex items-center mb-4">
                                  <Info size={18} className="mr-2" /> Explorer Guide
                             </h4>
                             <ul className="text-sm text-slate-300 space-y-4">
                                 <li className="flex items-start">
                                     <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 shrink-0 shadow-[0_0_5px_rgba(99,102,241,0.5)]"></div>
                                     <span className="leading-relaxed"><strong>Nodes</strong> represent distinct bank accounts processing transfers within the database.</span>
                                 </li>
                                 <li className="flex items-start">
                                     <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 shrink-0 shadow-[0_0_5px_rgba(99,102,241,0.5)]"></div>
                                     <span className="leading-relaxed"><strong>Edges</strong> map direct transactional histories, highlighting glowing red if flagged as fraudulent.</span>
                                 </li>
                                 <li className="flex items-start">
                                     <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 mr-3 shrink-0 shadow-[0_0_5px_rgba(99,102,241,0.5)]"></div>
                                     <span className="leading-relaxed">Click any node to freeze the account or access deep inspection metrics.</span>
                                 </li>
                             </ul>
                        </div>
                    </motion.div>
                 )}
               </AnimatePresence>
            </div>
        </div>
      </div>
    </div>
  );
}
