"use client";
import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Database, Activity, BarChart3, ShieldAlert, Settings, Menu, LogOut, Network } from 'lucide-react';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Data Ingestion', path: '/dashboard/ingestion', icon: Database },
  { name: 'ETL Pipelines', path: '/dashboard/etl', icon: Activity },
  { name: 'Analytics', path: '/dashboard/analytics', icon: BarChart3 },
  { name: 'Risk Monitoring', path: '/dashboard/risk', icon: ShieldAlert },
  { name: 'Fraud Network', path: '/dashboard/network', icon: Network },
  { name: 'Settings', path: '/dashboard/settings', icon: Settings },
];

export default function Sidebar() {
  const [isOpen, setIsOpen] = useState(true);
  const pathname = usePathname();

  return (
    <motion.div 
      initial={{ width: 250 }}
      animate={{ width: isOpen ? 250 : 80 }}
      className="bg-slate-800 border-r border-slate-700 flex flex-col justify-between shrink-0 sticky top-0"
      style={{ minHeight: '100vh', height: '100vh' }}
    >
      <div>
        <div className="flex items-center justify-between p-4 h-16 border-b border-slate-700">
          {isOpen && <motion.span initial={{opacity:0}} animate={{opacity:1}} className="text-xl font-bold text-indigo-400 bg-clip-text">FinSight</motion.span>}
          <button onClick={() => setIsOpen(!isOpen)} className="text-slate-400 hover:text-white transition-colors ml-auto">
            <Menu size={24} />
          </button>
        </div>
        
        <nav className="p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.path || pathname.startsWith(item.path + '/');
            const Icon = item.icon;
            
            return (
              <Link key={item.path} href={item.path}>
                <div className={`flex items-center p-3 rounded-lg cursor-pointer transition-all duration-200 mt-1 ${isActive ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'}`}>
                  <Icon size={22} className="min-w-[22px]" />
                  {isOpen && (
                    <motion.span initial={{opacity:0}} animate={{opacity:1}} transition={{duration: 0.2}} className="ml-4 font-medium whitespace-nowrap">
                      {item.name}
                    </motion.span>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
      
      <div className="p-4 border-t border-slate-700">
        <Link href="/login">
            <div className={`flex items-center p-3 rounded-lg cursor-pointer text-slate-400 hover:bg-red-900/30 hover:text-red-400 transition-all duration-200`}>
                <LogOut size={22} className="min-w-[22px]" />
                {isOpen && <span className="ml-4 font-medium">Logout</span>}
            </div>
        </Link>
      </div>
    </motion.div>
  );
}
