# Invoicer — MongoDB Edition

## MongoDB Connection
```
mongodb://localhost:27017/invoicer_db
```
Database: `invoicer_db`

---

## Project Structure
```
invoicer/
├── backend/
│   ├── models/
│   │   ├── Company.js        ← Mongoose schema
│   │   ├── Client.js         ← No remainingQuotation stored (computed via aggregation)
│   │   └── Invoice.js        ← Pre-save hook recomputes total from items
│   ├── routes/
│   │   ├── companies.js
│   │   ├── clients.js        ← Real-time quota computation via MongoDB $group
│   │   └── invoices.js       ← Sequential invoice numbering, dashboard stats
│   ├── server.js
│   ├── seed.js
│   └── .env
└── frontend/
    └── src/
        ├── api.js            ← Centralised API layer
        └── App.jsx           ← React frontend
```

---

## Setup

### 1. Start MongoDB
Make sure MongoDB is running on `localhost:27017`.
```bash
# Windows (if installed as service)
net start MongoDB

# macOS / Linux
mongod --dbpath /data/db
```

### 2. Backend
```bash
cd backend
npm install
node seed.js        # Populate initial data
npm run dev         # Start server on :5000
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev         # Start Vite on :5173
```

Open: http://localhost:5173

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET    | /api/companies | List all companies |
| POST   | /api/companies | Create company |
| PATCH  | /api/companies/:id | Update company |
| DELETE | /api/companies/:id | Delete + cascade |
| GET    | /api/clients?companyId= | List clients (with live remainingQuotation) |
| POST   | /api/clients | Create client |
| PATCH  | /api/clients/:id | Update client |
| DELETE | /api/clients/:id?force=true | Delete client |
| GET    | /api/invoices?companyId= | List invoices |
| GET    | /api/invoices/next-number?companyId=&billType= | Get next unique invoice number |
| GET    | /api/invoices/dashboard/stats?companyId= | Aggregated financial stats |
| POST   | /api/invoices | Create invoice |
| PATCH  | /api/invoices/:id | Update invoice |
| PATCH  | /api/invoices/:id/status | Quick status change |
| DELETE | /api/invoices/:id | Delete invoice |
| GET    | /api/health | DB health check |

---

## Key Design Decisions (Fixes Applied)

| Bug Fixed | How |
|-----------|-----|
| Data loss on refresh | All data persisted in MongoDB |
| `remainingQuotation` sync bugs | Never stored — computed via `$group` aggregation on every read |
| Duplicate invoice numbers | Sequential server-side generation + unique compound index |
| `Date.now()` ID collisions | MongoDB `ObjectId` (globally unique) |
| Non-atomic multi-setState | Single API call per operation |
| Blob URL memory leak | Logo stored as base64 `FileReader`, not `createObjectURL` |
| UTC date bug | Frontend uses `toLocaleDateString('en-CA')` for local date |
| Mobile-invisible action buttons | `md:opacity-0 opacity-100` — always visible on touch |
| `formatCurrency` wrong locale | Uses `'en-IN'` locale |
| GST required field | Made optional in ClientModal |
| Submit despite over-budget | Submit button `disabled={overBudget}` |
| Price rounds mid-typing | Price only rounded `onBlur`, not `onChange` |
| Toast timer resets | `useRef` + stable `[]` dep array in Toast |
