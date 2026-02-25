const { Schema, model } = require('mongoose');

const CompanySchema = new Schema(
  {
    name:       { type: String, required: true, trim: true },
    email:      { type: String, required: true, trim: true, lowercase: true },
    phone:      { type: String, required: true, trim: true },
    logo:       { type: String, required: true, maxlength: 2, uppercase: true },
    logoImage:  { type: String, default: null },   // base64 data-url
    address:    { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

module.exports = model('Company', CompanySchema);
