import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Plus, Search, FileText, Users, LayoutDashboard, Settings, Download, Trash2, 
  ChevronRight, CheckCircle2, Clock, AlertCircle, Building2, LogOut, Menu, X, 
  Wallet, Pencil, Phone, Mail, MapPin, Hash, Eye, Printer, ArrowLeft, Save, 
  Globe, Receipt, Upload, Image as ImageIcon, ShieldCheck, Ban, AlertTriangle,
  TrendingUp, DollarSign, Calendar, Filter, MoreVertical, Check
} from 'lucide-react';

// Helper functions
const roundToTwo = (num) => +(Math.round(num + "e+2") + "e-2");
const formatCurrency = (amount) => amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Toast Notification Component
function Toast({ message, type = 'success', onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const icons = {
    success: <CheckCircle2 size={20} className="text-emerald-500" />,
    error: <AlertCircle size={20} className="text-red-500" />,
    warning: <AlertTriangle size={20} className="text-amber-500" />
  };

  const colors = {
    success: 'bg-emerald-50 border-emerald-200',
    error: 'bg-red-50 border-red-200',
    warning: 'bg-amber-50 border-amber-200'
  };

  return (
    <div className={`fixed top-6 right-6 z-[200] ${colors[type]} border-2 rounded-2xl p-4 shadow-2xl animate-in slide-in-from-top-2 duration-300 max-w-md`}>
      <div className="flex items-center gap-3">
        {icons[type]}
        <p className="text-sm font-bold text-slate-800">{message}</p>
        <button onClick={onClose} className="ml-auto text-slate-400 hover:text-slate-600">
          <X size={18} />
        </button>
      </div>
    </div>
  );
}

// Empty State Component
function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 animate-in fade-in zoom-in duration-500">
      <div className="w-24 h-24 bg-slate-100 rounded-3xl flex items-center justify-center text-slate-400 mb-6">
        {icon}
      </div>
      <h3 className="text-xl font-black text-slate-800 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 mb-6 max-w-sm text-center">{description}</p>
      {action}
    </div>
  );
}

// Initial Data
const INITIAL_COMPANIES = [
  { id: 'c1', name: 'Aryan Tech World', email: 'info@aryantech.com', phone: '+91 98765 43210', logo: 'AT', logoImage: null, address: '123 Tech Plaza, Mumbai, MH, 400001' },
  { id: 'c2', name: 'Global Solutions', email: 'billing@globalsol.io', phone: '+91 91234 56789', logo: 'GS', logoImage: null, address: '45 Global Tower, Bangalore, KA, 560001' }
];

const INITIAL_CLIENTS = [
  { id: 'cl1', companyId: 'c1', name: 'Stark Industries', email: 'tony@stark.com', phone: '9876543210', gst: '27AAACS1234A1Z1', address: 'Malibu, California, USA', totalQuotation: 60000.00, remainingQuotation: 50001.00 },
  { id: 'cl2', companyId: 'c1', name: 'Wayne Corp', email: 'bruce@wayne.com', phone: '9123456789', gst: '27AAACS5678B1Z2', address: 'Gotham City, NJ', totalQuotation: 150000.00, remainingQuotation: 150000.00 }
];

const INITIAL_INVOICES = [
  { id: 'inv1', companyId: 'c1', clientId: 'cl1', number: 'INV-2026-001', date: '2026-02-15', dueDate: '2026-03-15', status: 'Paid', billType: 'GST', items: [{ id: 1, description: 'Token Amount', qty: 1, price: 8473.73, tax: 18 }], total: 9999.00 },
  { id: 'inv2', companyId: 'c1', clientId: 'cl2', number: 'BILL-2026-002', date: '2026-02-20', dueDate: '2026-03-20', status: 'Pending', billType: 'Non-GST', items: [{ id: 1, description: 'Consulting Services', qty: 1, price: 5000.00, tax: 0 }], total: 5000.00 }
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
  const [deleteModal, setDeleteModal] = useState({ show: false, type: null, id: null });
  const [toast, setToast] = useState(null);

  const activeCompany = useMemo(() => companies.find(c => c.id === activeCompanyId), [companies, activeCompanyId]);
  const tenantClients = useMemo(() => clients.filter(c => c.companyId === activeCompanyId), [clients, activeCompanyId]);
  const tenantInvoices = useMemo(() => invoices.filter(i => i.companyId === activeCompanyId), [invoices, activeCompanyId]);

  const stats = useMemo(() => {
    const total = tenantInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const pending = tenantInvoices.filter(i => i.status === 'Pending').reduce((sum, inv) => sum + inv.total, 0);
    const paid = tenantInvoices.filter(i => i.status === 'Paid').reduce((sum, inv) => sum + inv.total, 0);
    return { total: roundToTwo(total), pending: roundToTwo(pending), paid: roundToTwo(paid), count: tenantInvoices.length };
  }, [tenantInvoices]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const handleSaveInvoice = (invoiceData) => {
    if (editingInvoice) {
      const oldInvoice = editingInvoice;
      const difference = roundToTwo(oldInvoice.total - invoiceData.total);
      setInvoices(prev => prev.map(inv => inv.id === oldInvoice.id ? { ...inv, ...invoiceData } : inv));
      setClients(prev => prev.map(client => client.id === invoiceData.clientId ? { ...client, remainingQuotation: roundToTwo(client.remainingQuotation + difference) } : client));
      showToast('Invoice updated successfully!');
    } else {
      const newInv = { ...invoiceData, id: `inv${Date.now()}`, companyId: activeCompanyId };
      setInvoices([...invoices, newInv]);
      setClients(prev => prev.map(client => client.id === invoiceData.clientId ? { ...client, remainingQuotation: roundToTwo(Math.max(0, client.remainingQuotation - invoiceData.total)) } : client));
      showToast('Invoice created successfully!');
    }
    setEditingInvoice(null);
    setView('invoices');
  };

  const handleSaveCompany = (updatedCompany) => {
    setCompanies(prev => prev.map(c => c.id === updatedCompany.id ? updatedCompany : c));
    showToast('Company settings saved!');
    setView('dashboard');
  };

  const triggerDelete = (type, id) => setDeleteModal({ show: true, type, id });

  const executeDelete = () => {
    const { type, id } = deleteModal;
    if (type === 'client') {
      setClients(prev => prev.filter(c => c.id !== id));
      setInvoices(prev => prev.filter(i => i.clientId !== id));
      showToast('Client deleted successfully!');
    } else if (type === 'invoice') {
      const invoiceToDelete = invoices.find(i => i.id === id);
      if (invoiceToDelete) {
        setClients(prev => prev.map(client => client.id === invoiceToDelete.clientId ? { ...client, remainingQuotation: roundToTwo(client.remainingQuotation + invoiceToDelete.total) } : client));
        setInvoices(prev => prev.filter(i => i.id !== id));
        showToast('Invoice deleted successfully!');
      }
    }
    setDeleteModal({ show: false, type: null, id: null });
  };

  const handleSaveClient = (clientData) => {
    if (editingClient) {
      setClients(prev => prev.map(c => {
        if (c.id === editingClient.id) {
          const billedAmount = roundToTwo(c.totalQuotation - c.remainingQuotation);
          return { ...c, ...clientData, remainingQuotation: roundToTwo(clientData.totalQuotation - billedAmount) };
        }
        return c;
      }));
      showToast('Client updated successfully!');
    } else {
      const newClient = { ...clientData, id: `cl${Date.now()}`, companyId: activeCompanyId, remainingQuotation: roundToTwo(clientData.totalQuotation) };
      setClients([...clients, newClient]);
      showToast('Client added successfully!');
    }
    setIsClientModalOpen(false);
    setEditingClient(null);
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50 text-slate-900 font-sans overflow-hidden">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-area, #printable-area * { visibility: visible; }
          #printable-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
        @keyframes shimmer {
          0% { background-position: -1000px 0; }
          100% { background-position: 1000px 0; }
        }
        .animate-shimmer {
          background: linear-gradient(90deg, #f8fafc 0%, #e2e8f0 50%, #f8fafc 100%);
          background-size: 1000px 100%;
          animation: shimmer 2s infinite;
        }
      `}</style>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Enhanced Sidebar */}
      {!previewingInvoice && (
        <aside className={`${isSidebarOpen ? 'w-72' : 'w-20'} bg-white/80 backdrop-blur-xl border-r border-slate-200/50 transition-all duration-300 flex flex-col z-20 no-print shadow-xl`}>
          <div className="p-6 flex items-center justify-between border-b border-slate-100">
            {isSidebarOpen ? (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center text-white font-bold overflow-hidden shadow-lg shadow-blue-200">
                  {activeCompany.logoImage ? <img src={activeCompany.logoImage} alt="Logo" className="w-full h-full object-cover" /> : activeCompany.logo}
                </div>
                <div>
                  <span className="font-black text-xl tracking-tight text-slate-900">Invoicer</span>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Pro Edition</p>
                </div>
              </div>
            ) : (
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center text-white font-bold mx-auto overflow-hidden shadow-lg shadow-blue-200">
                {activeCompany.logoImage ? <img src={activeCompany.logoImage} alt="Logo" className="w-full h-full object-cover" /> : activeCompany.logo}
              </div>
            )}
          </div>

          <nav className="flex-1 px-4 space-y-2 mt-6">
            <NavItem icon={<LayoutDashboard size={20}/>} label="Dashboard" active={view === 'dashboard'} onClick={() => setView('dashboard')} collapsed={!isSidebarOpen} />
            <NavItem icon={<FileText size={20}/>} label="Invoices" badge={tenantInvoices.length} active={view === 'invoices' || view === 'create-invoice'} onClick={() => setView('invoices')} collapsed={!isSidebarOpen} />
            <NavItem icon={<Users size={20}/>} label="Clients" badge={tenantClients.length} active={view === 'clients'} onClick={() => setView('clients')} collapsed={!isSidebarOpen} />
            <NavItem icon={<Settings size={20}/>} label="Settings" active={view === 'settings'} onClick={() => setView('settings')} collapsed={!isSidebarOpen} />
          </nav>

          <div className="p-4 border-t border-slate-100">
            <div className="mb-3 px-2 text-[10px] font-black text-slate-400 uppercase tracking-wider">Workspaces</div>
            {companies.map(comp => (
              <button 
                key={comp.id}
                onClick={() => { setActiveCompanyId(comp.id); setView('dashboard'); setPreviewingInvoice(null); }}
                className={`w-full flex items-center gap-3 p-3 rounded-xl mb-2 transition-all duration-200 ${activeCompanyId === comp.id ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-200 scale-[1.02]' : 'hover:bg-slate-50'}`}
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold overflow-hidden ${activeCompanyId === comp.id ? 'bg-white/20' : 'bg-slate-200 text-slate-600'}`}>
                  {comp.logoImage ? <img src={comp.logoImage} alt="Logo" className="w-full h-full object-cover" /> : comp.logo}
                </div>
                {isSidebarOpen && <span className="text-sm font-bold truncate">{comp.name}</span>}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {!previewingInvoice && (
          <header className="h-20 bg-white/80 backdrop-blur-xl border-b border-slate-200/50 flex items-center justify-between px-8 shrink-0 z-10 no-print shadow-sm">
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2.5 hover:bg-slate-100 rounded-xl text-slate-500 transition-all hover:scale-105 active:scale-95">
                <Menu size={22} />
              </button>
              <div>
                <h1 className="text-sm font-black text-slate-400 uppercase tracking-widest">
                  {view === 'dashboard' && 'Overview'}
                  {view === 'invoices' && 'Invoices'}
                  {view === 'clients' && 'Client Directory'}
                  {view === 'create-invoice' && (editingInvoice ? 'Edit Invoice' : 'New Invoice')}
                  {view === 'settings' && 'Settings'}
                </h1>
                <p className="text-lg font-black text-slate-800 mt-0.5">
                  {view === 'dashboard' && 'Financial Overview'}
                  {view === 'invoices' && 'Manage Invoices'}
                  {view === 'clients' && 'Your Clients'}
                  {view === 'create-invoice' && 'Create Document'}
                  {view === 'settings' && 'Company Profile'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden md:block text-right">
                <p className="text-sm font-black text-slate-800">{activeCompany.name}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{activeCompany.email}</p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-slate-700 border-2 border-white font-black text-sm overflow-hidden shadow-md">
                {activeCompany.logoImage ? <img src={activeCompany.logoImage} alt="Logo" className="w-full h-full object-cover" /> : activeCompany.logo}
              </div>
            </div>
          </header>
        )}

        <div className={`flex-1 overflow-y-auto ${previewingInvoice ? 'p-0 bg-slate-100' : 'p-8'}`}>
          {previewingInvoice ? (
            <InvoicePreview invoice={previewingInvoice} company={activeCompany} client={clients.find(c => c.id === previewingInvoice.clientId)} onClose={() => setPreviewingInvoice(null)} />
          ) : (
            <>
              {view === 'dashboard' && <Dashboard stats={stats} invoices={tenantInvoices} clients={tenantClients} setView={setView} />}
              {view === 'invoices' && <InvoiceList invoices={tenantInvoices} clients={tenantClients} onAdd={() => { setEditingInvoice(null); setView('create-invoice'); }} onEdit={(inv) => { setEditingInvoice(inv); setView('create-invoice'); }} onDelete={(id) => triggerDelete('invoice', id)} onPreview={setPreviewingInvoice} />}
              {view === 'clients' && <ClientList clients={tenantClients} onAdd={() => { setEditingClient(null); setIsClientModalOpen(true); }} onEdit={(client) => { setEditingClient(client); setIsClientModalOpen(true); }} onDelete={(id) => triggerDelete('client', id)} />}
              {view === 'create-invoice' && <InvoiceForm clients={tenantClients} editingInvoice={editingInvoice} onSubmit={handleSaveInvoice} onCancel={() => { setEditingInvoice(null); setView('invoices'); }} />}
              {view === 'settings' && <CompanySettings company={activeCompany} onSave={handleSaveCompany} />}
            </>
          )}
        </div>

        {isClientModalOpen && <ClientModal client={editingClient} onSave={handleSaveClient} onClose={() => { setIsClientModalOpen(false); setEditingClient(null); }} />}
        {deleteModal.show && <DeleteConfirmModal type={deleteModal.type} onConfirm={executeDelete} onCancel={() => setDeleteModal({ show: false, type: null, id: null })} />}
      </main>
    </div>
  );
}

// Enhanced Nav Item
function NavItem({ icon, label, badge, active, onClick, collapsed }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 group relative ${active ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-xl shadow-blue-200/50 scale-[1.02]' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
      <span className="shrink-0">{icon}</span>
      {!collapsed && (
        <>
          <span className="text-sm font-bold flex-1 text-left">{label}</span>
          {badge !== undefined && badge > 0 && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${active ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'}`}>
              {badge}
            </span>
          )}
        </>
      )}
    </button>
  );
}

// Enhanced Delete Modal
function DeleteConfirmModal({ type, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl animate-in zoom-in-95 duration-300 border border-slate-100">
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 text-white rounded-2xl flex items-center justify-center mb-6 shadow-xl shadow-red-200">
            <AlertTriangle size={40} />
          </div>
          <h3 className="text-2xl font-black text-slate-800 tracking-tight mb-2">Confirm Deletion</h3>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Are you sure you want to permanently delete this {type}? This action cannot be undone.
            {type === 'client' && " All associated invoices will also be removed."}
            {type === 'invoice' && " The invoice amount will be credited back to the client's quota."}
          </p>
          <div className="flex gap-3 w-full mt-8">
            <button onClick={onCancel} className="flex-1 py-3.5 px-4 bg-slate-100 text-slate-700 font-black rounded-2xl hover:bg-slate-200 transition-all hover:scale-[1.02] active:scale-95">
              Cancel
            </button>
            <button onClick={onConfirm} className="flex-1 py-3.5 px-4 bg-gradient-to-r from-red-600 to-red-700 text-white font-black rounded-2xl hover:shadow-xl shadow-red-200 transition-all hover:scale-[1.02] active:scale-95">
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Enhanced Company Settings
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
    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row items-center gap-8 bg-gradient-to-r from-slate-50 to-blue-50/30">
          <div className="relative group">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 flex items-center justify-center text-white text-4xl font-black shadow-2xl shadow-blue-200 overflow-hidden">
              {formData.logoImage ? <img src={formData.logoImage} alt="Logo" className="w-full h-full object-cover" /> : formData.logo}
            </div>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute -bottom-3 -right-3 p-3 bg-white rounded-2xl shadow-xl border-2 border-slate-100 text-blue-600 hover:scale-110 transition-transform active:scale-95">
              <Upload size={18} />
            </button>
          </div>
          <div className="text-center md:text-left flex-1">
            <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-1">Company Profile</h2>
            <p className="text-sm text-slate-500 font-medium">Manage your organization details</p>
            {formData.logoImage && (
              <button type="button" onClick={removeLogo} className="text-[10px] font-bold text-red-500 uppercase tracking-widest mt-3 hover:underline">
                Remove Logo
              </button>
            )}
          </div>
          <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleLogoUpload} />
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Company Name</label>
              <input required className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl font-bold text-slate-800 focus:border-blue-500 focus:bg-white transition-all" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Logo Initials</label>
              <input maxLength={2} required className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl font-black text-slate-800 uppercase text-center tracking-widest focus:border-blue-500 focus:bg-white transition-all" value={formData.logo} onChange={e => setFormData({ ...formData, logo: e.target.value.toUpperCase() })} />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email Address</label>
              <input type="email" required className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-medium focus:border-blue-500 focus:bg-white transition-all" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone Number</label>
              <input required className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-medium focus:border-blue-500 focus:bg-white transition-all" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Business Address</label>
            <textarea rows={3} required className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-medium focus:border-blue-500 focus:bg-white transition-all resize-none" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} />
          </div>
          <div className="pt-6 border-t border-slate-100 flex justify-end gap-4">
            <button type="submit" className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-10 py-4 rounded-2xl font-black flex items-center gap-2 hover:shadow-2xl shadow-blue-200 transition-all hover:scale-[1.02] active:scale-95">
              <Save size={20} /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Enhanced Stat Card
function StatCard({ title, value, icon, subtitle, trend, color = 'blue' }) {
  const colors = {
    blue: 'from-blue-500 to-blue-600 shadow-blue-200',
    amber: 'from-amber-500 to-amber-600 shadow-amber-200',
    emerald: 'from-emerald-500 to-emerald-600 shadow-emerald-200',
    slate: 'from-slate-500 to-slate-600 shadow-slate-200'
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-lg hover:shadow-xl transition-all duration-300 group hover:scale-[1.02]">
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 bg-gradient-to-br ${colors[color]} rounded-2xl text-white shadow-lg`}>
          {icon}
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-emerald-600 text-xs font-bold">
            <TrendingUp size={14} />
            <span>{trend}</span>
          </div>
        )}
      </div>
      <h3 className="text-slate-400 text-[10px] uppercase font-black tracking-widest mb-2">{title}</h3>
      <div className="text-3xl font-black text-slate-900 mb-1">{value}</div>
      <p className="text-xs text-slate-500 font-bold">{subtitle}</p>
    </div>
  );
}

// Enhanced Dashboard
function Dashboard({ stats, invoices, clients, setView }) {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
        <StatCard title="Total Revenue" value={`₹${formatCurrency(stats.total)}`} icon={<DollarSign size={24} />} subtitle={`${stats.count} Total Invoices`} color="blue" trend="+12.5%" />
        <StatCard title="Pending Amount" value={`₹${formatCurrency(stats.pending)}`} icon={<Clock size={24} />} subtitle="Awaiting payment" color="amber" />
        <StatCard title="Collected" value={`₹${formatCurrency(stats.paid)}`} icon={<CheckCircle2 size={24} />} subtitle="Successfully received" color="emerald" />
        <StatCard title="Active Clients" value={clients.length} icon={<Users size={24} />} subtitle="Total clients" color="slate" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-transparent">
            <div>
              <h2 className="font-black text-slate-800 text-lg">Recent Transactions</h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">Latest invoice activity</p>
            </div>
            <button onClick={() => setView('invoices')} className="text-xs text-blue-600 font-black uppercase hover:underline">View All →</button>
          </div>
          {invoices.length === 0 ? (
            <EmptyState 
              icon={<FileText size={48} />} 
              title="No invoices yet" 
              description="Create your first invoice to get started"
              action={<button onClick={() => setView('create-invoice')} className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-blue-200 hover:scale-105 transition-transform">Create Invoice</button>}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-400 font-black uppercase text-[10px] tracking-widest">
                  <tr>
                    <th className="px-6 py-4">Invoice #</th>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.slice(0, 5).map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4 font-mono font-black text-blue-600">{inv.number}</td>
                      <td className="px-6 py-4 text-slate-600 font-medium">{inv.date}</td>
                      <td className="px-6 py-4 font-black text-slate-900">₹{formatCurrency(inv.total)}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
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

        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-6 text-white shadow-2xl shadow-blue-200">
          <h3 className="text-sm font-black uppercase tracking-widest opacity-80 mb-6">Quick Actions</h3>
          <div className="space-y-3">
            <button onClick={() => setView('create-invoice')} className="w-full bg-white/20 backdrop-blur-sm hover:bg-white/30 p-4 rounded-2xl text-left font-bold transition-all hover:scale-[1.02] active:scale-95">
              <div className="flex items-center gap-3">
                <Plus size={20} />
                <span>New Invoice</span>
              </div>
            </button>
            <button onClick={() => setView('clients')} className="w-full bg-white/20 backdrop-blur-sm hover:bg-white/30 p-4 rounded-2xl text-left font-bold transition-all hover:scale-[1.02] active:scale-95">
              <div className="flex items-center gap-3">
                <Users size={20} />
                <span>Add Client</span>
              </div>
            </button>
            <button onClick={() => setView('settings')} className="w-full bg-white/20 backdrop-blur-sm hover:bg-white/30 p-4 rounded-2xl text-left font-bold transition-all hover:scale-[1.02] active:scale-95">
              <div className="flex items-center gap-3">
                <Settings size={20} />
                <span>Settings</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Enhanced Invoice List with empty state
function InvoiceList({ invoices, clients, onAdd, onEdit, onDelete, onPreview }) {
  const [searchTerm, setSearchTerm] = useState('');
  const filteredInvoices = invoices.filter(inv => {
    const client = clients.find(c => c.id === inv.clientId);
    return inv.number.toLowerCase().includes(searchTerm.toLowerCase()) || client?.name.toLowerCase().includes(searchTerm.toLowerCase());
  });

  if (invoices.length === 0) {
    return (
      <div className="animate-in fade-in duration-500">
        <EmptyState 
          icon={<FileText size={56} />} 
          title="No invoices created yet" 
          description="Start by creating your first invoice to manage your billing efficiently"
          action={
            <button onClick={onAdd} className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2 shadow-2xl shadow-blue-200 hover:scale-105 transition-transform">
              <Plus size={20} /> Create Your First Invoice
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="animate-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Search invoices or clients..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-500 text-sm font-medium transition-all shadow-sm" 
          />
        </div>
        <button onClick={onAdd} className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3.5 rounded-2xl font-black flex items-center gap-2 shadow-xl shadow-blue-200 hover:scale-[1.02] active:scale-95 transition-all">
          <Plus size={20} /> New Invoice
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-gradient-to-r from-slate-50 to-blue-50/30 text-slate-400 font-black uppercase text-[10px] tracking-widest border-b-2 border-slate-100">
            <tr>
              <th className="px-6 py-5">Invoice</th>
              <th className="px-6 py-5">Client</th>
              <th className="px-6 py-5">Type</th>
              <th className="px-6 py-5">Date</th>
              <th className="px-6 py-5">Amount</th>
              <th className="px-6 py-5">Status</th>
              <th className="px-6 py-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredInvoices.map((inv) => (
              <tr key={inv.id} className="hover:bg-slate-50 transition-colors group">
                <td className="px-6 py-5 font-mono font-black text-blue-600">{inv.number}</td>
                <td className="px-6 py-5 font-bold text-slate-800">{clients.find(c => c.id === inv.clientId)?.name || 'Unknown'}</td>
                <td className="px-6 py-5">
                  <div className="flex items-center gap-2">
                    {inv.billType === 'GST' ? <ShieldCheck size={14} className="text-blue-600" /> : <Ban size={14} className="text-slate-400" />}
                    <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase border ${inv.billType === 'GST' ? 'border-blue-200 bg-blue-50 text-blue-600' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
                      {inv.billType}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-5 text-slate-600 font-medium">{inv.date}</td>
                <td className="px-6 py-5 font-black text-slate-900">₹{formatCurrency(inv.total)}</td>
                <td className="px-6 py-5">
                  <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase ${inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>{inv.status}</span>
                </td>
                <td className="px-6 py-5 text-right">
                  <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => onPreview(inv)} className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all hover:scale-110"><Eye size={18} /></button>
                    <button onClick={() => onEdit(inv)} className="p-2.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all hover:scale-110"><Pencil size={18} /></button>
                    <button onClick={() => onDelete(inv.id)} className="p-2.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all hover:scale-110"><Trash2 size={18} /></button>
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

// Invoice Preview - keeping original but with minor enhancements
function InvoicePreview({ invoice, company, client, onClose }) {
  const handlePrint = () => window.print();
  const isGST = invoice.billType === 'GST';
  const subtotal = roundToTwo(invoice.items.reduce((sum, item) => sum + (item.qty * item.price), 0));
  const tax = isGST ? roundToTwo(invoice.items.reduce((sum, item) => sum + (item.qty * item.price * (item.tax / 100)), 0)) : 0.00;

  return (
    <div className="flex flex-col items-center min-h-full py-10 animate-in fade-in slide-in-from-bottom-8">
      <div className="w-[800px] flex justify-between items-center mb-6 no-print">
        <button onClick={onClose} className="flex items-center gap-2 text-slate-600 font-bold hover:text-slate-900 transition-colors px-4 py-2 rounded-xl hover:bg-white">
          <ArrowLeft size={20} /> Back to List
        </button>
        <button onClick={handlePrint} className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-6 py-3 rounded-xl font-black flex items-center gap-2 shadow-2xl shadow-slate-300 transition-all hover:scale-[1.02] active:scale-95">
          <Printer size={20} /> Print / Save PDF
        </button>
      </div>

      <div id="printable-area" className="w-[800px] bg-white shadow-2xl p-16 flex flex-col min-h-[1050px] relative overflow-hidden text-slate-900">
        <div className="flex justify-between items-start relative z-10 mb-12">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 bg-slate-900 rounded-xl flex items-center justify-center text-white font-black text-xl overflow-hidden">
                {company.logoImage ? <img src={company.logoImage} alt="Logo" className="w-full h-full object-cover" /> : company.logo}
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight uppercase">{company.name}</h2>
            </div>
            <div className="text-xs text-slate-500 font-medium space-y-1">
              <p className="flex items-center gap-2"><MapPin size={12} /> {company.address}</p>
              <p className="flex items-center gap-2"><Mail size={12} /> {company.email}</p>
              <p className="flex items-center gap-2"><Phone size={12} /> {company.phone}</p>
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-2xl font-black text-slate-900 uppercase mb-4 leading-none">{isGST ? 'Tax Invoice' : 'Bill of Supply'}</h1>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{isGST ? 'Invoice #' : 'Bill #'}</p>
            <p className="text-xl font-mono font-black text-slate-900">{invoice.number}</p>
          </div>
        </div>

        <hr className="border-slate-200 mb-12" />

        <div className="grid grid-cols-2 gap-20 mb-16 relative z-10">
          <div className="space-y-4">
            <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest">Bill To</h3>
            <div>
              <p className="text-xl font-black text-slate-900">{client?.name}</p>
              <p className="text-sm text-slate-500 mt-2 font-medium leading-relaxed">{client?.address}</p>
            </div>
            {client?.gst && isGST && (
              <div className="pt-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GSTIN</p>
                <p className="text-xs font-bold font-mono mt-1">{client?.gst}</p>
              </div>
            )}
          </div>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-8">
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Issued</p><p className="text-sm font-bold">{invoice.date}</p></div>
              <div><p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Due</p><p className="text-sm font-bold">{invoice.dueDate}</p></div>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Payment Status</p>
              <span className={`text-xs font-black px-3 py-1.5 rounded-lg border uppercase ${invoice.status === 'Paid' ? 'border-emerald-200 bg-emerald-50 text-emerald-600' : 'border-amber-200 bg-amber-50 text-amber-600'}`}>{invoice.status}</span>
            </div>
          </div>
        </div>

        <div className="flex-1 relative z-10">
          <table className="w-full text-left">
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
                const lineTax = isGST ? roundToTwo((item.qty * item.price) * (item.tax/100)) : 0;
                const itemTotal = roundToTwo((item.qty * item.price) + lineTax);
                return (
                  <tr key={i}>
                    <td className="py-6 font-bold text-slate-800">{item.description}</td>
                    <td className="py-6 text-center font-bold text-slate-500">{item.qty}</td>
                    <td className="py-6 text-right font-bold text-slate-500">₹{formatCurrency(item.price)}</td>
                    {isGST && <td className="py-6 text-center font-bold text-slate-500">{item.tax}%</td>}
                    <td className="py-6 text-right font-black text-slate-900">₹{formatCurrency(itemTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-12 flex justify-end relative z-10">
          <div className="w-80 space-y-3">
            <div className="flex justify-between text-sm font-bold text-slate-500">
              <span>{isGST ? 'Subtotal' : 'Net Total'}</span>
              <span>₹{formatCurrency(subtotal)}</span>
            </div>
            {isGST && (
              <div className="flex justify-between text-sm font-bold text-slate-500">
                <span>Tax Total</span>
                <span>₹{formatCurrency(tax)}</span>
              </div>
            )}
            <div className="flex justify-between text-3xl font-black text-slate-900 pt-6 border-t-4 border-slate-900">
              <span>Grand Total</span>
              <span>₹{formatCurrency(invoice.total)}</span>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-20 relative z-10">
          <div className="grid grid-cols-2 gap-10">
            <div>
              <h4 className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest">Payment Terms</h4>
              <p className="text-[10px] text-slate-400 leading-relaxed">Payment due Net 30 days from invoice date. {isGST ? 'GST tax credit available.' : 'This is a Bill of Supply; no tax credit available.'}</p>
            </div>
            <div className="text-right flex flex-col items-end justify-end">
              <div className="w-48 h-16 border-b-2 border-slate-200 mb-2"></div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Authorized Signature</p>
              <p className="text-xs font-bold text-slate-600 mt-1">For {company.name}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Enhanced Client List with empty state
function ClientList({ clients, onAdd, onEdit, onDelete }) {
  const [searchTerm, setSearchTerm] = useState('');
  const filteredClients = clients.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.email.toLowerCase().includes(searchTerm.toLowerCase()));

  if (clients.length === 0) {
    return (
      <div className="animate-in fade-in duration-500">
        <EmptyState 
          icon={<Users size={56} />} 
          title="No clients added yet" 
          description="Add your first client to start creating invoices and managing relationships"
          action={
            <button onClick={onAdd} className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2 shadow-2xl shadow-slate-300 hover:scale-105 transition-transform">
              <Plus size={20} /> Add Your First Client
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="animate-in slide-in-from-bottom-4 duration-500 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Search clients..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            className="w-full pl-12 pr-4 py-3.5 bg-white border-2 border-slate-200 rounded-2xl focus:outline-none focus:border-blue-500 text-sm font-medium transition-all shadow-sm" 
          />
        </div>
        <button onClick={onAdd} className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-6 py-3.5 rounded-2xl font-black flex items-center gap-2 hover:shadow-2xl shadow-slate-300 transition-all hover:scale-[1.02] active:scale-95">
          <Plus size={20} /> Add Client
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredClients.map(client => {
          const used = roundToTwo(client.totalQuotation - client.remainingQuotation);
          const percentUsed = (used / client.totalQuotation) * 100;
          return (
            <div key={client.id} className="bg-white rounded-3xl border border-slate-200 shadow-lg hover:shadow-2xl transition-all duration-300 flex flex-col overflow-hidden group hover:scale-[1.02]">
              <div className="p-6 space-y-4 flex-1">
                <div className="flex justify-between items-start">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center text-blue-600 font-black text-2xl shadow-lg shadow-blue-100">
                    {client.name.charAt(0)}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => onEdit(client)} className="p-2.5 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all hover:scale-110"><Pencil size={16} /></button>
                    <button onClick={() => onDelete(client.id)} className="p-2.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all hover:scale-110"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div>
                  <h3 className="font-black text-slate-800 text-xl tracking-tight leading-tight mb-2">{client.name}</h3>
                  <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5 mb-1"><Mail size={12} /> {client.email}</p>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-400 mt-2">
                    <Hash size={12} />
                    <span className="uppercase font-mono">{client.gst}</span>
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100">
                  <div className="flex justify-between items-end mb-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Utilization</span>
                    <span className="text-xs font-black text-slate-700">{percentUsed.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-2 shadow-inner">
                    <div 
                      className={`h-full transition-all duration-700 rounded-full ${percentUsed > 90 ? 'bg-gradient-to-r from-red-500 to-red-600' : 'bg-gradient-to-r from-blue-600 to-blue-700'}`} 
                      style={{ width: `${Math.min(100, percentUsed)}%` }} 
                    />
                  </div>
                  <div className="flex justify-between text-xs font-bold text-slate-500">
                    <span>₹{formatCurrency(used)}</span>
                    <span>of ₹{formatCurrency(client.totalQuotation)}</span>
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 bg-gradient-to-r from-slate-50 to-blue-50/30 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-black">Remaining</span>
                <span className="font-black text-slate-900">₹{formatCurrency(client.remainingQuotation)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Enhanced Client Modal
function ClientModal({ client, onSave, onClose }) {
  const [formData, setFormData] = useState({
    name: client?.name || '',
    email: client?.email || '',
    phone: client?.phone || '',
    gst: client?.gst || '',
    address: client?.address || '',
    totalQuotation: client?.totalQuotation || 0.00
  });

  const handleSubmit = (e) => { 
    e.preventDefault(); 
    onSave({ ...formData, totalQuotation: roundToTwo(parseFloat(formData.totalQuotation) || 0) }); 
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/70 backdrop-blur-md animate-in fade-in duration-300">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-slate-50 to-blue-50/30">
          <div>
            <h2 className="text-2xl font-black text-slate-800 tracking-tight">{client ? 'Edit Client' : 'Add New Client'}</h2>
            <p className="text-xs text-slate-500 font-medium mt-1">Manage client information and project quota</p>
          </div>
          <button onClick={onClose} className="p-2.5 hover:bg-slate-100 rounded-xl text-slate-400 transition-all hover:scale-110">
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Client Name *</label>
            <input 
              required 
              className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl font-bold text-slate-800 focus:border-blue-500 focus:bg-white transition-all" 
              value={formData.name} 
              onChange={e => setFormData({...formData, name: e.target.value})} 
              placeholder="Enter client name"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email *</label>
              <input 
                type="email" 
                required 
                className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-medium focus:border-blue-500 focus:bg-white transition-all" 
                value={formData.email} 
                onChange={e => setFormData({...formData, email: e.target.value})} 
                placeholder="client@example.com"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone *</label>
              <input 
                required 
                className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-medium focus:border-blue-500 focus:bg-white transition-all" 
                value={formData.phone} 
                onChange={e => setFormData({...formData, phone: e.target.value})} 
                placeholder="+91 XXXXX XXXXX"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GST Number *</label>
            <input 
              required 
              className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl font-mono text-sm font-bold uppercase tracking-wider focus:border-blue-500 focus:bg-white transition-all" 
              value={formData.gst} 
              onChange={e => setFormData({...formData, gst: e.target.value.toUpperCase()})} 
              placeholder="XX AAAAA XXXX X XX"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Address *</label>
            <textarea 
              rows={3} 
              required 
              className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-medium focus:border-blue-500 focus:bg-white transition-all resize-none" 
              value={formData.address} 
              onChange={e => setFormData({...formData, address: e.target.value})} 
              placeholder="Enter complete address"
            />
          </div>
          <div className="p-6 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-3xl space-y-4 border-2 border-blue-200 shadow-lg">
            <div className="flex items-center gap-2">
              <Wallet size={20} className="text-blue-600" />
              <h4 className="font-black text-blue-900 text-sm">Project Quota Value</h4>
            </div>
            <div className="relative">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-blue-600 text-lg">₹</span>
              <input 
                type="number" 
                step="0.01" 
                required 
                className="w-full pl-10 pr-4 py-5 bg-white border-2 border-blue-200 rounded-2xl font-black text-2xl text-blue-700 focus:border-blue-600 outline-none transition-colors shadow-sm" 
                value={formData.totalQuotation} 
                onChange={e => setFormData({...formData, totalQuotation: e.target.value})} 
                placeholder="0.00"
              />
            </div>
            <p className="text-xs text-blue-700 font-medium">This is the total project value that can be billed to this client</p>
          </div>
        </form>
        <div className="p-8 border-t border-slate-100 flex gap-4 bg-slate-50">
          <button type="button" onClick={onClose} className="flex-1 py-4 font-black text-slate-500 hover:text-slate-700 transition-colors hover:bg-slate-100 rounded-2xl">
            Cancel
          </button>
          <button onClick={handleSubmit} className="flex-[2] py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-2xl font-black shadow-xl shadow-blue-200 hover:shadow-2xl transition-all hover:scale-[1.02] active:scale-95">
            {client ? 'Update Client' : 'Add Client'}
          </button>
        </div>
      </div>
    </div>
  );
}

// Enhanced Invoice Form
function InvoiceForm({ clients, editingInvoice, onSubmit, onCancel }) {
  const [clientId, setClientId] = useState(editingInvoice?.clientId || clients[0]?.id || '');
  const [billType, setBillType] = useState(editingInvoice?.billType || 'GST');
  const [invoiceNumber, setInvoiceNumber] = useState(editingInvoice?.number || `INV-2026-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`);
  const [date, setDate] = useState(editingInvoice?.date || new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(editingInvoice?.dueDate || new Date(Date.now() + 2592000000).toISOString().split('T')[0]);
  const [status, setStatus] = useState(editingInvoice?.status || 'Pending');
  const [items, setItems] = useState(editingInvoice?.items || [{ id: Date.now(), description: '', qty: 1, price: 0, tax: 18 }]);

  const selectedClient = clients.find(c => c.id === clientId);
  const isGST = billType === 'GST';

  const totals = useMemo(() => {
    const sub = items.reduce((sum, item) => sum + (item.qty * item.price), 0);
    const tx = isGST ? items.reduce((sum, item) => sum + (item.qty * item.price * (item.tax / 100)), 0) : 0;
    return { subtotal: roundToTwo(sub), taxAmount: roundToTwo(tx), total: roundToTwo(sub + tx) };
  }, [items, isGST]);

  const effectiveRemaining = useMemo(() => {
    if (!selectedClient) return 0;
    return editingInvoice && editingInvoice.clientId === selectedClient.id 
      ? roundToTwo(selectedClient.remainingQuotation + editingInvoice.total) 
      : roundToTwo(selectedClient.remainingQuotation);
  }, [selectedClient, editingInvoice]);

  const addItem = () => setItems([...items, { id: Date.now(), description: '', qty: 1, price: 0, tax: 18 }]);
  const removeItem = (id) => items.length > 1 && setItems(items.filter(i => i.id !== id));
  const updateItem = (id, field, value) => {
    let finalVal = value;
    if (field === 'price') finalVal = roundToTwo(parseFloat(value) || 0);
    setItems(items.map(item => item.id === id ? { ...item, [field]: finalVal } : item));
  };

  const handleSubmit = (e) => { 
    e.preventDefault(); 
    onSubmit({ clientId, billType, number: invoiceNumber, date, dueDate, status, items, total: totals.total }); 
  };

  if (clients.length === 0) {
    return (
      <div className="animate-in fade-in duration-500">
        <EmptyState 
          icon={<Users size={56} />} 
          title="No clients available" 
          description="You need to add at least one client before creating an invoice"
          action={
            <button onClick={onCancel} className="bg-gradient-to-r from-slate-900 to-slate-800 text-white px-8 py-4 rounded-2xl font-black flex items-center gap-2 shadow-2xl shadow-slate-300 hover:scale-105 transition-transform">
              <ArrowLeft size={20} /> Go Back
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto animate-in fade-in zoom-in duration-300 pb-20 no-print">
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-slate-50 via-blue-50/30 to-slate-50 px-8 py-8 border-b border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex gap-4 items-center">
            <div className="p-4 bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl text-white shadow-xl shadow-blue-200">
              <Receipt size={28} />
            </div>
            <div>
              <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-2">{editingInvoice ? 'Edit Invoice' : 'Create New Invoice'}</h2>
              <div className="flex gap-2">
                <button 
                  type="button" 
                  onClick={() => setBillType('GST')} 
                  className={`flex items-center gap-2 text-xs font-black px-4 py-2 rounded-xl border-2 transition-all ${billType === 'GST' ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white border-blue-600 shadow-lg shadow-blue-200' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}
                >
                  <ShieldCheck size={14} /> TAX INVOICE
                </button>
                <button 
                  type="button" 
                  onClick={() => setBillType('Non-GST')} 
                  className={`flex items-center gap-2 text-xs font-black px-4 py-2 rounded-xl border-2 transition-all ${billType === 'Non-GST' ? 'bg-gradient-to-r from-slate-900 to-slate-800 text-white border-slate-900 shadow-lg shadow-slate-300' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}
                >
                  <Ban size={14} /> BILL OF SUPPLY
                </button>
              </div>
            </div>
          </div>
          <div className="bg-white px-5 py-4 rounded-2xl border-2 border-slate-200 flex items-center gap-4 shadow-lg">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Document #</span>
            <input 
              value={invoiceNumber} 
              onChange={e => setInvoiceNumber(e.target.value)} 
              className="font-mono font-black text-blue-600 bg-transparent border-none focus:ring-0 p-0 text-right w-44 text-lg" 
            />
          </div>
        </div>

        <div className="p-8 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Select Client</label>
              <select 
                disabled={!!editingInvoice} 
                value={clientId} 
                onChange={e => setClientId(e.target.value)} 
                className="w-full p-5 bg-slate-50 border-2 border-slate-200 rounded-2xl font-bold text-lg disabled:opacity-50 transition-all focus:border-blue-500 focus:bg-white"
              >
                {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {selectedClient && (
                <div className="flex items-center gap-4 p-5 bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-2xl border-2 border-blue-200 shadow-lg">
                  <div className="p-3 bg-blue-600 rounded-xl text-white">
                    <Wallet size={24} />
                  </div>
                  <div className="flex-1">
                    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Available Quota</p>
                    <p className="text-2xl font-black text-blue-700">₹{formatCurrency(effectiveRemaining)}</p>
                  </div>
                </div>
              )}
            </div>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Calendar size={12} /> Invoice Date
                  </label>
                  <input 
                    type="date" 
                    value={date} 
                    onChange={e => setDate(e.target.value)} 
                    className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-bold focus:border-blue-500 focus:bg-white transition-all" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <Calendar size={12} /> Due Date
                  </label>
                  <input 
                    type="date" 
                    value={dueDate} 
                    onChange={e => setDueDate(e.target.value)} 
                    className="w-full p-4 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm font-bold focus:border-blue-500 focus:bg-white transition-all" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Payment Status</label>
                <div className="flex gap-3">
                  {['Pending', 'Paid'].map(s => (
                    <button 
                      key={s} 
                      type="button" 
                      onClick={() => setStatus(s)} 
                      className={`flex-1 px-6 py-3.5 rounded-2xl text-xs font-black tracking-widest transition-all ${status === s ? 'bg-gradient-to-r from-slate-900 to-slate-800 text-white shadow-xl shadow-slate-300 scale-[1.02]' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-black text-slate-800 uppercase text-sm tracking-widest">Line Items</h3>
              <button 
                type="button" 
                onClick={addItem} 
                className="text-blue-600 text-xs font-black uppercase flex items-center gap-2 hover:bg-blue-50 px-4 py-2 rounded-xl transition-all tracking-widest hover:scale-105"
              >
                <Plus size={16} /> Add Item
              </button>
            </div>
            <div className="space-y-3">
              {items.map((item, index) => (
                <div key={item.id} className="grid grid-cols-12 gap-4 items-end p-6 bg-gradient-to-r from-slate-50 to-white border-2 border-slate-200 rounded-3xl shadow-sm transition-all hover:shadow-lg hover:border-slate-300">
                  <div className={`space-y-2 ${isGST ? 'col-span-5' : 'col-span-7'}`}>
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Description</label>
                    <input 
                      required 
                      value={item.description} 
                      onChange={e => updateItem(item.id, 'description', e.target.value)} 
                      className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-medium focus:border-blue-500 outline-none transition-all" 
                      placeholder="Item description"
                    />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Quantity</label>
                    <input 
                      type="number" 
                      step="1" 
                      value={item.qty} 
                      onChange={e => updateItem(item.id, 'qty', parseInt(e.target.value) || 0)} 
                      className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold text-center outline-none focus:border-blue-500 transition-all" 
                    />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Rate</label>
                    <input 
                      type="number" 
                      step="0.01" 
                      value={item.price} 
                      onChange={e => updateItem(item.id, 'price', e.target.value)} 
                      className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold outline-none focus:border-blue-500 transition-all" 
                      placeholder="0.00"
                    />
                  </div>
                  {isGST && (
                    <div className="col-span-2 space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">GST %</label>
                      <input 
                        type="number" 
                        step="0.01" 
                        value={item.tax} 
                        onChange={e => updateItem(item.id, 'tax', parseFloat(e.target.value) || 0)} 
                        className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl text-sm font-bold outline-none focus:border-blue-500 transition-all" 
                      />
                    </div>
                  )}
                  <div className="col-span-1 flex justify-center pb-1">
                    <button 
                      type="button" 
                      onClick={() => removeItem(item.id)} 
                      disabled={items.length === 1}
                      className="p-3 text-slate-300 hover:text-red-500 transition-all hover:bg-red-50 rounded-xl disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed hover:scale-110"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row justify-between pt-8 border-t-2 border-slate-100 gap-8">
            <div className="flex-1">
              {selectedClient && totals.total > effectiveRemaining && (
                <div className="flex items-start gap-4 p-5 bg-gradient-to-r from-red-50 to-red-100/50 border-2 border-red-200 rounded-2xl text-red-700 font-bold text-sm shadow-lg animate-pulse">
                  <AlertCircle size={24} className="flex-shrink-0 mt-0.5"/>
                  <div>
                    <p className="font-black uppercase tracking-wider">Budget Exceeded</p>
                    <p className="text-xs mt-1 font-medium">Invoice total exceeds client's available quota by ₹{formatCurrency(totals.total - effectiveRemaining)}</p>
                  </div>
                </div>
              )}
            </div>
            <div className={`w-full lg:w-96 p-8 rounded-3xl text-white space-y-6 shadow-2xl transition-all duration-500 ${isGST ? 'bg-gradient-to-br from-blue-600 to-blue-700 shadow-blue-200' : 'bg-gradient-to-br from-slate-900 to-slate-800 shadow-slate-300'}`}>
              <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Invoice Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between text-sm font-bold opacity-90">
                  <span>{isGST ? 'Subtotal' : 'Net Amount'}</span>
                  <span>₹{formatCurrency(totals.subtotal)}</span>
                </div>
                {isGST && (
                  <div className="flex justify-between text-sm font-bold opacity-90">
                    <span>GST Amount</span>
                    <span>₹{formatCurrency(totals.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-3xl font-black pt-6 border-t-2 border-white/20">
                  <span>Total</span>
                  <span>₹{formatCurrency(totals.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-slate-50 to-blue-50/30 p-8 flex justify-end gap-6 no-print border-t border-slate-200">
          <button 
            type="button" 
            onClick={onCancel} 
            className="font-black text-sm uppercase tracking-widest text-slate-500 hover:text-slate-700 px-6 py-4 transition-all hover:bg-white rounded-2xl"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            className={`px-12 py-4 rounded-2xl font-black text-white shadow-2xl transition-all hover:scale-[1.02] active:scale-95 ${isGST ? 'bg-gradient-to-r from-blue-600 to-blue-700 shadow-blue-200' : 'bg-gradient-to-r from-slate-900 to-slate-800 shadow-slate-300'}`}
          >
            {editingInvoice ? 'Update Invoice' : 'Create Invoice'}
          </button>
        </div>
      </form>
    </div>
  );
}