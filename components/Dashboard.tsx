
import React from 'react';
import { StatsCard } from './StatsCard';
import { Coins, DollarSign, Droplets, AlertTriangle, Activity } from 'lucide-react';
import { VendoState } from '../types';

interface DashboardProps {
  state: VendoState;
  onReset: () => void;
  onExport: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ state, onReset, onExport }) => {
  const { p1, p5, p10 } = state.coins;
  const totalEarnings = (p1 * 1) + (p5 * 5) + (p10 * 10);
  const totalCoins = p1 + p5 + p10;

  // 3-level request:
  // 1. Full (100%) -> Above 60%
  // 2. Moderate (50%) -> Below 60%
  // 3. Low (10%) -> Below 20%
  const getWaterStatus = () => {
    const level = state.waterLevel;
    if (level <= 0) return { label: 'Empty', color: 'text-red-600', bg: 'bg-red-100' };
    if (level < 20) return { label: 'Low (10%)', color: 'text-red-500', bg: 'bg-red-50' };
    if (level < 60) return { label: 'Moderate (50%)', color: 'text-orange-600', bg: 'bg-orange-100' };
    return { label: 'Full (100%)', color: 'text-emerald-600', bg: 'bg-emerald-100' };
  };

  const status = getWaterStatus();

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Operational Overview</h1>
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100">
              <Activity size={12} className="animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest">Live Sync Active</span>
            </div>
          </div>
          <p className="text-sm text-slate-500 font-medium">Remote Sync: <span className="text-blue-600 font-bold">{state.lastUpdated}</span></p>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          title="₱1 Coins" 
          value={p1} 
          subtitle={`₱${p1 * 1} Subtotal`} 
          icon={<Coins className="text-blue-600" />} 
          iconBgColor="bg-blue-100" 
          textColor="text-blue-600" 
        />
        <StatsCard 
          title="₱5 Coins" 
          value={p5} 
          subtitle={`₱${p5 * 5} Subtotal`} 
          icon={<Coins className="text-emerald-600" />} 
          iconBgColor="bg-emerald-100" 
          textColor="text-emerald-600" 
        />
        <StatsCard 
          title="₱10 Coins" 
          value={p10} 
          subtitle={`₱${p10 * 10} Subtotal`} 
          icon={<Coins className="text-violet-600" />} 
          iconBgColor="bg-violet-100" 
          textColor="text-violet-600" 
        />
        <StatsCard 
          title="Total Yield" 
          value={`₱${totalEarnings}`} 
          subtitle={`${totalCoins} coins total`} 
          icon={<DollarSign className="text-amber-600" />} 
          iconBgColor="bg-amber-100" 
          textColor="text-amber-600" 
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <StatsCard 
          title="Tank Status" 
          value={`${state.waterLevel}%`} 
          subtitle={status.label} 
          icon={<Droplets className={status.color} />} 
          iconBgColor={status.bg} 
          textColor={status.color} 
        />
        <StatsCard 
          title="System Alerts" 
          value={status.label.toUpperCase()} 
          subtitle={state.systemAlerts} 
          icon={<AlertTriangle className={state.waterLevel < 20 ? "text-red-600" : "text-emerald-600"} />} 
          iconBgColor={state.waterLevel < 20 ? "bg-red-100" : "bg-emerald-100"} 
          textColor={state.waterLevel < 20 ? "text-red-600" : "text-emerald-600"} 
        />
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-3">
          <button onClick={onExport} className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all text-sm font-bold shadow-lg shadow-blue-100">
            Download Collection Report
          </button>
      </div>
    </div>
  );
};
