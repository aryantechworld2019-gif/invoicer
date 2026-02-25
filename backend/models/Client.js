const { Schema, model, Types } = require('mongoose');

const ClientSchema = new Schema(
  {
    companyId:       { type: Types.ObjectId, ref: 'Company', required: true, index: true },
    name:            { type: String, required: true, trim: true },
    email:           { type: String, required: true, trim: true, lowercase: true },
    phone:           { type: String, required: true, trim: true },
    gst:             { type: String, trim: true, uppercase: true, default: '' },
    address:         { type: String, required: true, trim: true },
    totalQuotation:  {
      type: Number,
      required: true,
      min: [0, 'Total quotation cannot be negative'],
      set: v => parseFloat(v.toFixed(2)),
    },
    // ⚠️  remainingQuotation is NOT stored here.
    // It is computed in real-time via an aggregation pipeline in the route.
    // This eliminates the sync bugs identified in code review.
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index — client names must be unique per company
ClientSchema.index({ companyId: 1, name: 1 }, { unique: true });

module.exports = model('Client', ClientSchema);
