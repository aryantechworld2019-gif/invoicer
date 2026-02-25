const router  = require('express').Router();
const Invoice = require('../models/Invoice');
const Client  = require('../models/Client');

// ── Helper: generate next invoice number for a company ──
async function nextInvoiceNumber(companyId, billType) {
  const prefix = billType === 'GST' ? 'INV' : 'BILL';
  const year   = new Date().getFullYear();

  // Find highest sequence number for this company + prefix + year
  const last = await Invoice
    .findOne({ companyId, number: { $regex: `^${prefix}-${year}-` } })
    .sort({ number: -1 })
    .select('number');

  let seq = 1;
  if (last) {
    const parts = last.number.split('-');
    seq = parseInt(parts[parts.length - 1], 10) + 1;
  }

  return `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
}

// GET /api/invoices?companyId=xxx[&clientId=yyy]
router.get('/', async (req, res, next) => {
  try {
    const { companyId, clientId } = req.query;
    if (!companyId) return res.status(400).json({ error: 'companyId query param required' });

    const filter = { companyId };
    if (clientId) filter.clientId = clientId;

    const invoices = await Invoice.find(filter).sort({ date: -1 }).lean();
    res.json(invoices);
  } catch (err) { next(err); }
});

// GET /api/invoices/next-number?companyId=xxx&billType=GST
router.get('/next-number', async (req, res, next) => {
  try {
    const { companyId, billType = 'GST' } = req.query;
    if (!companyId) return res.status(400).json({ error: 'companyId required' });
    const number = await nextInvoiceNumber(companyId, billType);
    res.json({ number });
  } catch (err) { next(err); }
});

// GET /api/invoices/:id
router.get('/:id', async (req, res, next) => {
  try {
    const invoice = await Invoice.findById(req.params.id).lean();
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    res.json(invoice);
  } catch (err) { next(err); }
});

// POST /api/invoices — create
router.post('/', async (req, res, next) => {
  try {
    const { companyId, clientId, billType } = req.body;

    // Verify client belongs to the company
    const client = await Client.findOne({ _id: clientId, companyId });
    if (!client) return res.status(400).json({ error: 'Client does not belong to this company' });

    // Auto-generate invoice number if not supplied
    if (!req.body.number) {
      req.body.number = await nextInvoiceNumber(companyId, billType);
    }

    const invoice = await Invoice.create(req.body);

    // ── Quota check (informational — never blocks save) ──
    const { billedAmount } = await getBilledAmount(clientId);
    const remaining = parseFloat((client.totalQuotation - billedAmount).toFixed(2));
    if (remaining < 0) {
      console.warn(`⚠️  Client ${client.name} is over quota by ₹${Math.abs(remaining)}`);
    }

    res.status(201).json(invoice);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Invoice number already exists for this company' });
    next(err);
  }
});

// PATCH /api/invoices/:id — update
router.patch('/:id', async (req, res, next) => {
  try {
    // Prevent changing companyId / clientId after creation
    delete req.body.companyId;
    delete req.body.clientId;

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });

    Object.assign(invoice, req.body);
    await invoice.save();  // triggers pre-save hook to recompute total

    res.json(invoice);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'Invoice number already exists for this company' });
    next(err);
  }
});

// PATCH /api/invoices/:id/status — quick status update
router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['Pending', 'Paid', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const invoice = await Invoice.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    res.json(invoice);
  } catch (err) { next(err); }
});

// DELETE /api/invoices/:id — hard delete (use status=Cancelled for GST compliance instead)
router.delete('/:id', async (req, res, next) => {
  try {
    const invoice = await Invoice.findByIdAndDelete(req.params.id);
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    res.json({ message: 'Invoice deleted', id: req.params.id });
  } catch (err) { next(err); }
});

// ── Dashboard stats: GET /api/invoices/stats?companyId=xxx ──
router.get('/dashboard/stats', async (req, res, next) => {
  try {
    const { companyId } = req.query;
    if (!companyId) return res.status(400).json({ error: 'companyId required' });

    const stats = await Invoice.aggregate([
      { $match: { companyId: require('mongoose').Types.ObjectId.createFromHexString(companyId), status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: '$status',
          total: { $sum: '$total' },
          count: { $sum: 1 },
        },
      },
    ]);

    const result = { total: 0, paid: 0, pending: 0, count: 0 };
    stats.forEach(s => {
      result.total += s.total;
      result.count += s.count;
      if (s._id === 'Paid')    result.paid    = s.total;
      if (s._id === 'Pending') result.pending = s.total;
    });

    res.json(result);
  } catch (err) { next(err); }
});

// ── Internal helper ──
async function getBilledAmount(clientId) {
  const result = await Invoice.aggregate([
    { $match: { clientId: require('mongoose').Types.ObjectId.createFromHexString(clientId.toString()), status: { $ne: 'Cancelled' } } },
    { $group: { _id: null, billed: { $sum: '$total' } } },
  ]);
  return { billedAmount: result[0]?.billed || 0 };
}

module.exports = router;
