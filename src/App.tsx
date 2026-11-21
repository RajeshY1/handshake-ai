import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard, PlusCircle, MessagesSquare, Bot, ShieldCheck,
  UserCheck, History, Code2, Handshake, Menu, X,
} from 'lucide-react';
import { Dashboard } from './views/Dashboard';
import { NewDeal } from './views/NewDeal';
import { NegotiationSandbox } from './views/NegotiationSandbox';
import { SalesTwinConfig } from './views/SalesTwinConfig';
import { ComplianceSecurity } from './views/ComplianceSecurity';
import { HumanHandoff } from './views/HumanHandoff';
import { DealHistory } from './views/DealHistory';
import { ApiIntegrations } from './views/ApiIntegrations';

export type ViewId =
  | 'dashboard' | 'new-deal' | 'sandbox' | 'sales-twin'
  | 'compliance' | 'handoff' | 'history' | 'api';

const NAV: { id: ViewId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'new-deal', label: 'New Customer Deal', icon: PlusCircle },
  { id: 'sandbox', label: 'Negotiation Sandbox', icon: MessagesSquare },
  { id: 'sales-twin', label: 'Sales Twin Configuration', icon: Bot },
  { id: 'compliance', label: 'Compliance & Security', icon: ShieldCheck },
  { id: 'handoff', label: 'Human Handoff', icon: UserCheck },
  { id: 'history', label: 'Deal History', icon: History },
  { id: 'api', label: 'API & Integrations', icon: Code2 },
];

function App() {
  const [view, setView] = useState<ViewId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeDealId, setActiveDealId] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const navigate = useCallback((v: ViewId, dealId?: string) => {
    setView(v);
    if (dealId) setActiveDealId(dealId);
    setSidebarOpen(false);
    setRefreshKey(k => k + 1);
  }, []);

  useEffect(() => {
    setRefreshKey(k => k + 1);
  }, [view]);

  const renderView = () => {
    switch (view) {
      case 'dashboard': return <Dashboard key={refreshKey} navigate={navigate} />;
      case 'new-deal': return <NewDeal key={refreshKey} navigate={navigate} />;
      case 'sandbox': return <NegotiationSandbox key={refreshKey} navigate={navigate} activeDealId={activeDealId} setActiveDealId={setActiveDealId} />;
      case 'sales-twin': return <SalesTwinConfig key={refreshKey} />;
      case 'compliance': return <ComplianceSecurity key={refreshKey} />;
      case 'handoff': return <HumanHandoff key={refreshKey} navigate={navigate} />;
      case 'history': return <DealHistory key={refreshKey} navigate={navigate} />;
      case 'api': return <ApiIntegrations key={refreshKey} />;
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 flex">
      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-navy-900 border-r border-navy-800 flex flex-col transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-navy-800">
          <div className="w-9 h-9 rounded-lg bg-accent-600 flex items-center justify-center shrink-0">
            <Handshake className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-tight">Handshake AI</p>
            <p className="text-navy-500 text-xs">A2A Negotiation CRM</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-accent-600/15 text-accent-400' : 'text-navy-400 hover:text-navy-100 hover:bg-navy-800'}`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="px-5 py-4 border-t border-navy-800">
          <p className="text-navy-600 text-[11px] leading-relaxed">Where AI Agents Negotiate. Humans Close.</p>
          <p className="text-navy-700 text-[10px] mt-1">DEMO MODE — Simulated agents</p>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-20 bg-navy-950/80 backdrop-blur border-b border-navy-800 px-4 lg:px-8 py-3.5 flex items-center gap-3">
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden text-navy-400 hover:text-white">
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <h1 className="text-lg font-semibold text-white">
            {NAV.find(n => n.id === view)?.label}
          </h1>
        </header>
        <main className="p-4 lg:p-8 max-w-7xl mx-auto">
          {renderView()}
        </main>
      </div>
    </div>
  );
}

export default App;
