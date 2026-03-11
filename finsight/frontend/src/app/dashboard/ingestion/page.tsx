"use client";
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, FileJson, FileText, CheckCircle, Database } from 'lucide-react';

export default function DataIngestion() {
  const [dragActive, setDragActive] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [metadata, setMetadata] = useState<any>(null);

  const handleDrag = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: any) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setupFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: any) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      setupFile(e.target.files[0]);
    }
  };

  const setupFile = (f: File) => {
    setFile(f);
    setUploadSuccess(false);
    setMetadata({
      name: f.name,
      size: (f.size / 1024).toFixed(2) + ' KB',
      type: f.name.endsWith('.csv') ? 'CSV Document' : 'JSON Document',
      date: new Date().toLocaleString()
    });
  };

  const startUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    
    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://127.0.0.1:8000/api/data/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        setUploadSuccess(true);
      } else {
        const error = await response.json();
        alert(`Upload Failed: ${error.detail || 'Internal Server Error'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Network error during upload');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <h1 className="text-3xl font-bold">Data Ingestion Module</h1>
        <p className="text-slate-400">Upload CSV or JSON datasets</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div 
          className="lg:col-span-2 bg-slate-800 p-8 rounded-xl border border-slate-700 shadow-xl"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <div 
            className={`flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-xl transition-all ${dragActive ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-600 bg-slate-900/50 hover:bg-slate-900/80'}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <UploadCloud size={64} className={`mb-4 ${dragActive ? 'text-indigo-500' : 'text-slate-500'}`} />
            <h3 className="text-xl font-medium mb-2">Drag and drop your dataset here</h3>
            <p className="text-slate-400 mb-6 text-center">Supported formats: .csv, .json<br/>Max file size: 50MB</p>
            
            <label className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg cursor-pointer shadow-lg transition-all active:scale-[0.98]">
              Browse Files
              <input type="file" className="hidden" accept=".csv,.json" onChange={handleChange} />
            </label>
          </div>
        </motion.div>

        <motion.div 
          className="bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-xl"
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
        >
          <h3 className="text-lg font-semibold mb-4 border-b border-slate-700 pb-2">Dataset Metadata</h3>
          
          {file ? (
            <div className="space-y-6">
              <div className="flex items-center space-x-4 bg-slate-900 p-4 rounded-lg">
                {file.name.endsWith('.json') ? <FileJson size={32} className="text-amber-500"/> : <FileText size={32} className="text-emerald-500"/>}
                <div className="overflow-hidden">
                  <p className="font-medium truncate" title={file.name}>{file.name}</p>
                  <p className="text-sm text-slate-400">{metadata.size}</p>
                </div>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">File Type</span>
                  <span className="font-medium text-slate-200">{metadata.type}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Upload Date</span>
                  <span className="font-medium text-slate-200">{metadata.date}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-700">
                  <span className="text-slate-400">Estimated Rows</span>
                  <span className="font-medium text-slate-200">~ 24,500</span>
                </div>
              </div>

              {!uploadSuccess && (
                <button 
                  onClick={startUpload}
                  disabled={isUploading}
                  className={`w-full py-3 px-4 font-medium rounded-lg shadow-lg transition-all flex justify-center items-center ${isUploading ? 'bg-indigo-600/50 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700 text-white active:scale-[0.98]'}`}
                >
                  {isUploading ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: 'linear' }} className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full" />
                  ) : 'Process Dataset'}
                </button>
              )}

              <AnimatePresence>
                {uploadSuccess && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-start space-x-3"
                  >
                    <CheckCircle className="text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-emerald-400 text-sm">Upload Successful</h4>
                      <p className="text-xs text-slate-400 mt-1">Dataset has been loaded into staging tables. Head to ETL pipelines to process.</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-slate-500">
              <Database size={48} className="mb-4 opacity-50" />
              <p>No dataset selected</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
