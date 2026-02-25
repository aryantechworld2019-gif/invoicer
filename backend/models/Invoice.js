const { Schema, model, Types } = require('mongoose');

// ── Line Item sub-schema ──────────────────────────────────────
const LineItemSchema = new Schema(
  {
    description: { type: String, required: true, trim: true },
    qty:         { type: Number, required: true, min: [1, 'Quantity must be at least 1'] },
    price:       { type: Number, required: true, min: [0, 'Price cannot be negative'] },
    tax:         { type: Number, default: 0, min: 0, max: 100 },
  },
  { _id: true }
);

// Virtual: line total including tax
LineItemSchema.virtual('lineTotal').get(function () {
  const base = this.qty * this.price;
  return parseFloat((base + base * (this.tax / 100)).toFixed(2));
});

// ── Invoice schema ────────────────────────────────────────────
const InvoiceSchema = new Schema(
  {
    companyId:  { type: Types.ObjectId, ref: 'Company', required: true, index: true },
    clientId:   { type: Types.ObjectId, ref: 'Client',  required: true, index: true },

    number:   {
      type: String,
      required: true,
      trim: true,
      // Uniqueness per company enforced via compound index below
    },

    date:     { type: Date, required: true },
    dueDate:  { type: Date, required: true },

    status:   {
      type: String,
      enum: ['Pending', 'Paid', 'Cancelled'],
      default: 'Pending',
    },

    billType: {
      type: String,
      enum: ['GST', 'Non-GST'],
      required: true,
    },

    items: {
      type: [LineItemSchema],
      validate: {
        validator: arr => arr && arr.length > 0,
        message: 'Invoice must have at least one line item',
      },
    },

    // Total is stored for quick reads but validated against items on save.
    // See pre-save hook below.
    total: {
      type: Number,
      min: [0, 'Invoice total cannot be negative'],
    },
  },
  {
    timestamps: true,   // createdAt + updatedAt = audit trail
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ── Pre-save: compute & validate total ───────────────────────
InvoiceSchema.pre('save', function (next) {
  const isGST = this.billType === 'GST';
  const computedTotal = this.items.reduce((sum, item) => {
    const base = item.qty * item.price;
    const tax  = isGST ? base * (item.tax / 100) : 0;
    return sum + base + tax;
  }, 0);

  this.total = parseFloat(computedTotal.toFixed(2));
  next();
});

// ── Indexes ──────────────────────────────────────────────────
// Invoice number must be unique within a company (legal requirement)
InvoiceSchema.index({ companyId: 1, number: 1 }, { unique: true });
// Fast lookups by client
InvoiceSchema.index({ clientId: 1, status: 1 });

module.exports = model('Invoice', InvoiceSchema);
