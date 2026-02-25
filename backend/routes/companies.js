const router  = require('express').Router();
const Company = require('../models/Company');
const Client  = require('../models/Client');
const Invoice = require('../models/Invoice');

// GET /api/companies — list all
router.get('/', async (_req, res, next) => {
  try {
    const companies = await Company.find().sort({ createdAt: 1 });
    res.json(companies);
  } catch (err) { next(err); }
});

// POST /api/companies — create
router.post('/', async (req, res, next) => {
  try {
    const company = await Company.create(req.body);
    res.status(201).json(company);
  } catch (err) { next(err); }
});

// PATCH /api/companies/:id — update
router.patch('/:id', async (req, res, next) => {
  try {
    const company = await Company.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!company) return res.status(404).json({ error: 'Company not found' });
    res.json(company);
  } catch (err) { next(err); }
});

// DELETE /api/companies/:id — delete company + all its clients + invoices
router.delete('/:id', async (req, res, next) => {
  try {
    const company = await Company.findById(req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found' });

    // Cascade delete
    await Client.deleteMany({ companyId: req.params.id });
    await Invoice.deleteMany({ companyId: req.params.id });
    await company.deleteOne();

    res.json({ message: 'Company and all related data deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
