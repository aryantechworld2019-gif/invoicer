import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Plus, Search, FileText, Users, LayoutDashboard, Settings, Trash2,
  ChevronRight, CheckCircle2, Clock, AlertCircle, Menu, X,
  Wallet, Pencil, Phone, Mail, MapPin, Hash, Eye, Printer, ArrowLeft, Save,
  Receipt, Upload, ShieldCheck, Ban, AlertTriangle,
  TrendingUp, DollarSign, Calendar, Loader2
} from 'lucide-react';
import { companiesApi, clientsApi, invoicesApi } from './api';

// ─────────────────────────────────────────────────────────────────
// Utilities
// ─────────────────────────────────────────────────────────────────
const fmt = (n) =>
  Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// ─────────────────────────────────────────────────────────────────
// Toast
// ─────────────────────────────────────────────────────────────────
function Toast({ message, type = 'success', onClose }) {
  const cbRef = useRef(onClose);
  useEffect(() => { cbRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const t = setTimeout(() => cbRef.current(), 3500);
    return () => clearTimeout(t);
  }, []); // ← stable: never re-registers

  const cfg = {
    success: { cls: 'bg-emerald-50 border-emerald-200', Icon: CheckCircle2, ic: 'text-emerald-500' },
    error:   { cls: 'bg-red-50 border-red-200',         Icon: AlertCircle,  ic: 'text-red-500' },
    warning: { cls: 'bg-amber-50 border-amber-200',     Icon: AlertTriangle,ic: 'text-amber-500' },
  }[type];

  return (
    <div className={`fixed top-6 right-6 z-[200] ${cfg.cls} border-2 rounded-2xl p-4 shadow-2xl max-w-md`}>
      <div className="flex items-center gap-3">
        <cfg.Icon size={20} className={cfg.ic} />
        <p className="text-sm font-bold text-slate-800">{message}</p>
        <button onClick={onClose} className="ml-auto text-slate-400 hover:text-slate-600"><X size={18} /></button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Loading Spinner
// ─────────────────────────────────────────────────────────────────
function Spinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4 text-slate-400">
      <Loader2 size={40} className="animate-spin text-blue-500" />
      <p className="text-sm font-bold">{label}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Empty State
// ─────────────────────────────────────────────────────────────────
function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20">
      <div className="w-24 h-24 bg-slate-100 rounded-3xl flex items-center justify-center text-slate-400 mb-6">{icon}</div>
      <h3 className="text-xl font-black text-slate-800 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 mb-6 max-w-sm text-center">{description}</p>
      {action}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Root App — data fetching lives here
// ─────────────────────────────────────────────────────────────────
export default function App() {
  // ── Server data ──────────────────────────────────────────
  const [companies, setCompanies]     = useState([]);
  const [clients,   setClients]       = useState([]);
  const [invoices,  setInvoices]      = useState([]);
  const [stats,     setStats]         = useState({ total: 0, paid: 0, pending: 0, count: 0 });

  // ── UI state ─────────────────────────────────────────────
  const [activeCompanyId, setActiveCompanyId] = useState(null);
  const [view,            setView]            = useState('dashboard');
  const [loading,         setLoading]         = useState(true);
  const [toast,           setToast]           = useState(null);

  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient,     setEditingClient]     = useState(null);
  const [editingInvoice,    setEditingInvoice]     = useState(null);
  const [previewingInvoice, setPreviewingInvoice] = useState(null);
  const [deleteModal,       setDeleteModal]       = useState({ show: false, type: null, id: null });
  const [isSidebarOpen,     setIsSidebarOpen]     = useState(true);

  // ── Derived ───────────────────────────────────────────────
  const activeCompany  = useMemo(() => companies.find(c => c._id === activeCompanyId), [companies, activeCompanyId]);
  const tenantClients  = useMemo(() => clients.filter(c => c.companyId === activeCompanyId), [clients, activeCompanyId]);
  const tenantInvoices = useMemo(() => invoices.filter(i => i.companyId === activeCompanyId), [invoices, activeCompanyId]);

  // ── Toast helper ──────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => setToast({ message, type }), []);

  // ── Initial load: fetch companies ─────────────────────────
  useEffect(() => {
    (async () => {
      try {
        const data = await companiesApi.list();
        setCompanies(data);
        if (data.length) setActiveCompanyId(data[0]._id);
      } catch (err) {
        showToast('Failed to connect to server: ' + err.message, 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ── Fetch clients + invoices + stats when company changes ─
  useEffect(() => {
    if (!activeCompanyId) return;
    (async () => {
      setLoading(true);
      try {
        const [c, inv, st] = await Promise.all([
          clientsApi.list(activeCompanyId),
          invoicesApi.list(activeCompanyId),
          invoicesApi.stats(activeCompanyId),
        ]);
        setClients(c);
        setInvoices(inv);
        setStats(st);
      } catch (err) {
        showToast('Error loading data: ' + err.message, 'error');
      } finally {
        setLoading(false);
      }
    })();
  }, [activeCompanyId]);

  // ── Refresh helpers ───────────────────────────────────────
  const refreshClients = async () => {
    const data = await clientsApi.list(activeCompanyId);
    setClients(data);
  };

  const refreshInvoices = async () => {
    const [inv, st] = await Promise.all([
      invoicesApi.list(activeCompanyId),
      invoicesApi.stats(activeCompanyId),
    ]);
    setInvoices(inv);
    setStats(st);
  };

  // ── CRUD handlers ─────────────────────────────────────────
  const handleSaveInvoice = async (invoiceData) => {
    try {
      if (editingInvoice) {
        await invoicesApi.update(editingInvoice._id, invoiceData);
        showToast('Invoice updated successfully!');
      } else {
        await invoicesApi.create({ ...invoiceData, companyId: activeCompanyId });
        showToast('Invoice created successfully!');
      }
      await Promise.all([refreshInvoices(), refreshClients()]);
      setEditingInvoice(null);
      setView('invoices');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveCompany = async (updatedCompany) => {
    try {
      const saved = await companiesApi.update(updatedCompany._id, updatedCompany);
      setCompanies(prev => prev.map(c => c._id === saved._id ? saved : c));
      showToast('Company settings saved!');
      setView('dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSaveClient = async (clientData) => {
    try {
      if (editingClient) {
        const updated = await clientsApi.update(editingClient._id, clientData);
        setClients(prev => prev.map(c => c._id === updated._id ? updated : c));
        showToast('Client updated successfully!');
      } else {
        const newClient = await clientsApi.create({ ...clientData, companyId: activeCompanyId });
        setClients(prev => [...prev, newClient]);
        showToast('Client added successfully!');
      }
      setIsClientModalOpen(false);
      setEditingClient(null);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const triggerDelete = (type, id) => setDeleteModal({ show: true, type, id });

  const executeDelete = async () => {
    const { type, id } = deleteModal;
    setDeleteModal({ show: false, type: null, id: null });
    try {
      if (type === 'client') {
        await clientsApi.delete(id, true);
        showToast('Client and all invoices deleted');
        await Promise.all([refreshClients(), refreshInvoices()]);
      } else if (type === 'invoice') {
        await invoicesApi.delete(id);
        showToast('Invoice deleted');
        await Promise.all([refreshInvoices(), refreshClients()]);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // ─────────────────────────────────────────────────────────
  if (loading && !companies.length) return (
    <div className="h-screen flex items-center justify-center bg-slate-50">
      <div className="text-center">
        <Loader2 size={56} className="animate-spin text-blue-500 mx-auto mb-4" />
        <p className="font-black text-slate-700 text-lg">Connecting to MongoDB…</p>
        <p className="text-slate-400 text-sm mt-1">mongodb://localhost:27017/invoicer_db</p>
      </div>
    </div>
  );

  if (!activeCompany) return (
    <div className="h-screen flex items-center justify-center bg-slate-50">
      <EmptyState
        icon={<AlertCircle size={40} />}
        title="No companies found"
        description="Your MongoDB database is empty. Add a company to get started."
        action={
          <button
            onClick={async () => {
              try {
                const c = await companiesApi.create({
                  name: 'My Company', email: 'admin@example.com',
                  phone: '+91 00000 00000', logo: 'MC', address: 'India',
                });
                setCompanies([c]);
                setActiveCompanyId(c._id);
              } catch (err) { showToast(err.message, 'error'); }
            }}
            className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black shadow-lg hover:scale-105 transition-transform"
          >
            <Plus size={20} className="inline mr-2" /> Create First Company
          </button>
        }
      />
    </div>
  );

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 text-slate-900 font-sans overflow-hidden">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-area, #printable-area * { visibility: visible; }
          #printable-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Sidebar */}
      {!previewingInvoice && (
        <aside className={`${isSidebarOpen ? 'w-72' : 'w-20'} bg-white/80 backdrop-blur-xl border-r border-slate-200/50 transition-all duration-300 flex flex-col z-20 no-print shadow-xl`}>
          <div className="p-6 flex items-center justify-between border-b border-slate-100">
            {isSidebarOpen ? (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center text-white font-bold overflow-hidden shadow-lg">
                  {activeCompany.logoImage ? <img src={activeCompany.logoImage} alt="" className="w-full h-full object-cover" /> : activeCompany.logo}
                </div>
                <div>
                  <span className="font-black text-xl tracking-tight text-slate-900">Invoicer</span>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pro Edition</p>
                </div>
              </div>
            ) : (
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center text-white font-bold mx-auto overflow-hidden shadow-lg">
                {activeCompany.logo}
              </div>
            )}
          </div>

          <nav className="flex-1 px-4 space-y-2 mt-6">
            <NavItem icon={<LayoutDashboard size={20}/>} label="Dashboard"  active={view==='dashboard'}       onClick={() => setView('dashboard')}  collapsed={!isSidebarOpen} />
            <NavItem icon={<FileText size={20}/>}        label="Invoices"   badge={tenantInvoices.length}     active={view==='invoices'||view==='create-invoice'} onClick={() => setView('invoices')} collapsed={!isSidebarOpen} />
            <NavItem icon={<Users size={20}/>}           label="Clients"    badge={tenantClients.length}      active={view==='clients'}             onClick={() => setView('clients')}   collapsed={!isSidebarOpen} />
            <NavItem icon={<Settings size={20}/>}        label="Settings"   active={view==='settings'}        onClick={() => setView('settings')}   collapsed={!isSidebarOpen} />
          </nav>

          <div className="p-4 border-t border-slate-100">
            <div className="mb-3 px-2 text-[10px] font-black text-slate-400 uppercase tracking-wider">Workspaces</div>
            {companies.map(comp => (
              <button key={comp._id}
                onClick={() => { setActiveCompanyId(comp._id); setView('dashboard'); setPreviewingInvoice(null); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl mb-2 transition-all duration-200 ${activeCompanyId===comp._id ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg scale-[1.02]' : 'hover:bg-slate-50'}`}
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold overflow-hidden ${activeCompanyId===comp._id ? 'bg-white/20' : 'bg-slate-200 text-slate-600'}`}>
                  {comp.logoImage ? <img src={comp.logoImage} alt="" className="w-full h-full object-cover" /> : comp.logo}
                </div>
                {isSidebarOpen && <span className="text-sm font-bold truncate">{comp.name}</span>}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Main */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {!previewingInvoice && (
          <header className="h-20 bg-white/80 backdrop-blur-xl border-b border-slate-200/50 flex items-center justify-between px-8 shrink-0 z-10 no-print shadow-sm">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2.5 hover:bg-slate-100 rounded-xl text-slate-500 transition-all">
                <Menu size={22} />
              </button>
              <div>
                <h1 className="text-sm font-black text-slate-400 uppercase tracking-widest">
                  { { dashboard:'Overview', invoices:'Invoices', clients:'Client Directory', 'create-invoice': editingInvoice?'Edit Invoice':'New Invoice', settings:'Settings' }[view] }
                </h1>
                <p className="text-lg font-black text-slate-800">
                  { { dashboard:'Financial Overview', invoices:'Manage Invoices', clients:'Your Clients', 'create-invoice':'Create Document', settings:'Company Profile' }[view] }
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              {loading && <Loader2 size={20} className="animate-spin text-blue-400" />}
              <div className="hidden md:block text-right">
                <p className="text-sm font-black text-slate-800">{activeCompany.name}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{activeCompany.email}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-700 font-black text-sm overflow-hidden shadow-md">
                {activeCompany.logoImage ? <img src={activeCompany.logoImage} alt="" className="w-full h-full object-cover" /> : activeCompany.logo}
              </div>
            </div>
          </header>
        )}

        <div className={`flex-1 overflow-y-auto ${previewingInvoice ? 'p-0 bg-slate-100' : 'p-8'}`}>
          {previewingInvoice ? (
            <InvoicePreview
              invoice={previewingInvoice}
              company={activeCompany}
              client={clients.find(c => c._id === previewingInvoice.clientId)}
              onClose={() => setPreviewingInvoice(null)}
            />
          ) : loading ? <Spinner /> : (
            <>
              {view==='dashboard'      && <Dashboard stats={stats} invoices={tenantInvoices} clients={tenantClients} setView={setView} />}
              {view==='invoices'       && <InvoiceList invoices={tenantInvoices} clients={tenantClients} onAdd={() => { setEditingInvoice(null); setView('create-invoice'); }} onEdit={(inv) => { setEditingInvoice(inv); setView('create-invoice'); }} onDelete={(id)=>triggerDelete('invoice',id)} onPreview={setPreviewingInvoice} />}
              {view==='clients'        && <ClientList clients={tenantClients} onAdd={() => { setEditingClient(null); setIsClientModalOpen(true); }} onEdit={(c) => { setEditingClient(c); setIsClientModalOpen(true); }} onDelete={(id)=>triggerDelete('client',id)} />}
              {view==='create-invoice' && <InvoiceForm clients={tenantClients} editingInvoice={editingInvoice} activeCompanyId={activeCompanyId} onSubmit={handleSaveInvoice} onCancel={() => { setEditingInvoice(null); setView('invoices'); }} />}
              {view==='settings'       && <CompanySettings company={activeCompany} onSave={handleSaveCompany} />}
            </>
          )}
        </div>

        {isClientModalOpen && <ClientModal client={editingClient} onSave={handleSaveClient} onClose={() => { setIsClientModalOpen(false); setEditingClient(null); }} />}
        {deleteModal.show  && <DeleteConfirmModal type={deleteModal.type} onConfirm={executeDelete} onCancel={() => setDeleteModal({ show:false, type:null, id:null })} />}
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Sub-components (NavItem, StatCard, Dashboard, etc.)
// ─────────────────────────────────────────────────────────────────
function NavItem({ icon, label, badge, active, onClick, collapsed }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 ${active ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-xl scale-[1.02]' : 'text-slate-600 hover:bg-slate-50'}`}>
      <span className="shrink-0">{icon}</span>
      {!collapsed && (
        <>
          <span className="text-sm font-bold flex-1 text-left">{label}</span>
          {badge !== undefined && badge > 0 && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${active ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'}`}>{badge}</span>
          )}
        </>
      )}
    </button>
  );
}

function StatCard({ title, value, icon, subtitle, color='blue' }) {
  const cls = { blue:'from-blue-500 to-blue-600', amber:'from-amber-500 to-amber-600', emerald:'from-emerald-500 to-emerald-600', slate:'from-slate-500 to-slate-600' }[color];
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-lg hover:shadow-xl transition-all hover:scale-[1.02]">
      <div className={`p-3 bg-gradient-to-br ${cls} rounded-2xl text-white shadow-lg inline-block mb-4`}>{icon}</div>
      <h3 className="text-slate-400 text-[10px] uppercase font-black tracking-widest mb-2">{title}</h3>
      <div className="text-3xl font-black text-slate-900 mb-1">{value}</div>
      <p className="text-xs text-slate-500 font-bold">{subtitle}</p>
    </div>
  );
}

function Dashboard({ stats, invoices, clients, setView }) {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard title="Total Revenue"   value={`₹${fmt(stats.total)}`}   icon={<DollarSign size={24}/>}    subtitle={`${stats.count} Invoices`}    color="blue"    />
        <StatCard title="Pending Amount"  value={`₹${fmt(stats.pending)}`} icon={<Clock size={24}/>}         subtitle="Awaiting payment"             color="amber"   />
        <StatCard title="Collected"       value={`₹${fmt(stats.paid)}`}    icon={<CheckCircle2 size={24}/>}  subtitle="Successfully received"        color="emerald" />
        <StatCard title="Active Clients"  value={clients.length}            icon={<Users size={24}/>}         subtitle="Total clients"                color="slate"   />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-transparent">
            <h2 className="font-black text-slate-800 text-lg">Recent Transactions</h2>
            <button onClick={() => setView('invoices')} className="text-xs text-blue-600 font-black uppercase hover:underline">View All →</button>
          </div>
          {invoices.length === 0 ? (
            <EmptyState icon={<FileText size={48}/>} title="No invoices yet" description="Create your first invoice" action={<button onClick={() => setView('create-invoice')} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold">Create Invoice</button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-400 font-black uppercase text-[10px] tracking-widest">
                  <tr>
                    <th className="px-6 py-4 text-left">Invoice #</th>
                    <th className="px-6 py-4 text-left">Date</th>
                    <th className="px-6 py-4 text-left">Amount</th>
                    <th className="px-6 py-4 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.slice(0,5).map(inv => (
                    <tr key={inv._id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-mono font-black text-blue-600">{inv.number}</td>
                      <td className="px-6 py-4 text-slate-600 font-medium">{inv.date?.split('T')[0]}</td>
                      <td className="px-6 py-4 font-black text-slate-900">₹{fmt(inv.total)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase ${inv.status==='Paid' ? 'bg-emerald-100 text-emerald-700' : inv.status==='Cancelled' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                          {inv.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-6 text-white shadow-2xl">
          <h3 className="text-sm font-black uppercase tracking-widest opacity-80 mb-6">Quick Actions</h3>
          <div className="space-y-3">
            {[['New Invoice', Plus, 'create-invoice'], ['Clients', Users, 'clients'], ['Settings', Settings, 'settings']].map(([label, Icon, target]) => (
              <button key={label} onClick={() => setView(target)} className="w-full bg-white/20 hover:bg-white/30 p-4 rounded-2xl text-left font-bold transition-all hover:scale-[1.02] flex items-center gap-3">
                <Icon size={20} /><span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function InvoiceList({ invoices, clients, onAdd, onEdit, onDelete, onPreview }) {
  const [q, setQ] = useState('');
  const filtered = invoices.filter(inv => {
    const client = clients.find(c => c._id === inv.clientId);
    return inv.number.toLowerCase().includes(q.toLowerCase()) || client?.name.toLowerCase().includes(q.toLowerCase());
  });

  if (invoices.length === 0) return <EmptyState icon={<FileText size={56}/>} title="No invoices yet" description="Create your first invoice" action={<button onClick={onAdd} className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2 shadow-xl"><Plus size={20}/>Create Invoice</button>} />;

  return (
    <div>
      <div className="flex justify-between items-center gap-4 mb-6">
        <div className="relative w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search invoices..." className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-2xl focus:border-blue-500 text-sm font-medium" />
        </div>
        <button onClick={onAdd} className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3.5 rounded-2xl font-black flex items-center gap-2 shadow-xl hover:scale-[1.02]">
          <Plus size={20}/> New Invoice
        </button>
      </div>
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-400 font-black uppercase text-[10px] tracking-widest border-b-2 border-slate-100">
            <tr>
              {['Invoice','Client','Type','Date','Amount','Status','Actions'].map(h => (
                <th key={h} className={`px-6 py-5 ${h==='Actions'?'text-right':'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map(inv => (
              <tr key={inv._id} className="hover:bg-slate-50 group">
                <td className="px-6 py-5 font-mono font-black text-blue-600">{inv.number}</td>
                <td className="px-6 py-5 font-bold">{clients.find(c=>c._id===inv.clientId)?.name||'Unknown'}</td>
                <td className="px-6 py-5">
                  <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase border ${inv.billType==='GST' ? 'border-blue-200 bg-blue-50 text-blue-600' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
                    {inv.billType}
                  </span>
                </td>
                <td className="px-6 py-5 text-slate-600">{inv.date?.split('T')[0]}</td>
                <td className="px-6 py-5 font-black">₹{fmt(inv.total)}</td>
                <td className="px-6 py-5">
                  <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase ${inv.status==='Paid'?'bg-emerald-100 text-emerald-700':inv.status==='Cancelled'?'bg-red-100 text-red-700':'bg-amber-100 text-amber-700'}`}>{inv.status}</span>
                </td>
                <td className="px-6 py-5 text-right">
                  <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 md:opacity-100 transition-opacity">
                    <button onClick={()=>onPreview(inv)} className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"><Eye size={18}/></button>
                    <button onClick={()=>onEdit(inv)}    className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all"><Pencil size={18}/></button>
                    <button onClick={()=>onDelete(inv._id)} className="p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={18}/></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ClientList({ clients, onAdd, onEdit, onDelete }) {
  const [q, setQ] = useState('');
  const filtered = clients.filter(c => c.name.toLowerCase().includes(q.toLowerCase()) || c.email.toLowerCase().includes(q.toLowerCase()));

  if (clients.length === 0) return <EmptyState icon={<Users size={56}/>} title="No clients yet" description="Add your first client" action={<button onClick={onAdd} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2"><Plus size={20}/>Add Client</button>} />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-4">
        <div className="relative w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search clients..." className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-2xl focus:border-blue-500 text-sm font-medium" />
        </div>
        <button onClick={onAdd} className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-6 py-3.5 rounded-2xl font-black flex items-center gap-2 shadow-xl hover:scale-[1.02]">
          <Plus size={20}/> Add Client
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filtered.map(client => {
          // remainingQuotation comes from server (computed via aggregation — not stored)
          const used        = parseFloat((client.totalQuotation - (client.remainingQuotation ?? client.totalQuotation)).toFixed(2));
          const pct         = client.totalQuotation > 0 ? (used / client.totalQuotation * 100) : 0;
          return (
            <div key={client._id} className="bg-white rounded-3xl border border-slate-200 shadow-lg hover:shadow-2xl transition-all flex flex-col overflow-hidden hover:scale-[1.02]">
              <div className="p-6 space-y-4 flex-1">
                <div className="flex justify-between items-start">
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 font-black text-2xl">{client.name.charAt(0)}</div>
                  <div className="flex gap-1">
                    <button onClick={()=>onEdit(client)}       className="p-2.5 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-xl"><Pencil size={16}/></button>
                    <button onClick={()=>onDelete(client._id)} className="p-2.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-xl"><Trash2 size={16}/></button>
                  </div>
                </div>
                <div>
                  <h3 className="font-black text-xl">{client.name}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1"><Mail size={12}/> {client.email}</p>
                  {client.gst && <p className="text-xs text-slate-400 font-mono mt-1"><Hash size={12} className="inline mr-1"/>{client.gst}</p>}
                </div>
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex justify-between mb-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Utilization</span>
                    <span className="text-xs font-black">{pct.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-2">
                    <div className={`h-full rounded-full transition-all duration-700 ${pct>90?'bg-gradient-to-r from-red-500 to-red-600':'bg-gradient-to-r from-blue-600 to-blue-700'}`} style={{width:`${Math.min(100,pct)}%`}} />
                  </div>
                  <div className="flex justify-between text-xs font-bold text-slate-500">
                    <span>₹{fmt(used)} used</span>
                    <span>of ₹{fmt(client.totalQuotation)}</span>
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-black">Remaining</span>
                <span className="font-black text-slate-900">₹{fmt(client.remainingQuotation ?? 0)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ClientModal({ client, onSave, onClose }) {
  const [form, setForm] = useState({
    name: client?.name||'', email: client?.email||'', phone: client?.phone||'',
    gst: client?.gst||'', address: client?.address||'', totalQuotation: client?.totalQuotation||0,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ ...form, totalQuotation: parseFloat(form.totalQuotation)||0 });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/70 backdrop-blur-md">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col">
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="text-2xl font-black text-slate-800">{client ? 'Edit Client' : 'Add New Client'}</h2>
          <button onClick={onClose} className="p-2.5 hover:bg-slate-100 rounded-xl text-slate-400"><X size={24}/></button>
        </div>
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6">
          {[
            ['name','Client Name *','text', true],
            ['email','Email *','email', true],
            ['phone','Phone *','tel', true],
            ['address','Address *','text', true],
          ].map(([key, label, type, req]) => (
            <div key={key} className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</label>
              {key === 'address' ? (
                <textarea rows={3} required={req} className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm focus:border-blue-500 transition-all resize-none" value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} />
              ) : (
                <input type={type} required={req} className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl font-medium text-sm focus:border-blue-500 transition-all" value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} />
              )}
            </div>
          ))}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GST Number (optional)</label>
            <input className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl font-mono text-sm uppercase focus:border-blue-500 transition-all" value={form.gst} onChange={e=>setForm({...form,gst:e.target.value.toUpperCase()})} placeholder="27AAAAA0000A1Z5" />
          </div>
          <div className="p-6 bg-blue-50 rounded-3xl border-2 border-blue-200 space-y-3">
            <div className="flex items-center gap-2">
              <Wallet size={20} className="text-blue-600" />
              <h4 className="font-black text-blue-900 text-sm">Project Quota Value</h4>
            </div>
            <div className="relative">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-blue-600 text-lg">₹</span>
              <input type="number" step="0.01" min="0" required className="w-full pl-10 pr-4 py-5 bg-white border-2 border-blue-200 rounded-2xl font-black text-2xl text-blue-700 focus:border-blue-600 outline-none" value={form.totalQuotation} onChange={e=>setForm({...form,totalQuotation:e.target.value})} placeholder="0.00" />
            </div>
          </div>
        </form>
        <div className="p-8 border-t border-slate-100 flex gap-4 bg-slate-50">
          <button type="button" onClick={onClose} className="flex-1 py-4 font-black text-slate-500 hover:bg-slate-100 rounded-2xl transition-colors">Cancel</button>
          <button onClick={handleSubmit} className="flex-[2] py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl font-black shadow-xl hover:scale-[1.02] transition-all">
            {client ? 'Update Client' : 'Add Client'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ type, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 backdrop-blur-md">
      <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl border border-slate-100">
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 text-white rounded-2xl flex items-center justify-center mb-6">
            <AlertTriangle size={40}/>
          </div>
          <h3 className="text-2xl font-black text-slate-800 mb-2">Confirm Deletion</h3>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Permanently delete this {type}? This cannot be undone.
            {type==='client'  && ' All associated invoices will also be removed.'}
            {type==='invoice' && ' Consider cancelling instead for GST compliance.'}
          </p>
          <div className="flex gap-3 w-full mt-8">
            <button onClick={onCancel}  className="flex-1 py-3.5 bg-slate-100 text-slate-700 font-black rounded-2xl hover:bg-slate-200">Cancel</button>
            <button onClick={onConfirm} className="flex-1 py-3.5 bg-gradient-to-r from-red-600 to-red-700 text-white font-black rounded-2xl">Delete</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CompanySettings({ company, onSave }) {
  const [form, setForm] = useState({ ...company });
  const fileRef = useRef(null);

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setForm(prev => ({ ...prev, logoImage: reader.result }));
    reader.readAsDataURL(file);  // base64 — no blob URL leak
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex items-center gap-8 bg-gradient-to-r from-slate-50 to-blue-50/30">
          <div className="relative">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white text-4xl font-black shadow-2xl overflow-hidden">
              {form.logoImage ? <img src={form.logoImage} alt="" className="w-full h-full object-cover" /> : form.logo}
            </div>
            <button type="button" onClick={()=>fileRef.current?.click()} className="absolute -bottom-3 -right-3 p-3 bg-white rounded-2xl shadow-xl border-2 border-slate-100 text-blue-600 hover:scale-110 transition-transform">
              <Upload size={18}/>
            </button>
          </div>
          <div>
            <h2 className="text-3xl font-black text-slate-800">Company Profile</h2>
            <p className="text-sm text-slate-500 mt-1">Saved to MongoDB · {company._id}</p>
            {form.logoImage && <button type="button" onClick={()=>setForm(p=>({...p,logoImage:null}))} className="text-[10px] font-bold text-red-500 mt-3 hover:underline">Remove Logo</button>}
          </div>
          <input type="file" ref={fileRef} className="hidden" accept="image/*" onChange={handleLogoUpload} />
        </div>
        <form onSubmit={e=>{e.preventDefault();onSave(form);}} className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            {[['name','Company Name'],['logo','Logo Initials (2 chars)'],['email','Email'],['phone','Phone']].map(([k,l])=>(
              <div key={k} className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{l}</label>
                <input required maxLength={k==='logo'?2:undefined} className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl font-bold focus:border-blue-500 focus:bg-white transition-all" value={form[k]||''} onChange={e=>setForm({...form,[k]:k==='logo'?e.target.value.toUpperCase():e.target.value})} />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Address</label>
            <textarea rows={3} required className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm focus:border-blue-500 focus:bg-white resize-none transition-all" value={form.address||''} onChange={e=>setForm({...form,address:e.target.value})} />
          </div>
          <div className="pt-6 border-t border-slate-100 flex justify-end">
            <button type="submit" className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-10 py-4 rounded-2xl font-black flex items-center gap-2 shadow-xl hover:scale-[1.02] transition-all">
              <Save size={20}/> Save to MongoDB
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Invoice Form with server-side number generation
function InvoiceForm({ clients, editingInvoice, activeCompanyId, onSubmit, onCancel }) {
  const [clientId,  setClientId]  = useState(editingInvoice?.clientId || clients[0]?._id || '');
  const [billType,  setBillType]  = useState(editingInvoice?.billType  || 'GST');
  const [number,    setNumber]    = useState(editingInvoice?.number    || '');
  const [date,      setDate]      = useState(editingInvoice?.date?.split('T')[0] || new Date().toLocaleDateString('en-CA'));
  const [dueDate,   setDueDate]   = useState(editingInvoice?.dueDate?.split('T')[0] || new Date(Date.now()+2592000000).toLocaleDateString('en-CA'));
  const [status,    setStatus]    = useState(editingInvoice?.status    || 'Pending');
  const [items,     setItems]     = useState(editingInvoice?.items     || [{ description:'', qty:1, price:0, tax:18 }]);
  const [loadingNum,setLoadingNum]= useState(false);

  // Fetch next invoice number from server (prevents duplicates)
  useEffect(() => {
    if (editingInvoice) return;
    setLoadingNum(true);
    invoicesApi.nextNumber(activeCompanyId, billType)
      .then(({ number }) => setNumber(number))
      .catch(() => setNumber(`${billType==='GST'?'INV':'BILL'}-${new Date().getFullYear()}-001`))
      .finally(() => setLoadingNum(false));
  }, [billType, activeCompanyId, editingInvoice]);

  const isGST = billType === 'GST';
  const selectedClient = clients.find(c => c._id === clientId);

  const totals = useMemo(() => {
    const sub = items.reduce((s,i) => s + i.qty*i.price, 0);
    const tx  = isGST ? items.reduce((s,i) => s + i.qty*i.price*(i.tax/100), 0) : 0;
    return { subtotal: parseFloat(sub.toFixed(2)), taxAmount: parseFloat(tx.toFixed(2)), total: parseFloat((sub+tx).toFixed(2)) };
  }, [items, isGST]);

  const effectiveRemaining = useMemo(() => {
    if (!selectedClient) return 0;
    const base = selectedClient.remainingQuotation ?? selectedClient.totalQuotation;
    return editingInvoice?.clientId === selectedClient._id
      ? parseFloat((base + editingInvoice.total).toFixed(2))
      : parseFloat(base.toFixed(2));
  }, [selectedClient, editingInvoice]);

  const overBudget = totals.total > effectiveRemaining;

  const addItem = () => setItems([...items, { description:'', qty:1, price:0, tax:18 }]);
  const removeItem = (i) => items.length > 1 && setItems(items.filter((_,idx) => idx !== i));
  const updateItem = (idx, field, val) => {
    setItems(items.map((item, i) => i !== idx ? item : {
      ...item,
      [field]: field === 'qty' ? parseInt(val)||1 : field === 'price' || field === 'tax' ? val : val
    }));
  };

  if (clients.length === 0) return <EmptyState icon={<Users size={56}/>} title="No clients" description="Add a client first" action={<button onClick={onCancel} className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2"><ArrowLeft size={20}/>Go Back</button>} />;

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <form onSubmit={e=>{e.preventDefault();onSubmit({ clientId, billType, number, date, dueDate, status, items });}} className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-slate-50 px-8 py-8 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex gap-4 items-center">
            <div className="p-4 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl text-white"><Receipt size={28}/></div>
            <div>
              <h2 className="text-3xl font-black text-slate-800 mb-2">{editingInvoice ? 'Edit Invoice' : 'New Invoice'}</h2>
              <div className="flex gap-2">
                {[['GST','TAX INVOICE',ShieldCheck],['Non-GST','BILL OF SUPPLY',Ban]].map(([val,label,Icon])=>(
                  <button key={val} type="button" onClick={()=>setBillType(val)}
                    className={`flex items-center gap-2 text-xs font-black px-4 py-2 rounded-xl border-2 transition-all ${billType===val ? (val==='GST'?'bg-gradient-to-r from-blue-600 to-blue-700 text-white border-blue-600':'bg-slate-900 text-white border-slate-900') : 'bg-white text-slate-500 border-slate-200'}`}>
                    <Icon size={14}/> {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white px-5 py-4 rounded-2xl border-2 border-slate-200 flex items-center gap-3 shadow-lg">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Doc #</span>
            {loadingNum ? <Loader2 size={16} className="animate-spin text-blue-400"/> : (
              <input value={number} onChange={e=>setNumber(e.target.value)} className="font-mono font-black text-blue-600 bg-transparent border-none focus:ring-0 p-0 text-right w-44 text-lg" />
            )}
          </div>
        </div>

        <div className="p-8 space-y-10">
          {/* Client + Dates */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Client</label>
              <select disabled={!!editingInvoice} value={clientId} onChange={e=>setClientId(e.target.value)} className="w-full p-5 bg-slate-50 border-2 border-slate-200 rounded-2xl font-bold text-lg disabled:opacity-50 focus:border-blue-500">
                {clients.map(c=><option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
              {selectedClient && (
                <div className="flex items-center gap-4 p-5 bg-blue-50 rounded-2xl border-2 border-blue-200">
                  <div className="p-3 bg-blue-600 rounded-xl text-white"><Wallet size={24}/></div>
                  <div>
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Available Quota</p>
                    <p className="text-2xl font-black text-blue-700">₹{fmt(effectiveRemaining)}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                {[['date','Invoice Date',date,setDate],['dueDate','Due Date',dueDate,setDueDate]].map(([k,l,v,s])=>(
                  <div key={k} className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1"><Calendar size={12}/>{l}</label>
                    <input type="date" value={v} onChange={e=>s(e.target.value)} className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-bold focus:border-blue-500" />
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</label>
                <div className="flex gap-3">
                  {['Pending','Paid'].map(s=>(
                    <button key={s} type="button" onClick={()=>setStatus(s)} className={`flex-1 px-6 py-3.5 rounded-2xl text-xs font-black transition-all ${status===s ? 'bg-slate-900 text-white shadow-xl' : 'bg-slate-100 text-slate-500'}`}>{s}</button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-slate-800 uppercase text-sm tracking-widest">Line Items</h3>
              <button type="button" onClick={addItem} className="text-blue-600 text-xs font-black uppercase flex items-center gap-2 hover:bg-blue-50 px-4 py-2 rounded-xl"><Plus size={16}/> Add Item</button>
            </div>
            {items.map((item, idx) => (
              <div key={idx} className={`grid gap-4 items-end p-6 bg-slate-50 border-2 border-slate-200 rounded-3xl ${isGST ? 'grid-cols-12' : 'grid-cols-11'}`}>
                <div className={`space-y-2 ${isGST?'col-span-5':'col-span-6'}`}>
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Description</label>
                  <input required value={item.description} onChange={e=>updateItem(idx,'description',e.target.value)} className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl text-sm focus:border-blue-500 outline-none" placeholder="Item description" />
                </div>
                <div className="col-span-2 space-y-2">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Qty</label>
                  <input type="number" min="1" value={item.qty} onChange={e=>updateItem(idx,'qty',e.target.value)} className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-center focus:border-blue-500 outline-none" />
                </div>
                <div className="col-span-2 space-y-2">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Rate ₹</label>
                  <input type="number" step="0.01" min="0" value={item.price}
                    onChange={e=>updateItem(idx,'price',parseFloat(e.target.value)||0)}
                    onBlur={e=>updateItem(idx,'price',parseFloat(parseFloat(e.target.value).toFixed(2))||0)}
                    className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-blue-500 outline-none" />
                </div>
                {isGST && (
                  <div className="col-span-2 space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">GST %</label>
                    <input type="number" step="0.01" min="0" max="100" value={item.tax} onChange={e=>updateItem(idx,'tax',parseFloat(e.target.value)||0)} className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold focus:border-blue-500 outline-none" />
                  </div>
                )}
                <div className="col-span-1 flex justify-center pb-1">
                  <button type="button" onClick={()=>removeItem(idx)} disabled={items.length===1} className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed">
                    <Trash2 size={18}/>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          <div className="flex flex-col lg:flex-row justify-between pt-8 border-t-2 border-slate-100 gap-8">
            <div className="flex-1">
              {overBudget && (
                <div className="flex items-start gap-4 p-5 bg-red-50 border-2 border-red-200 rounded-2xl text-red-700 text-sm animate-pulse">
                  <AlertCircle size={24} className="flex-shrink-0"/>
                  <div>
                    <p className="font-black uppercase">Budget Exceeded</p>
                    <p className="text-xs mt-1">Over by ₹{fmt(totals.total - effectiveRemaining)}</p>
                  </div>
                </div>
              )}
            </div>
            <div className={`w-full lg:w-96 p-8 rounded-3xl text-white space-y-6 shadow-2xl ${isGST ? 'bg-gradient-to-br from-blue-600 to-blue-700' : 'bg-gradient-to-br from-slate-900 to-slate-800'}`}>
              <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between text-sm font-bold opacity-90">
                  <span>{isGST?'Subtotal':'Net Amount'}</span><span>₹{fmt(totals.subtotal)}</span>
                </div>
                {isGST && <div className="flex justify-between text-sm font-bold opacity-90"><span>GST</span><span>₹{fmt(totals.taxAmount)}</span></div>}
                <div className="flex justify-between text-3xl font-black pt-6 border-t-2 border-white/20">
                  <span>Total</span><span>₹{fmt(totals.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-slate-50 p-8 flex justify-end gap-6 border-t border-slate-200">
          <button type="button" onClick={onCancel} className="font-black text-sm uppercase tracking-widest text-slate-500 px-6 py-4 hover:bg-white rounded-2xl">Cancel</button>
          <button type="submit" disabled={overBudget}
            className={`px-12 py-4 rounded-2xl font-black text-white shadow-2xl transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 ${isGST?'bg-gradient-to-r from-blue-600 to-blue-700':'bg-gradient-to-r from-slate-900 to-slate-800'}`}>
            {editingInvoice ? 'Update Invoice' : 'Create Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}

function InvoicePreview({ invoice, company, client, onClose }) {
  const isGST    = invoice.billType === 'GST';
  const subtotal = invoice.items.reduce((s,i) => s + i.qty*i.price, 0);
  const tax      = isGST ? invoice.items.reduce((s,i) => s + i.qty*i.price*(i.tax/100), 0) : 0;

  return (
    <div className="flex flex-col items-center min-h-full py-10">
      <div className="w-[800px] flex justify-between items-center mb-6 no-print">
        <button onClick={onClose} className="flex items-center gap-2 text-slate-600 font-bold hover:text-slate-900 px-4 py-2 rounded-xl hover:bg-white">
          <ArrowLeft size={20}/> Back
        </button>
        <button onClick={()=>window.print()} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-black flex items-center gap-2 shadow-2xl hover:scale-[1.02]">
          <Printer size={20}/> Print / PDF
        </button>
      </div>
      <div id="printable-area" className="w-[800px] bg-white shadow-2xl p-16 flex flex-col min-h-[1050px] text-slate-900">
        {/* Header */}
        <div className="flex justify-between items-start mb-12">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-slate-900 rounded-xl flex items-center justify-center text-white font-black text-xl overflow-hidden">
                {company?.logoImage ? <img src={company.logoImage} alt="" className="w-full h-full object-cover"/> : company?.logo}
              </div>
              <h2 className="text-2xl font-black uppercase">{company?.name}</h2>
            </div>
            <div className="text-xs text-slate-500 space-y-1">
              <p className="flex items-center gap-2"><MapPin size={12}/> {company?.address}</p>
              <p className="flex items-center gap-2"><Mail size={12}/> {company?.email}</p>
              <p className="flex items-center gap-2"><Phone size={12}/> {company?.phone}</p>
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-2xl font-black uppercase mb-4">{isGST ? 'Tax Invoice' : 'Bill of Supply'}</h1>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{isGST?'Invoice #':'Bill #'}</p>
            <p className="text-xl font-mono font-black">{invoice.number}</p>
          </div>
        </div>
        <hr className="border-slate-200 mb-12"/>
        <div className="grid grid-cols-2 gap-20 mb-16">
          <div>
            <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest mb-3">Bill To</h3>
            <p className="text-xl font-black">{client?.name}</p>
            <p className="text-sm text-slate-500 mt-2 leading-relaxed">{client?.address}</p>
            {client?.gst && isGST && <p className="text-xs font-bold font-mono mt-3">{client.gst}</p>}
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-6">
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Issued</p><p className="text-sm font-bold">{invoice.date?.split('T')[0]}</p></div>
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Due</p><p className="text-sm font-bold">{invoice.dueDate?.split('T')[0]}</p></div>
            </div>
            <span className={`text-xs font-black px-3 py-1.5 rounded-lg border uppercase ${invoice.status==='Paid'?'border-emerald-200 bg-emerald-50 text-emerald-600':invoice.status==='Cancelled'?'border-red-200 bg-red-50 text-red-600':'border-amber-200 bg-amber-50 text-amber-600'}`}>{invoice.status}</span>
          </div>
        </div>
        {/* Items table */}
        <table className="w-full text-left flex-1">
          <thead>
            <tr className="border-b-2 border-slate-900">
              <th className="py-4 text-[10px] font-black uppercase text-slate-400 tracking-widest">Description</th>
              <th className="py-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest">Qty</th>
              <th className="py-4 text-right text-[10px] font-black uppercase text-slate-400 tracking-widest">Rate</th>
              {isGST && <th className="py-4 text-center text-[10px] font-black uppercase text-slate-400 tracking-widest">GST %</th>}
              <th className="py-4 text-right text-[10px] font-black uppercase text-slate-400 tracking-widest">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {invoice.items.map((item, i) => {
              const lineTax = isGST ? item.qty*item.price*(item.tax/100) : 0;
              return (
                <tr key={i}>
                  <td className="py-6 font-bold">{item.description}</td>
                  <td className="py-6 text-center text-slate-500">{item.qty}</td>
                  <td className="py-6 text-right text-slate-500">₹{fmt(item.price)}</td>
                  {isGST && <td className="py-6 text-center text-slate-500">{item.tax}%</td>}
                  <td className="py-6 text-right font-black">₹{fmt(item.qty*item.price+lineTax)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {/* Totals */}
        <div className="mt-12 flex justify-end">
          <div className="w-80 space-y-3">
            <div className="flex justify-between text-sm font-bold text-slate-500">
              <span>{isGST?'Subtotal':'Net Total'}</span><span>₹{fmt(subtotal)}</span>
            </div>
            {isGST && <div className="flex justify-between text-sm font-bold text-slate-500"><span>Tax</span><span>₹{fmt(tax)}</span></div>}
            <div className="flex justify-between text-3xl font-black pt-6 border-t-4 border-slate-900">
              <span>Grand Total</span><span>₹{fmt(invoice.total)}</span>
            </div>
          </div>
        </div>
        {/* Footer */}
        <div className="mt-auto pt-20">
          <div className="grid grid-cols-2 gap-10">
            <div>
              <h4 className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest">Payment Terms</h4>
              <p className="text-[10px] text-slate-400 leading-relaxed">Net 30 days from invoice date. {isGST?'GST credit available.':'Bill of Supply — no tax credit.'}</p>
            </div>
            <div className="text-right flex flex-col items-end justify-end">
              <div className="w-48 h-16 border-b-2 border-slate-200 mb-2"></div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Authorized Signature</p>
              <p className="text-xs font-bold text-slate-600 mt-1">For {company?.name}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
