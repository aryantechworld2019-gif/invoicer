import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, 
  Search, 
  FileText, 
  Users, 
  LayoutDashboard, 
  Settings, 
  Download, 
  Trash2, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Building2, 
  LogOut, 
  Menu, 
  X, 
  Wallet, 
  Pencil, 
  Phone, 
  Mail, 
  MapPin, 
  Hash, 
  Eye, 
  Printer, 
  ArrowLeft, 
  Save, 
  Globe,
  Receipt,
  Upload,
  Image as ImageIcon
} from 'lucide-react';

// --- Mock Initial Data ---
const INITIAL_COMPANIES = [
  { 
    id: 'c1', 
    name: 'Aryan Tech World', 
    email: 'info@aryantech.com', 
    phone: '+91 98765 43210', 
    logo: 'AT', 
    logoImage: null,
    address: '123 Tech Plaza, Mumbai, MH, 400001' 
  },
  { 
    id: 'c2', 
    name: 'Global Solutions', 
    email: 'billing@globalsol.io', 
    phone: '+91 91234 56789', 
    logo: 'GS', 
    logoImage: null,
    address: '45 Global Tower, Bangalore, KA, 560001' 
  }
];

const INITIAL_CLIENTS = [
  { 
    id: 'cl1', 
    companyId: 'c1', 
    name: 'Stark Industries', 
    email: 'tony@stark.com', 
    phone: '9876543210', 
    gst: '27AAACS1234A1Z1', 
    address: 'Malibu, California, USA',
    totalQuotation: 60000,
    remainingQuotation: 50001 
  },
  { 
    id: 'cl2', 
    companyId: 'c1', 
    name: 'Wayne Corp', 
    email: 'bruce@wayne.com', 
    phone: '9123456789', 
    gst: '27AAACS5678B1Z2', 
    address: 'Gotham City, NJ',
    totalQuotation: 150000,
    remainingQuotation: 150000
  },
  { 
    id: 'cl3', 
    companyId: 'c2', 
    name: 'Oscorp', 
    email: 'norman@oscorp.com', 
    phone: '9000000000', 
    gst: '19BBBCS9999C1Z3', 
    address: 'Manhattan, NY',
    totalQuotation: 80000,
    remainingQuotation: 80000
  }
];

const INITIAL_INVOICES = [
  { 
    id: 'inv1', 
    companyId: 'c1', 
    clientId: 'cl1', 
    number: 'INV-2026-001', 
    date: '2026-02-15', 
    dueDate: '2026-03-15',
    status: 'Paid',
    billType: 'GST',
    items: [{ id: 1, description: 'Token Amount', qty: 1, price: 8473.73, tax: 18 }],
    total: 9999
  }
];

export default function App() {
  const [companies, setCompanies] = useState(INITIAL_COMPANIES);
  const [activeCompanyId, setActiveCompanyId] = useState(INITIAL_COMPANIES[0].id);
  const [view, setView] = useState('dashboard'); 
  const [invoices, setInvoices] = useState(INITIAL_INVOICES);
  const [clients, setClients] = useState(INITIAL_CLIENTS);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [previewingInvoice, setPreviewingInvoice] = useState(null);

  const activeCompany = useMemo(() => companies.find(c => c.id === activeCompanyId), [companies, activeCompanyId]);
  const tenantClients = useMemo(() => clients.filter(c => c.companyId === activeCompanyId), [clients, activeCompanyId]);
  const tenantInvoices = useMemo(() => invoices.filter(i => i.companyId === activeCompanyId), [invoices, activeCompanyId]);

  const stats = useMemo(() => {
    const total = tenantInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const pending = tenantInvoices.filter(i => i.status === 'Pending').reduce((sum, inv) => sum + inv.total, 0);
    const paid = tenantInvoices.filter(i => i.status === 'Paid').reduce((sum, inv) => sum + inv.total, 0);
    return { total, pending, paid, count: tenantInvoices.length };
  }, [tenantInvoices]);

  const handleSaveInvoice = (invoiceData) => {
    if (editingInvoice) {
      const oldInvoice = editingInvoice;
      const difference = oldInvoice.total - invoiceData.total;
      setInvoices(prev => prev.map(inv => inv.id === oldInvoice.id ? { ...inv, ...invoiceData } : inv));
      setClients(prev => prev.map(client => {
        if (client.id === invoiceData.clientId) {
          return { ...client, remainingQuotation: client.remainingQuotation + difference };
        }
        return client;
      }));
    } else {
      const newInv = { ...invoiceData, id: `inv${Date.now()}`, companyId: activeCompanyId };
      setInvoices([...invoices, newInv]);
      setClients(prev => prev.map(client => {
        if (client.id === invoiceData.clientId) {
          return { ...client, remainingQuotation: Math.max(0, client.remainingQuotation - invoiceData.total) };
        }
        return client;
      }));
    }
    setEditingInvoice(null);
    setView('invoices');
  };

  const handleSaveCompany = (updatedCompany) => {
    setCompanies(prev => prev.map(c => c.id === updatedCompany.id ? updatedCompany : c));
    setView('dashboard');
  };

  const handleDeleteInvoice = (invoiceId) => {
    if (window.confirm("Delete this invoice and credit the amount back to the client's project quota?")) {
      const invoiceToDelete = invoices.find(i => i.id === invoiceId);
      if (invoiceToDelete) {
        setClients(prev => prev.map(client => {
          if (client.id === invoiceToDelete.clientId) {
            return { ...client, remainingQuotation: client.remainingQuotation + invoiceToDelete.total };
          }
          return client;
        }));
        setInvoices(prev => prev.filter(i => i.id !== invoiceId));
      }
    }
  };

  const handleSaveClient = (clientData) => {
    if (editingClient) {
      setClients(prev => prev.map(c => {
        if (c.id === editingClient.id) {
          const billedAmount = c.totalQuotation - c.remainingQuotation;
          return { ...c, ...clientData, remainingQuotation: clientData.totalQuotation - billedAmount };
        }
        return c;
      }));
    } else {
      const newClient = { ...clientData, id: `cl${Date.now()}`, companyId: activeCompanyId, remainingQuotation: clientData.totalQuotation };
      setClients([...clients, newClient]);
    }
    setIsClientModalOpen(false);
    setEditingClient(null);
  };

  const handleDeleteClient = (clientId) => {
    if (window.confirm("Permanently delete this client and all associated invoices?")) {
      setClients(prev => prev.filter(c => c.id !== clientId));
      setInvoices(prev => prev.filter(i => i.clientId !== clientId));
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      {/* Print Styles Override */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-area, #printable-area * { visibility: visible; }
          #printable-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      {/* Sidebar */}
      {!previewingInvoice && (
        <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} bg-white border-r border-slate-200 transition-all duration-300 flex flex-col z-20 no-print`}>
          <div className="p-6 flex items-center justify-between">
            {isSidebarOpen ? (
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold overflow-hidden">
                  {activeCompany.logoImage ? (
                    <img src={activeCompany.logoImage} alt="Logo" className="w-full h-full object-cover" />
                  ) : activeCompany.logo}
                </div>
                <span className="font-bold text-xl tracking-tight text-slate-900">Invoicer</span>
              </div>
            ) : (
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold mx-auto overflow-hidden">
                {activeCompany.logoImage ? (
                  <img src={activeCompany.logoImage} alt="Logo" className="w-full h-full object-cover" />
                ) : activeCompany.logo}
              </div>
            )}
          </div>

          <nav className="flex-1 px-4 space-y-2 mt-4">
            <NavItem icon={<LayoutDashboard size={20}/>} label="Dashboard" active={view === 'dashboard'} onClick={() => setView('dashboard')} collapsed={!isSidebarOpen} />
            <NavItem icon={<FileText size={20}/>} label="Invoices" active={view === 'invoices' || view === 'create-invoice'} onClick={() => setView('invoices')} collapsed={!isSidebarOpen} />
            <NavItem icon={<Users size={20}/>} label="Clients" active={view === 'clients'} onClick={() => setView('clients')} collapsed={!isSidebarOpen} />
            <NavItem icon={<Settings size={20}/>} label="Settings" active={view === 'settings'} onClick={() => setView('settings')} collapsed={!isSidebarOpen} />
          </nav>

          <div className="p-4 border-t border-slate-100">
            <div className="mb-2 px-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">Workspace</div>
            {companies.map(comp => (
              <button 
                key={comp.id}
                onClick={() => { setActiveCompanyId(comp.id); setView('dashboard'); setPreviewingInvoice(null); }}
                className={`w-full flex items-center gap-3 p-2 rounded-lg mb-1 transition-colors ${activeCompanyId === comp.id ? 'bg-blue-50 text-blue-700' : 'hover:bg-slate-50'}`}
              >
                <div className={`w-8 h-8 rounded flex items-center justify-center text-xs font-bold overflow-hidden ${activeCompanyId === comp.id ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                  {comp.logoImage ? (
                    <img src={comp.logoImage} alt="Logo" className="w-full h-full object-cover" />
                  ) : comp.logo}
                </div>
                {isSidebarOpen && <span className="text-sm font-medium truncate">{comp.name}</span>}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {!previewingInvoice && (
          <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 shrink-0 z-10 no-print">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-slate-100 rounded-lg text-slate-500">
                <Menu size={20} />
              </button>
              <h1 className="text-lg font-semibold text-slate-700 uppercase tracking-wide text-sm">
                {view === 'dashboard' && 'Business Overview'}
                {view === 'invoices' && 'Invoice Management'}
                {view === 'clients' && 'Client Directory'}
                {view === 'create-invoice' && (editingInvoice ? 'Edit Invoice' : 'New Invoice')}
                {view === 'settings' && 'Company Settings'}
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden md:block text-right">
                <p className="text-sm font-bold text-slate-800">{activeCompany.name}</p>
                <p className="text-[10px] text-slate-400 font-medium uppercase tracking-tighter">{activeCompany.email}</p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-600 border border-slate-200 font-black text-xs overflow-hidden">
                {activeCompany.logoImage ? (
                  <img src={activeCompany.logoImage} alt="Logo" className="w-full h-full object-cover" />
                ) : activeCompany.logo}
              </div>
            </div>
          </header>
        )}

        <div className={`flex-1 overflow-y-auto ${previewingInvoice ? 'p-0 bg-slate-100' : 'p-8'}`}>
          {previewingInvoice ? (
            <InvoicePreview 
              invoice={previewingInvoice} 
              company={activeCompany} 
              client={clients.find(c => c.id === previewingInvoice.clientId)}
              onClose={() => setPreviewingInvoice(null)}
            />
          ) : (
            <>
              {view === 'dashboard' && <Dashboard stats={stats} invoices={tenantInvoices} setView={setView} />}
              {view === 'invoices' && (
                <InvoiceList 
                  invoices={tenantInvoices} 
                  clients={tenantClients} 
                  onAdd={() => { setEditingInvoice(null); setView('create-invoice'); }} 
                  onEdit={(inv) => { setEditingInvoice(inv); setView('create-invoice'); }}
                  onDelete={handleDeleteInvoice}
                  onPreview={setPreviewingInvoice}
                />
              )}
              {view === 'clients' && (
                <ClientList 
                  clients={tenantClients} 
                  onAdd={() => { setEditingClient(null); setIsClientModalOpen(true); }}
                  onEdit={(client) => { setEditingClient(client); setIsClientModalOpen(true); }}
                  onDelete={handleDeleteClient}
                />
              )}
              {view === 'create-invoice' && (
                <InvoiceForm 
                  clients={tenantClients} 
                  editingInvoice={editingInvoice}
                  onSubmit={handleSaveInvoice} 
                  onCancel={() => { setEditingInvoice(null); setView('invoices'); }} 
                />
              )}
              {view === 'settings' && (
                <CompanySettings 
                  company={activeCompany} 
                  onSave={handleSaveCompany} 
                />
              )}
            </>
          )}
        </div>

        {isClientModalOpen && (
          <ClientModal client={editingClient} onSave={handleSaveClient} onClose={() => { setIsClientModalOpen(false); setEditingClient(null); }} />
        )}
      </main>
    </div>
  );
}

// --- Subcomponents ---

function NavItem({ icon, label, active, onClick, collapsed }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'text-slate-500 hover:bg-slate-100'}`}>
      <span className="shrink-0">{icon}</span>
      {!collapsed && <span className="text-sm font-medium">{label}</span>}
    </button>
  );
}

function CompanySettings({ company, onSave }) {
  const [formData, setFormData] = useState({ ...company });
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setFormData(prev => ({ ...prev, logoImage: url }));
    }
  };

  const removeLogo = () => {
    setFormData(prev => ({ ...prev, logoImage: null }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row items-center gap-8 bg-slate-50">
          <div className="relative group">
            <div className="w-24 h-24 rounded-3xl bg-blue-600 flex items-center justify-center text-white text-3xl font-black shadow-xl shadow-blue-200 overflow-hidden">
              {formData.logoImage ? (
                <img src={formData.logoImage} alt="Logo" className="w-full h-full object-cover" />
              ) : formData.logo}
            </div>
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 p-2 bg-white rounded-xl shadow-lg border border-slate-100 text-blue-600 hover:scale-110 transition-transform active:scale-95"
            >
              <Upload size={16} />
            </button>
          </div>
          <div className="text-center md:text-left">
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">Organization Profile</h2>
            <p className="text-sm text-slate-500 font-medium mt-1">Manage your brand assets and business credentials.</p>
            {formData.logoImage && (
              <button 
                type="button" 
                onClick={removeLogo}
                className="text-[10px] font-bold text-red-500 uppercase tracking-widest mt-2 hover:underline"
              >
                Remove Custom Logo
              </button>
            )}
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            className="hidden" 
            accept="image/*" 
            onChange={handleLogoUpload} 
          />
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Company Name</label>
              <input 
                required
                className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-bold text-slate-800 focus:ring-4 focus:ring-blue-500/5 transition-all"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Logo Initials</label>
              <input 
                maxLength={2}
                required
                className="w-full p-4 bg-white border border-slate-200 rounded-2xl font-black text-slate-800 uppercase text-center tracking-widest"
                value={formData.logo}
                onChange={e => setFormData({ ...formData, logo: e.target.value.toUpperCase() })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Official Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  type="email"
                  required
                  className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-sm font-medium"
                  value={formData.email}
                  onChange={e => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Support Phone</label>
              <div className="relative">
                <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input 
                  required
                  className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-sm font-medium"
                  value={formData.phone}
                  onChange={e => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Registered Address</label>
            <div className="relative">
              <MapPin size={16} className="absolute left-4 top-4 text-slate-400" />
              <textarea 
                rows={3}
                required
                className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-sm font-medium leading-relaxed"
                value={formData.address}
                onChange={e => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-4">
            <button 
              type="submit" 
              className="bg-blue-600 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2 hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 active:scale-95"
            >
              <Save size={20} /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, subtitle }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="p-2 bg-slate-50 rounded-xl">{icon}</div>
      </div>
      <h3 className="text-slate-400 text-[10px] uppercase font-bold tracking-widest">{title}</h3>
      <div className="text-2xl font-black text-slate-800 mt-1">{value}</div>
      <p className="text-xs text-slate-400 mt-2 font-medium">{subtitle}</p>
    </div>
  );
}

function Dashboard({ stats, invoices, setView }) {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard title="Total Revenue" value={`₹${stats.total.toLocaleString()}`} icon={<FileText className="text-blue-600" />} subtitle={`${stats.count} Total Invoices`} />
        <StatCard title="Pending" value={`₹${stats.pending.toLocaleString()}`} icon={<Clock className="text-amber-500" />} subtitle="Awaiting payment" />
        <StatCard title="Received" value={`₹${stats.paid.toLocaleString()}`} icon={<CheckCircle2 className="text-emerald-500" />} subtitle="Cleared payments" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Recent Transactions</h2>
          <button onClick={() => setView('invoices')} className="text-xs text-blue-600 font-bold uppercase hover:underline">View All</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px] tracking-widest">
              <tr>
                <th className="px-6 py-4">Invoice #</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4">Total Amount</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoices.slice(0, 5).map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-blue-600">{inv.number}</td>
                  <td className="px-6 py-4 text-slate-500">{inv.date}</td>
                  <td className="px-6 py-4 font-bold text-slate-800">₹{inv.total.toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function InvoiceList({ invoices, clients, onAdd, onEdit, onDelete, onPreview }) {
  const [searchTerm, setSearchTerm] = useState('');
  const filteredInvoices = invoices.filter(inv => {
    const client = clients.find(c => c.id === inv.clientId);
    return inv.number.toLowerCase().includes(searchTerm.toLowerCase()) || client?.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input type="text" placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 text-sm" />
        </div>
        <button onClick={onAdd} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-blue-200">
          <Plus size={18} /> New Invoice
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-400 font-bold uppercase text-[10px] tracking-widest border-b border-slate-100">
            <tr>
              <th className="px-6 py-5">Invoice</th>
              <th className="px-6 py-5">Client</th>
              <th className="px-6 py-5">Type</th>
              <th className="px-6 py-5">Issue Date</th>
              <th className="px-6 py-5">Total</th>
              <th className="px-6 py-5">Status</th>
              <th className="px-6 py-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredInvoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-slate-50 transition-colors group">
                <td className="px-6 py-5 font-mono font-bold text-blue-600">{inv.number}</td>
                <td className="px-6 py-5 font-bold text-slate-800">{clients.find(c => c.id === inv.clientId)?.name || 'Unknown'}</td>
                <td className="px-6 py-5">
                   <span className={`px-2 py-0.5 rounded text-[9px] font-black tracking-widest uppercase border ${inv.billType === 'GST' ? 'border-blue-200 bg-blue-50 text-blue-600' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
                    {inv.billType}
                  </span>
                </td>
                <td className="px-6 py-5 text-slate-500">{inv.date}</td>
                <td className="px-6 py-5 font-black text-slate-900">₹{inv.total.toLocaleString()}</td>
                <td className="px-6 py-5">
                  <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{inv.status}</span>
                </td>
                <td className="px-6 py-5 text-right">
                  <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => onPreview(inv)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="View/Download">
                      <Eye size={16} />
                    </button>
                    <button onClick={() => onEdit(inv)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => onDelete(inv.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                      <Trash2 size={16} />
                    </button>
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

function InvoicePreview({ invoice, company, client, onClose }) {
  const handlePrint = () => {
    window.print();
  };

  const isGST = invoice.billType === 'GST';
  const subtotal = invoice.items.reduce((sum, item) => sum + (item.qty * item.price), 0);
  const tax = isGST ? invoice.items.reduce((sum, item) => sum + (item.qty * item.price * (item.tax / 100)), 0) : 0;

  return (
    <div className="flex flex-col items-center min-h-full py-10 animate-in fade-in slide-in-from-bottom-8">
      {/* Action Bar */}
      <div className="w-[800px] flex justify-between items-center mb-6 no-print">
        <button onClick={onClose} className="flex items-center gap-2 text-slate-500 font-bold hover:text-slate-800 transition-colors">
          <ArrowLeft size={18} /> Back to List
        </button>
        <button onClick={handlePrint} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-black transition-all shadow-xl shadow-slate-200">
          <Printer size={18} /> Print / Save as PDF
        </button>
      </div>

      {/* Invoice Document */}
      <div id="printable-area" className="w-[800px] bg-white shadow-2xl p-16 flex flex-col min-h-[1050px] relative overflow-hidden text-slate-900">
        {/* Header Decor */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50 rounded-full -mr-32 -mt-32 -z-0 no-print"></div>
        
        {/* Header */}
        <div className="flex justify-between items-start relative z-10 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-slate-900 rounded-xl flex items-center justify-center text-white font-black text-xl overflow-hidden">
                {company.logoImage ? (
                  <img src={company.logoImage} alt="Logo" className="w-full h-full object-cover" />
                ) : company.logo}
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">{company.name}</h2>
            </div>
            <div className="text-xs text-slate-500 leading-relaxed font-medium">
              <p className="flex items-center gap-2"><MapPin size={10} /> {company.address}</p>
              <p className="flex items-center gap-2 mt-1"><Mail size={10} /> {company.email}</p>
              <p className="flex items-center gap-2 mt-1"><Phone size={10} /> {company.phone}</p>
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-4xl font-black text-slate-100 uppercase mb-4 leading-none">
              {isGST ? 'Tax Invoice' : 'Bill of Supply'}
            </h1>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Document No.</p>
              <p className="text-xl font-mono font-black text-slate-900">{invoice.number}</p>
            </div>
          </div>
        </div>

        <hr className="border-slate-100 mb-12" />

        {/* Billing Details */}
        <div className="grid grid-cols-2 gap-20 mb-16 relative z-10">
          <div className="space-y-4">
            <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest">Bill To</h3>
            <div>
              <p className="text-xl font-black text-slate-900">{client?.name}</p>
              <p className="text-sm text-slate-500 mt-2 font-medium leading-relaxed">{client?.address}</p>
            </div>
            {client?.gst && (
              <div className="pt-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GST Registration</p>
                <p className="text-xs font-bold font-mono mt-1">{client?.gst}</p>
              </div>
            )}
          </div>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Date Issued</p>
                <p className="text-sm font-bold text-slate-800">{invoice.date}</p>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Due Date</p>
                <p className="text-sm font-bold text-slate-800">{invoice.dueDate}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Status</p>
                <span className={`text-[10px] font-black px-2 py-1 rounded border uppercase ${invoice.status === 'Paid' ? 'border-emerald-200 text-emerald-600' : 'border-amber-200 text-amber-600'}`}>
                  {invoice.status}
                </span>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Type</p>
                <span className="text-[10px] font-black px-2 py-1 rounded border border-slate-200 text-slate-500 uppercase">
                  {invoice.billType || 'GST'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="flex-1 relative z-10">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 border-slate-900">
                <th className="py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Description</th>
                <th className="py-4 text-center text-[10px] font-black uppercase tracking-widest text-slate-400">Qty</th>
                <th className="py-4 text-right text-[10px] font-black uppercase tracking-widest text-slate-400">Unit Price</th>
                {isGST && <th className="py-4 text-center text-[10px] font-black uppercase tracking-widest text-slate-400">GST</th>}
                <th className="py-4 text-right text-[10px] font-black uppercase tracking-widest text-slate-400">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {invoice.items.map((item, i) => {
                const lineTax = isGST ? (item.qty * item.price) * (item.tax/100) : 0;
                const itemTotal = (item.qty * item.price) + lineTax;
                return (
                  <tr key={i}>
                    <td className="py-6 font-bold text-slate-800">{item.description}</td>
                    <td className="py-6 text-center font-bold text-slate-500">{item.qty}</td>
                    <td className="py-6 text-right font-bold text-slate-500">₹{item.price.toLocaleString()}</td>
                    {isGST && <td className="py-6 text-center font-bold text-slate-500">{item.tax}%</td>}
                    <td className="py-6 text-right font-black text-slate-900">₹{itemTotal.toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="mt-12 flex justify-end relative z-10">
          <div className="w-64 space-y-3">
            <div className="flex justify-between text-sm font-bold text-slate-500">
              <span>{isGST ? 'Subtotal' : 'Net Total'}</span>
              <span>₹{subtotal.toLocaleString()}</span>
            </div>
            {isGST && (
              <div className="flex justify-between text-sm font-bold text-slate-500">
                <span>Total Tax (GST)</span>
                <span>₹{tax.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-2xl font-black text-slate-900 pt-6 border-t-4 border-slate-900">
              <span>Grand Total</span>
              <span>₹{invoice.total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-auto pt-20 relative z-10">
          <div className="grid grid-cols-2 gap-10">
            <div>
              <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">Terms & Conditions</h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
                Please make checks payable to {company.name}. Payment is due within 30 days. {isGST ? 'GST compliance details included above.' : 'This is a Bill of Supply as per non-GST regulations.'}
              </p>
            </div>
            <div className="text-right flex flex-col items-end">
              <div className="w-48 h-12 border-b border-slate-200 mb-2"></div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Authorized Signature</p>
            </div>
          </div>
          <div className="mt-12 text-center text-[8px] font-bold text-slate-300 uppercase tracking-[0.3em]">
            This is a computer generated document and does not require a physical signature.
          </div>
        </div>
      </div>
    </div>
  );
}

function ClientList({ clients, onAdd, onEdit, onDelete }) {
  const [searchTerm, setSearchTerm] = useState('');
  const filteredClients = clients.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.email.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="animate-in slide-in-from-bottom-4 duration-500 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input type="text" placeholder="Search clients..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/5 text-sm" />
        </div>
        <button onClick={onAdd} className="bg-slate-900 text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-black transition-all shadow-lg shadow-slate-200">
          <Plus size={18} /> Add New Client
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredClients.map(client => {
          const used = client.totalQuotation - client.remainingQuotation;
          const percentUsed = (used / client.totalQuotation) * 100;
          return (
            <div key={client.id} className="bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden">
              <div className="p-6 space-y-4 flex-1">
                <div className="flex justify-between items-start">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-black text-xl">{client.name.charAt(0)}</div>
                  <div className="flex gap-1">
                    <button onClick={() => onEdit(client)} className="p-2 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"><Pencil size={16} /></button>
                    <button onClick={() => onDelete(client.id)} className="p-2 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div>
                  <h3 className="font-black text-slate-800 text-xl tracking-tight leading-tight">{client.name}</h3>
                  <div className="flex items-center gap-2 mt-2 text-xs font-bold text-slate-400"><Hash size={12} /><span className="uppercase tracking-widest">{client.gst}</span></div>
                </div>
                <div className="space-y-2 pt-2 text-sm text-slate-500 font-medium">
                  <div className="flex items-center gap-3"><Mail size={14} className="text-slate-300" /><span>{client.email}</span></div>
                  <div className="flex items-center gap-3"><Phone size={14} className="text-slate-300" /><span>{client.phone}</span></div>
                </div>
                <div className="pt-4 border-t border-slate-50">
                  <div className="flex justify-between items-end mb-2"><span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Progress</span><span className="text-xs font-bold">₹{used.toLocaleString()}</span></div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden mb-1">
                    <div className={`h-full transition-all duration-700 rounded-full ${percentUsed > 90 ? 'bg-red-500' : 'bg-blue-600'}`} style={{ width: `${Math.min(100, percentUsed)}%` }} />
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-50 flex items-center justify-between text-sm font-black text-slate-800">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest">Budget</span>
                <span>₹{client.totalQuotation.toLocaleString()}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ClientModal({ client, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: client?.name || '',
    email: client?.email || '',
    phone: client?.phone || '',
    gst: client?.gst || '',
    address: client?.address || '',
    totalQuotation: client?.totalQuotation || 0
  });

  const handleSubmit = (e) => { e.preventDefault(); onSave(formData); };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center">
          <div><h2 className="text-2xl font-black text-slate-800 tracking-tight">{client ? 'Edit Client' : 'Add Client'}</h2><p className="text-xs text-slate-400 font-medium uppercase mt-1 tracking-widest">Secure Data Partition</p></div>
          <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-full text-slate-400"><X size={24} /></button>
        </div>
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6">
          <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Name</label><input required className="w-full p-3 bg-white border border-slate-200 rounded-2xl font-bold text-slate-800" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email</label><input type="email" required className="w-full p-3 border border-slate-200 rounded-2xl text-sm" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} /></div>
            <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone</label><input required className="w-full p-3 border border-slate-200 rounded-2xl text-sm" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
          </div>
          <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GST</label><input required className="w-full p-3 border border-slate-200 rounded-2xl font-mono text-sm uppercase" value={formData.gst} onChange={e => setFormData({...formData, gst: e.target.value.toUpperCase()})} /></div>
          <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Address</label><textarea rows="2" className="w-full p-3 border border-slate-200 rounded-2xl text-sm" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} /></div>
          <div className="p-6 bg-blue-50 rounded-3xl border border-blue-100 space-y-4">
            <h4 className="font-black text-blue-900 text-sm">Quotation Amount</h4>
            <div className="relative"><span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-blue-600">₹</span><input type="number" required className="w-full pl-8 pr-4 py-4 bg-white border-2 border-blue-200 rounded-2xl font-black text-xl text-blue-700" value={formData.totalQuotation} onChange={e => setFormData({...formData, totalQuotation: parseFloat(e.target.value) || 0})} /></div>
          </div>
        </form>
        <div className="p-8 border-t border-slate-100 flex gap-4"><button type="button" onClick={onClose} className="flex-1 font-bold text-slate-400">Discard</button><button onClick={handleSubmit} className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black shadow-xl">Save Profile</button></div>
      </div>
    </div>
  );
}

function InvoiceForm({ clients, editingInvoice, onSubmit, onCancel }) {
  const [clientId, setClientId] = useState(editingInvoice?.clientId || clients[0]?.id || '');
  const [billType, setBillType] = useState(editingInvoice?.billType || 'GST');
  const [invoiceNumber, setInvoiceNumber] = useState(editingInvoice?.number || `INV-2026-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`);
  const [date, setDate] = useState(editingInvoice?.date || new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(editingInvoice?.dueDate || new Date(Date.now() + 2592000000).toISOString().split('T')[0]);
  const [status, setStatus] = useState(editingInvoice?.status || 'Pending');
  const [items, setItems] = useState(editingInvoice?.items || [{ id: Date.now(), description: '', qty: 1, price: 0, tax: 18 }]);

  const selectedClient = clients.find(c => c.id === clientId);
  const subtotal = items.reduce((sum, item) => sum + (item.qty * item.price), 0);
  const isGST = billType === 'GST';
  const taxAmount = isGST ? items.reduce((sum, item) => sum + (item.qty * item.price * (item.tax / 100)), 0) : 0;
  const total = subtotal + taxAmount;

  const effectiveRemaining = useMemo(() => {
    if (!selectedClient) return 0;
    return editingInvoice && editingInvoice.clientId === selectedClient.id ? selectedClient.remainingQuotation + editingInvoice.total : selectedClient.remainingQuotation;
  }, [selectedClient, editingInvoice]);

  const addItem = () => setItems([...items, { id: Date.now(), description: '', qty: 1, price: 0, tax: 18 }]);
  const removeItem = (id) => items.length > 1 && setItems(items.filter(i => i.id !== id));
  const updateItem = (id, field, value) => setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));

  const handleSubmit = (e) => { e.preventDefault(); onSubmit({ clientId, billType, number: invoiceNumber, date, dueDate, status, items, total }); };

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in zoom-in duration-300 pb-20 no-print">
      <form onSubmit={handleSubmit} className="bg-white rounded-[2rem] border border-slate-200 shadow-2xl overflow-hidden">
        <div className="bg-slate-50 px-8 py-8 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex gap-4 items-center">
            <div className="p-3 bg-blue-600 rounded-2xl text-white">
              <Receipt size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight">{editingInvoice ? 'Modify Invoice' : 'New Invoice'}</h2>
              <div className="flex gap-2 mt-1">
                 <button 
                  type="button" 
                  onClick={() => setBillType('GST')}
                  className={`text-[10px] font-black px-2 py-0.5 rounded border transition-all ${billType === 'GST' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-400 border-slate-200'}`}
                >
                  GST INVOICE
                </button>
                <button 
                  type="button" 
                  onClick={() => setBillType('Non-GST')}
                  className={`text-[10px] font-black px-2 py-0.5 rounded border transition-all ${billType === 'Non-GST' ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-400 border-slate-200'}`}
                >
                  NON-GST BILL
                </button>
              </div>
            </div>
          </div>
          <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 flex items-center gap-4 shadow-sm">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Serial</span>
            <input value={invoiceNumber} onChange={e => setInvoiceNumber(e.target.value)} className="font-mono font-bold text-blue-600 bg-transparent border-none focus:ring-0 p-0 text-right" />
          </div>
        </div>
        <div className="p-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-4">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Client</label>
              <select disabled={!!editingInvoice} value={clientId} onChange={e => setClientId(e.target.value)} className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl font-bold disabled:opacity-50">
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {selectedClient && (
                <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-2xl shadow-sm border border-blue-100"><Wallet size={20} className="text-blue-600" /><div><p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Available Quota</p><p className="text-sm font-black text-blue-700">₹{effectiveRemaining.toLocaleString()}</p></div></div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</label><input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full p-4 bg-slate-50 border-2 rounded-2xl text-sm font-bold" /></div>
              <div className="space-y-2"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Due</label><input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="w-full p-4 bg-slate-50 border-2 rounded-2xl text-sm font-bold" /></div>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-center"><h3 className="font-black text-slate-800 uppercase text-xs tracking-widest">Breakdown</h3><button type="button" onClick={addItem} className="text-blue-600 text-xs font-black uppercase flex items-center gap-1 hover:underline"><Plus size={14} /> Add Item</button></div>
            <div className="space-y-3">
              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 gap-4 items-end p-5 bg-white border border-slate-100 rounded-2xl shadow-sm transition-all hover:border-slate-300">
                  <div className={`space-y-2 ${isGST ? 'col-span-5' : 'col-span-7'}`}>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Description</label>
                    <input required value={item.description} onChange={e => updateItem(item.id, 'description', e.target.value)} className="w-full p-2.5 bg-slate-50 rounded-xl text-sm font-medium" />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Qty</label>
                    <input type="number" value={item.qty} onChange={e => updateItem(item.id, 'qty', parseInt(e.target.value) || 0)} className="w-full p-2.5 bg-slate-50 rounded-xl text-sm font-bold text-center" />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Price</label>
                    <input type="number" value={item.price} onChange={e => updateItem(item.id, 'price', parseFloat(e.target.value) || 0)} className="w-full p-2.5 bg-slate-50 rounded-xl text-sm font-bold" />
                  </div>
                  {isGST && (
                    <div className="col-span-2 space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">GST %</label>
                      <input type="number" value={item.tax} onChange={e => updateItem(item.id, 'tax', parseInt(e.target.value) || 0)} className="w-full p-2.5 bg-slate-50 rounded-xl text-sm font-bold" />
                    </div>
                  )}
                  <div className="col-span-1 flex justify-center pb-2"><button type="button" onClick={() => removeItem(item.id)} className="p-2 text-slate-300 hover:text-red-500"><Trash2 size={18} /></button></div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col md:flex-row justify-between pt-8 border-t border-slate-100 gap-6">
            <div className="flex-1 space-y-4">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</label>
              <div className="flex gap-2">
                {['Pending', 'Paid'].map(s => (<button key={s} type="button" onClick={() => setStatus(s)} className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${status === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'}`}>{s}</button>))}
              </div>
              {selectedClient && total > effectiveRemaining && (<div className="flex items-start gap-3 p-4 bg-red-50 border border-red-100 rounded-2xl text-red-700 font-bold text-xs animate-pulse"><AlertCircle size={16}/> Credit Limit Alert.</div>)}
            </div>
            <div className="w-full md:w-80 p-6 bg-slate-900 rounded-3xl text-white space-y-4 shadow-xl">
              <div className="flex justify-between text-xs font-bold text-slate-400"><span>{isGST ? 'Subtotal' : 'Net Amount'}</span><span>₹{subtotal.toLocaleString()}</span></div>
              {isGST && (
                <div className="flex justify-between text-xs font-bold text-slate-400"><span>GST Total</span><span>₹{taxAmount.toLocaleString()}</span></div>
              )}
              <div className="flex justify-between text-xl font-black pt-4 border-t border-slate-800"><span className="text-blue-400">Total</span><span>₹{total.toLocaleString()}</span></div>
            </div>
          </div>
        </div>
        <div className="bg-slate-50 p-8 flex justify-end gap-6 no-print"><button type="button" onClick={onCancel} className="font-bold text-slate-400 px-4">Discard</button><button type="submit" className="bg-blue-600 text-white px-10 py-4 rounded-2xl font-black shadow-2xl hover:scale-[1.02] active:scale-95 transition-all">Finalize Invoice</button></div>
      </form>
    </div>
  );
}