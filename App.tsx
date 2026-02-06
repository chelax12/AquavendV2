
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Menu, 
  X, 
  LogOut, 
  Droplets, 
  ShieldCheck,
  Mail,
  Lock,
  ArrowRight,
  Download,
  RefreshCw,
  AlertCircle,
  CloudLightning,
  Activity,
  BarChart2
} from 'lucide-react';
import { Section, VendoState, HistoryEntry } from './types';
import { NAV_ITEMS } from './constants';
import { Dashboard } from './components/Dashboard';
import { supabase } from './lib/supabase';

const INITIAL_STATE: VendoState = {
  coins: { p1: 0, p5: 0, p10: 0 },
  waterLevel: 0,
  systemAlerts: 'Connecting...',
  lastUpdated: 'Connecting...',
  history: [],
};

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeSection, setActiveSection] = useState<Section>(Section.DASHBOARD);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [state, setState] = useState<VendoState>(INITIAL_STATE);
  const [isDbConnected, setIsDbConnected] = useState(false);

  const fetchMachineStatus = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('machine_status')
        .select('*')
        .eq('id', 1)
        .single();

      if (error) throw error;

      if (data) {
        setState(prev => ({
          ...prev,
          waterLevel: data.water_level,
          systemAlerts: data.system_alerts || 'Operational',
          coins: {
            p1: data.p1_count || 0,
            p5: data.p5_count || 0,
            p10: data.p10_count || 0
          },
          lastUpdated: new Date(data.updated_at).toLocaleTimeString()
        }));
        setIsDbConnected(true);
      }
    } catch (err) {
      console.error('Initial fetch error:', err);
      setIsDbConnected(false);
    }
  }, []);

  const fetchHistory = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      if (data) {
        const mappedHistory: HistoryEntry[] = data.map(item => ({
          id: item.id,
          date: new Date(item.created_at).toLocaleString(),
          p1: item.p1,
          p5: item.p5,
          p10: item.p10,
          total: item.total
        }));
        setState(prev => ({ ...prev, history: mappedHistory }));
      }
    } catch (err) {
      console.error('History fetch error:', err);
    }
  }, []);

  useEffect(() => {
    const logged = localStorage.getItem('vendo_logged_in');
    if (logged === 'true') setIsLoggedIn(true);

    fetchMachineStatus();
    fetchHistory();

    const channel = supabase
      .channel('machine-realtime-monitor')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'machine_status', filter: 'id=eq.1' },
        (payload) => {
          const data = payload.new as any;
          if (data) {
            setState(prev => ({
              ...prev,
              waterLevel: data.water_level,
              systemAlerts: data.system_alerts || 'Operational',
              coins: {
                p1: data.p1_count,
                p5: data.p5_count,
                p10: data.p10_count
              },
              lastUpdated: new Date().toLocaleTimeString()
            }));
            setIsDbConnected(true);
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'audit_logs' },
        () => fetchHistory()
      )
      .subscribe((status) => {
        setIsDbConnected(status === 'SUBSCRIBED');
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchMachineStatus, fetchHistory]);

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('vendo_logged_in');
  };

  const exportHistory = useCallback(() => {
    const csvContent = "data:text/csv;charset=utf-8," 
      + "Date,P1,P5,P10,Total\n"
      + state.history.map(e => `${e.date},${e.p1},${e.p5},${e.p10},${e.total}`).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `audit_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [state.history]);

  const getWaterUIStatus = () => {
    const level = state.waterLevel;
    if (level <= 0) return { label: 'EMPTY', color: 'text-red-600 bg-red-100', icon: <AlertCircle size={18} /> };
    if (level < 20) return { label: 'LOW LEVEL (10%)', color: 'text-red-500 bg-red-50', icon: <AlertCircle size={18} /> };
    if (level < 60) return { label: 'MODERATE (50%)', color: 'text-orange-600 bg-orange-100', icon: <Activity size={18} /> };
    return { label: 'FULL (100%)', color: 'text-emerald-600 bg-emerald-100', icon: <ShieldCheck size={18} /> };
  };

  const renderSection = () => {
    switch (activeSection) {
      case Section.DASHBOARD:
        return <Dashboard state={state} onReset={fetchMachineStatus} onExport={exportHistory} />;
      case Section.WATER:
        const statusInfo = getWaterUIStatus();
        return (
          <div className="space-y-6 animate-in fade-in duration-500">
            <h1 className="text-2xl font-bold text-slate-800">Water Level Monitoring</h1>
            <div className="bg-white p-6 md:p-10 rounded-3xl border border-slate-200 shadow-sm w-full max-w-md mx-auto">
              <div className="flex justify-between items-center mb-10">
                <span className="text-lg font-bold text-slate-700">Storage Tank</span>
                <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>
              <div className="relative w-32 h-56 md:w-40 md:h-64 mx-auto">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-3 bg-slate-300 rounded-t-lg z-10 shadow-sm"></div>
                <div className="absolute top-3 w-full h-[85%] bg-slate-100 rounded-t-[2rem] rounded-b-[1.2rem] overflow-hidden shadow-inner border-2 border-slate-200 flex items-end">
                  <div 
                    className={`w-full transition-all duration-300 ease-in-out relative ${state.waterLevel >= 60 ? 'bg-gradient-to-t from-blue-600 to-cyan-400' : state.waterLevel >= 20 ? 'bg-gradient-to-t from-orange-500 to-yellow-300' : 'bg-gradient-to-t from-red-600 to-red-400'}`}
                    style={{ height: `${state.waterLevel}%` }}
                  >
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white font-black text-2xl drop-shadow-lg">
                      {state.waterLevel}%
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-8 text-center p-5 rounded-2xl bg-slate-50 border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">SYSTEM THRESHOLD</p>
                <div className={`text-xl font-black ${statusInfo.color.split(' ')[0]} flex items-center justify-center gap-2`}>
                   {statusInfo.icon}
                   {statusInfo.label}
                </div>
              </div>
            </div>
          </div>
        );
      case Section.SALES:
        const { p1, p5, p10 } = state.coins;
        const currentMachineValue = (p1 * 1) + (p5 * 5) + (p10 * 10);
        
        // --- STRICT CALENDAR RESET LOGIC ---
        const now = new Date();
        
        // Start of Today (Midnight)
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        // Start of Calendar Week (This Sunday)
        const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
        
        // Start of Calendar Month (1st)
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Sales = Past Logs + Current uncollected coins
        const dailySum = state.history
          .filter(h => new Date(h.date) >= startOfToday)
          .reduce((sum, h) => sum + h.total, 0) + currentMachineValue;

        const weeklySum = state.history
          .filter(h => new Date(h.date) >= startOfWeek)
          .reduce((sum, h) => sum + h.total, 0) + currentMachineValue;

        const monthlySum = state.history
          .filter(h => new Date(h.date) >= startOfMonth)
          .reduce((sum, h) => sum + h.total, 0) + currentMachineValue;

        const calcPercentage = (val: number) => {
          if (currentMachineValue === 0) return 0;
          return Math.round((val / currentMachineValue) * 100);
        };

        const rows = [
          { name: '₱1 Coins', count: p1, value: p1 * 1, perc: calcPercentage(p1 * 1) },
          { name: '₱5 Coins', count: p5, value: p5 * 5, perc: calcPercentage(p5 * 5) },
          { name: '₱10 Coins', count: p10, value: p10 * 10, perc: calcPercentage(p10 * 10) },
        ];

        return (
          <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-2xl font-bold text-slate-800">Sales Report</h1>
              <div className="flex gap-2">
                <button onClick={exportHistory} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm">
                  <Download size={16} /> Export
                </button>
                <button onClick={fetchMachineStatus} className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors shadow-sm">
                  <RefreshCw size={16} /> Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { label: 'Daily Total', value: dailySum, icon: <BarChart2 size={20} className="text-blue-600" />, bg: 'bg-blue-50' },
                { label: 'Weekly Total', value: weeklySum, icon: <BarChart2 size={20} className="text-emerald-600" />, bg: 'bg-emerald-50' },
                { label: 'Monthly Total', value: monthlySum, icon: <BarChart2 size={20} className="text-purple-600" />, bg: 'bg-purple-50' },
              ].map((card, i) => (
                <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center transition-transform hover:scale-[1.02]">
                  <div>
                    <p className="text-slate-500 text-sm font-medium mb-1">{card.label}</p>
                    <p className="text-2xl font-black text-blue-700">₱{card.value}</p>
                  </div>
                  <div className={`p-3 rounded-xl ${card.bg}`}>{card.icon}</div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-100">
                <h2 className="text-lg font-bold text-slate-800">Coin Breakdown (Current)</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/50">
                    <tr>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Denomination</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">Count</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-center">Value</th>
                      <th className="px-6 py-4 text-xs font-semibold text-slate-400 uppercase tracking-wider text-right">Percentage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 text-sm font-bold text-slate-700">{row.name}</td>
                        <td className="px-6 py-4 text-sm text-slate-600 text-center">{row.count}</td>
                        <td className="px-6 py-4 text-sm text-slate-600 text-center">₱{row.value}</td>
                        <td className="px-6 py-4 text-sm text-slate-500 text-right">{row.perc}%</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-50/30">
                      <td className="px-6 py-4 text-sm font-black text-slate-800">Total</td>
                      <td className="px-6 py-4 text-sm font-black text-slate-800 text-center">{p1 + p5 + p10}</td>
                      <td className="px-6 py-4 text-sm font-black text-blue-600 text-center">₱{currentMachineValue}</td>
                      <td className="px-6 py-4 text-sm font-black text-slate-800 text-right">100%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      case Section.HISTORY:
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-slate-800">Archive</h1>
            <div className="bg-white p-12 text-center rounded-3xl border-2 border-dashed border-slate-200">
              <CloudLightning className="mx-auto text-slate-300 mb-4" size={48} />
              <p className="text-slate-500 font-medium">Archive history is being synchronized from Cloud Nodes...</p>
            </div>
          </div>
        );
      case Section.SETTINGS:
        return (
          <div className="space-y-6">
            <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
               <p className="text-slate-600">System Node: <span className="font-mono text-blue-600">balupejwxcvctjycpige</span></p>
               <p className="text-slate-600 mt-2">Remote Access: <span className="text-emerald-500 font-bold">ENABLED</span></p>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          <div className="p-8 flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-100">
              <Droplets size={24} />
            </div>
            <h2 className="font-black text-slate-800 tracking-tight text-lg">WATER VENDO</h2>
          </div>
          <nav className="flex-1 px-4 space-y-1">
            {NAV_ITEMS.map((item) => (
              <button 
                key={item.id} 
                onClick={() => { setActiveSection(item.id as Section); setIsSidebarOpen(false); }} 
                className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all ${activeSection === item.id ? 'bg-blue-600 text-white font-bold shadow-md shadow-blue-100' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                {item.icon}
                <span className="text-[15px]">{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="p-4 border-t border-slate-100 mt-auto">
            <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-red-50 text-red-600 font-bold text-sm rounded-xl hover:bg-red-100 transition-colors border border-red-100">
              <LogOut size={18} /> Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 lg:ml-72 flex flex-col min-h-screen">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-4 flex items-center justify-between">
          <button onClick={() => setIsSidebarOpen(true)} className="lg:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg">
            <Menu size={24} />
          </button>
          <div className="flex items-center gap-4 ml-auto">
            <div className={`w-2 h-2 rounded-full ${isDbConnected ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
            <span className={`text-[11px] font-black uppercase tracking-widest ${isDbConnected ? 'text-emerald-600' : 'text-red-600'}`}>
              {isDbConnected ? 'Live Connection' : 'Sync Error'}
            </span>
          </div>
        </header>
        <div className="p-8 flex-1 max-w-5xl mx-auto w-full">
          {renderSection()}
        </div>
      </main>
    </div>
  );
};

export default App;
