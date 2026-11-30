require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const path = require('path');

const { MONGODB_URI, ADMIN_USER, ADMIN_PASSWORD, JWT_SECRET, PORT = 3000 } = process.env;
if (!MONGODB_URI || !ADMIN_USER || !ADMIN_PASSWORD || !JWT_SECRET) {
  console.error('Missing .env values. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const PURPOSES = ['Website', 'Mobile app', 'Game', 'Software solution', 'Cyber crime identification', 'Other'];
const STATUSES = ['new', 'contacted', 'in-progress', 'closed'];

const Inquiry = mongoose.model('Inquiry', new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 150 },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  company: { type: String, trim: true, maxlength: 120, default: '' },
  city: { type: String, trim: true, maxlength: 80, default: '' },
  purpose: { type: String, enum: PURPOSES, required: true },
  budget: { type: String, trim: true, maxlength: 60, default: '' },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  status: { type: String, enum: STATUSES, default: 'new' },
}, { timestamps: true }));

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const safeEqual = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

const requireAdmin = (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  try { jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'Please log in again.' }); }
};

// Public: customers send a request
app.post('/api/inquiries', rateLimit({ windowMs: 60 * 60 * 1000, max: 10 }), async (req, res) => {
  try {
    const b = req.body || {};
    if (!/^\S+@\S+\.\S+$/.test(b.email || '')) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (!/^[+\d][\d\s-]{6,18}$/.test(b.phone || '')) return res.status(400).json({ error: 'Enter a valid phone number.' });
    if (!PURPOSES.includes(b.purpose)) return res.status(400).json({ error: 'Choose what you need.' });
    await Inquiry.create({
      name: b.name, email: b.email, phone: b.phone, company: b.company,
      city: b.city, purpose: b.purpose, budget: b.budget, message: b.message,
    });
    res.status(201).json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: 'Please fill in your name and project details.' });
  }
});

// Admin only
app.post('/api/admin/login', rateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), (req, res) => {
  const { username, password } = req.body || {};
  if (safeEqual(username, ADMIN_USER) && safeEqual(password, ADMIN_PASSWORD)) {
    return res.json({ token: jwt.sign({ role: 'admin' }, JWT_SECRET, { expiresIn: '8h' }) });
  }
  res.status(401).json({ error: 'Wrong username or password.' });
});

app.get('/api/admin/inquiries', requireAdmin, async (req, res) => {
  res.json(await Inquiry.find().sort({ createdAt: -1 }).lean());
});

app.patch('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
  if (!STATUSES.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status.' });
  const doc = await Inquiry.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  res.json(doc);
});

app.delete('/api/admin/inquiries/:id', requireAdmin, async (req, res) => {
  await Inquiry.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

mongoose.connect(MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`FOW website running at http://localhost:${PORT}`)))
  .catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
