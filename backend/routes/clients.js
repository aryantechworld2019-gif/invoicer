const router  = require('express').Router();
const { Types } = require('mongoose');
const Client  = require('../models/Client');
const Invoice = require('../models/Invoice');

// ── Helper: compute remainingQuotation for a list of clientIds ──
// This fixes the #6 bug — remainingQuotation is NEVER stored; always derived.
async function attachRemainingQuotation(clients) {
  const clientIds = clients.map(c => c._id);

  // Sum invoices per clientId (exclude Cancelled)
  const billed = await Invoice.aggregate([
    { $match: { clientId: { $in: clientIds }, status: { $ne: 'Cancelled' } } },
    { $group: { _id: '$clientId', billed: { $sum: '$total' } } },
  ]);

  const billedMap = Object.fromEntries(billed.map(b => [b._id.toString(), b.billed]));

  return clients.map(c => {
    const billedAmount    = parseFloat((billedMap[c._id.toString()] || 0).toFixed(2));
    const remaining       = parseFloat((c.totalQuotation - billedAmount).toFixed(2));
    return { ...c.toObject(), remainingQuotation: remaining, billedAmount };
  });
}

// GET /api/clients?companyId=xxx
router.get('/', async (req, res, next) => {
  try {
    const { companyId } = req.query;
    if (!companyId) return res.status(400).json({ error: 'companyId query param required' });

    const clients = await Client.find({ companyId }).sort({ createdAt: 1 });
    const withRemaining = await attachRemainingQuotation(clients);
    res.json(withRemaining);
  } catch (err) { next(err); }
});

// POST /api/clients — create
router.post('/', async (req, res, next) => {
  try {
    const client = await Client.create(req.body);
    const [withRemaining] = await attachRemainingQuotation([client]);
    res.status(201).json(withRemaining);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ error: 'A client with this name already exists for this company' });
    next(err);
  }
});

// PATCH /api/clients/:id — update
router.patch('/:id', async (req, res, next) => {
  try {
    const client = await Client.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!client) return res.status(404).json({ error: 'Client not found' });
    const [withRemaining] = await attachRemainingQuotation([client]);
    res.json(withRemaining);
  } catch (err) { next(err); }
});

// DELETE /api/clients/:id — soft check: warn if invoices exist
router.delete('/:id', async (req, res, next) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ error: 'Client not found' });

    const { force } = req.query;

    const invoiceCount = await Invoice.countDocuments({ clientId: req.params.id });
    if (invoiceCount > 0 && force !== 'true') {
      return res.status(409).json({
        error: `Client has ${invoiceCount} invoice(s). Pass ?force=true to delete all.`,
        invoiceCount,
      });
    }

    // Cascade delete invoices if forced
    if (invoiceCount > 0) await Invoice.deleteMany({ clientId: req.params.id });
    await client.deleteOne();

    res.json({ message: 'Client deleted', invoicesDeleted: invoiceCount });
  } catch (err) { next(err); }
});

module.exports = router;
