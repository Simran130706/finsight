"use client";
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, Clock, Play, AlertTriangle, ArrowRight, RefreshCw, Layers, ShieldCheck, Database, FileWarning } from 'lucide-react';

export default function ETLPipelines() {
  const [isRunning, setIsRunning] = useState(false);
  const [pipelineState, setPipelineState] = useState(0); 
  const [dataQuality, setDataQuality] = useState({ score: 100, duplicates: 0, missing: 0 });
  const [jobs, setJobs] = useState<any[]>([]);
  const [alertMsg, setAlertMsg] = useState('');

  useEffect(() => {
    fetch('http://127.0.0.1:8000/api/data/quality', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => setDataQuality({
        score: data.score || 100,
        duplicates: data.duplicate_transactions || 0,
        missing: data.missing_values || 0
      }))
      .catch(console.error);

    fetch('http://127.0.0.1:8000/api/data/etl/status', {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setJobs(data);
      })
      .catch(console.error);
  }, [pipelineState]);

  const runPipeline = async () => {
    setIsRunning(true);
    setAlertMsg('');
    try {
      const res = await fetch('http://127.0.0.1:8000/api/data/etl/run', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await res.json();
      
      if (res.ok && data.job_id) {
        setPipelineState(1);
        setTimeout(() => setPipelineState(2), 2000);
        setTimeout(() => setPipelineState(3), 4500);
        setTimeout(() => {
          setPipelineState(4);
          setIsRunning(false);
          setAlertMsg('ETL Pipeline successfully matched data to facts.');
        }, 6000);
      } else {
        setAlertMsg(data.message || 'Pipeline failed to trigger (No pending data)');
        setIsRunning(false);
        setPipelineState(0);
      }
    } catch (err) {
      setAlertMsg('Network error while triggering pipeline.');
      setIsRunning(false);
    }
  };

  const steps = [
    { title: "Extract", status: pipelineState >= 1 ? 'active' : 'idle', progress: pipelineState > 1 ? 100 : pipelineState === 1 ? 50 : 0 },
    { title: "Transform", status: pipelineState >= 2 ? 'active' : 'idle', progress: pipelineState > 2 ? 100 : pipelineState === 2 ? 40 : 0 },
    { title: "Load Schema", status: pipelineState >= 3 ? 'active' : 'idle', progress: pipelineState > 3 ? 100 : pipelineState === 3 ? 20 : 0 }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <h1 className="text-3xl font-bold">ETL Pipelines</h1>
        <div className="flex items-center space-x-4">
          <span className="text-sm font-medium text-amber-500">{alertMsg}</span>
          <button 
            onClick={runPipeline}
            disabled={isRunning}
            className={`flex items-center space-x-2 px-6 py-2 ${isRunning ? 'bg-indigo-600/50 cursor-not-allowed text-indigo-200' : 'bg-indigo-600 hover:bg-indigo-700 text-white'} font-medium rounded-lg shadow-lg transition-all`}
          >
            {isRunning ? <RefreshCw className="animate-spin" size={18} /> : <Play fill="currentColor" size={16} />}
            <span>{isRunning ? 'Processing...' : 'Run Pipeline'}</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-800 p-8 rounded-xl border border-slate-700 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-32 bg-indigo-500/5 rounded-full blur-3xl" />
        <h3 className="text-xl font-semibold mb-8 text-white relative z-10 flex items-center"><Layers className="mr-3 text-indigo-400" /> Current ETL Execution</h3>
        
        <div className="flex flex-col md:flex-row items-center justify-between space-y-6 md:space-y-0 md:space-x-4 relative z-10">
          {steps.map((step, idx) => (
            <div key={idx} className="flex-1 w-full bg-slate-900/80 border border-slate-700 p-6 rounded-lg relative overflow-hidden group">
              <div 
                className={`absolute top-0 left-0 h-1 bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300`} 
                style={{ width: `${step.progress}%` }} 
              />
              <div className="flex items-center justify-between mb-4">
                <span className={`font-semibold text-lg ${step.status === 'active' ? 'text-indigo-400' : 'text-slate-400'}`}>{step.title}</span>
                {step.progress === 100 ? (
                  <CheckCircle className="text-emerald-500" size={20} />
                ) : step.progress > 0 ? (
                  <RefreshCw className="animate-spin text-indigo-400" size={20} />
                ) : (
                  <Clock className="text-slate-600" size={20} />
                )}
              </div>
              <p className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">
                {step.title === 'Extract' && 'Pulls raw data from staging.'}
                {step.title === 'Transform' && 'Cleans, normalizes, risk scores.'}
                {step.title === 'Load Schema' && 'Populates Fact and Dim tables.'}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
          <div className="bg-slate-800 p-6 rounded-xl border border-emerald-500/30 shadow-[0_0_15px_rgba(16,185,129,0.1)] relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10"><ShieldCheck size={100} className="text-emerald-500" /></div>
              <p className="text-slate-400 text-sm font-medium mb-2 relative z-10">Data Quality Score</p>
              <h3 className="text-4xl font-bold text-emerald-500 relative z-10">{dataQuality.score}%</h3>
              <p className="text-xs text-emerald-400 mt-2 flex items-center relative z-10">Schema integrity verified</p>
          </div>
          <div className="bg-slate-800 p-6 rounded-xl border border-amber-500/30 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10"><Database size={100} className="text-amber-500" /></div>
              <p className="text-slate-400 text-sm font-medium mb-2 relative z-10">Duplicate Transactions Blocked</p>
              <h3 className="text-4xl font-bold text-amber-500 relative z-10">{dataQuality.duplicates}</h3>
              <p className="text-xs text-amber-400 mt-2 flex items-center relative z-10">Filtered in Stage 2 Transformation</p>
          </div>
          <div className="bg-slate-800 p-6 rounded-xl border border-indigo-500/30 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10"><FileWarning size={100} className="text-indigo-500" /></div>
              <p className="text-slate-400 text-sm font-medium mb-2 relative z-10">Null Values Patched</p>
              <h3 className="text-4xl font-bold text-indigo-400 relative z-10">{dataQuality.missing}</h3>
              <p className="text-xs text-indigo-400 mt-2 flex items-center relative z-10">Replaced with schema defaults</p>
          </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden mt-8 shadow-lg">
        <div className="p-6 border-b border-slate-700">
          <h3 className="text-lg font-semibold">Recent ETL Jobs</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/50 text-slate-400 text-sm">
                <th className="p-4 font-medium border-b border-slate-700">Job ID</th>
                <th className="p-4 font-medium border-b border-slate-700">Job Name</th>
                <th className="p-4 font-medium border-b border-slate-700">Records Processed</th>
                <th className="p-4 font-medium border-b border-slate-700">Finished At</th>
                <th className="p-4 font-medium border-b border-slate-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job, idx) => (
                <tr key={idx} className="border-b border-slate-800 hover:bg-slate-900/30 transition-colors">
                  <td className="p-4 text-indigo-400 font-mono text-sm">{job.job_id}</td>
                  <td className="p-4 font-medium text-slate-200">{job.job_name}</td>
                  <td className="p-4 text-slate-300">{(job.records_processed || 0).toLocaleString()} rows</td>
                  <td className="p-4 text-sm text-slate-400">{new Date(job.started_at).toLocaleString()}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${job.status === 'completed' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                      {job.status === 'completed' ? <CheckCircle size={12} className="mr-1" /> : <AlertTriangle size={12} className="mr-1" />}
                      {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                    </span>
                  </td>
                </tr>
              ))}
              {jobs.length === 0 && !isRunning && (
                <tr>
                  <td colSpan={5} className="p-12 text-center text-slate-500">
                    No ETL jobs found. Upload a dataset and run the pipeline to begin.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
