// seed.js — Run once to populate MongoDB with initial data
// Usage: node seed.js

require('dotenv').config();
const mongoose = require('mongoose');
const Company  = require('./models/Company');
const Client   = require('./models/Client');
const Invoice  = require('./models/Invoice');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/invoicer_db';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  // Clear existing data
  await Promise.all([Company.deleteMany(), Client.deleteMany(), Invoice.deleteMany()]);
  console.log('🧹 Cleared existing data');

  // Companies
  const [c1, c2] = await Company.insertMany([
    { name: 'Aryan Tech World', email: 'info@aryantech.com', phone: '+91 98765 43210', logo: 'AT', address: '123 Tech Plaza, Mumbai, MH 400001' },
    { name: 'Global Solutions',  email: 'billing@globalsol.io', phone: '+91 91234 56789', logo: 'GS', address: '45 Global Tower, Bangalore, KA 560001' },
  ]);
  console.log(`✅ Created ${2} companies`);

  // Clients
  const [cl1, cl2] = await Client.insertMany([
    { companyId: c1._id, name: 'Stark Industries', email: 'tony@stark.com', phone: '9876543210', gst: '27AAACS1234A1Z1', address: 'Malibu, California, USA', totalQuotation: 60000 },
    { companyId: c1._id, name: 'Wayne Corp',       email: 'bruce@wayne.com', phone: '9123456789', gst: '27AAACS5678B1Z2', address: 'Gotham City, NJ',         totalQuotation: 150000 },
  ]);
  console.log(`✅ Created ${2} clients`);

  // Invoices (total computed by pre-save hook)
  await Invoice.insertMany([
    {
      companyId: c1._id, clientId: cl1._id, number: 'INV-2026-001',
      date: new Date('2026-02-15'), dueDate: new Date('2026-03-15'),
      status: 'Paid', billType: 'GST',
      items: [{ description: 'Token Amount', qty: 1, price: 8473.73, tax: 18 }],
    },
    {
      companyId: c1._id, clientId: cl2._id, number: 'BILL-2026-002',
      date: new Date('2026-02-20'), dueDate: new Date('2026-03-20'),
      status: 'Pending', billType: 'Non-GST',
      items: [{ description: 'Consulting Services', qty: 1, price: 5000, tax: 0 }],
    },
  ]);
  console.log(`✅ Created ${2} invoices`);

  console.log('\n🎉 Seed complete! Data is in invoicer_db.');
  await mongoose.disconnect();
}

seed().catch(err => { console.error('❌ Seed failed:', err); process.exit(1); });
