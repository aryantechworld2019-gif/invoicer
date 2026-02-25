// ─────────────────────────────────────────────────────────
//  api.js — Centralised API layer for Invoicer frontend
//  All calls go through here. Never call fetch() in components.
// ─────────────────────────────────────────────────────────

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE}${path}`, opts);
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data   = data;
    throw err;
  }
  return data;
}

// ── Companies ─────────────────────────────────────────────
export const companiesApi = {
  list:   ()       => request('GET',    '/companies'),
  create: (body)   => request('POST',   '/companies', body),
  update: (id, b)  => request('PATCH',  `/companies/${id}`, b),
  delete: (id)     => request('DELETE', `/companies/${id}`),
};

// ── Clients ───────────────────────────────────────────────
export const clientsApi = {
  list:   (companyId)      => request('GET',    `/clients?companyId=${companyId}`),
  create: (body)           => request('POST',   '/clients', body),
  update: (id, body)       => request('PATCH',  `/clients/${id}`, body),
  delete: (id, force=false)=> request('DELETE', `/clients/${id}?force=${force}`),
};

// ── Invoices ──────────────────────────────────────────────
export const invoicesApi = {
  list:       (companyId)  => request('GET',    `/invoices?companyId=${companyId}`),
  get:        (id)         => request('GET',    `/invoices/${id}`),
  nextNumber: (companyId, billType) => request('GET', `/invoices/next-number?companyId=${companyId}&billType=${billType}`),
  create:     (body)       => request('POST',   '/invoices', body),
  update:     (id, body)   => request('PATCH',  `/invoices/${id}`, body),
  setStatus:  (id, status) => request('PATCH',  `/invoices/${id}/status`, { status }),
  delete:     (id)         => request('DELETE', `/invoices/${id}`),
  stats:      (companyId)  => request('GET',    `/invoices/dashboard/stats?companyId=${companyId}`),
};
