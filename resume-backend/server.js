// server.js
require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const mysql = require('mysql2');

const app = express();
app.use(cors());
app.use(express.json()); // parse JSON bodies

// MySQL pool (reads from .env)
const db = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'resume_db',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Ensure upload directory
const uploadDir = process.env.UPLOAD_DIR || 'uploads';
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

// Multer storage (files saved to uploadDir)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = Date.now() + '-' + Math.random().toString(36).slice(2,8) + ext;
    cb(null, name);
  }
});
const upload = multer({ storage });

// ---------------- scoring (same as your heuristic) ----------------
function computeScore(fields) {
  let score = 0;
  if (fields.skill) score += 40;
  if (fields.additionalSkill) score += 20;
  const exp = Number(fields.experience || 0);
  score += Math.min(exp * 10, 30); // up to 30 points for experience
  if (fields.passedYear) {
    const year = Number(fields.passedYear) || 0;
    if (year >= new Date().getFullYear() - 1) score += 5;
  }
  if (fields.rolePrediction && fields.domain &&
      fields.rolePrediction.toLowerCase().includes(fields.domain.toLowerCase())) {
    score += 5;
  }
  return Math.min(Math.round(score), 100);
}

// ---------------- POST application (upload) ----------------
app.post('/api/applications', upload.single('resume'), (req, res) => {
  const body = req.body || {};
  const file = req.file;
  const resumeFilename = file ? file.filename : '';

  const fields = {
    skill: body.skill || '',
    additionalSkill: body.additionalSkill || '',
    experience: body.experience || '0',
    passedYear: body.passedYear || '',
    rolePrediction: body.rolePrediction || '',
    domain: body.domain || ''
  };

  const score = computeScore(fields);
  const threshold = Number(process.env.SELECT_THRESHOLD || 60);
  const selected = score >= threshold ? 1 : 0;

  const sql = `INSERT INTO applications
    (name,email,phone,college,passedYear,skill,additionalSkill,domain,experience,rolePrediction,resumeUrl,score,selected)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`;

  const params = [
    body.name || '',
    body.email || '',
    body.phone || '',
    body.college || '',
    body.passedYear || '',
    fields.skill,
    fields.additionalSkill,
    fields.domain,
    fields.experience,
    fields.rolePrediction,
    resumeFilename || '',
    score,
    selected
  ];

  db.query(sql, params, (err, result) => {
    if (err) {
      console.error('DB insert error', err);
      return res.status(500).json({ error: 'DB error' });
    }
    return res.status(201).json({ id: result.insertId, score, selected });
  });
});

// ---------------- GET applications ----------------
app.get('/api/applications', (req, res) => {
  db.query('SELECT * FROM applications ORDER BY id DESC', (err, rows) => {
    if (err) {
      console.error('DB read error', err);
      return res.status(500).json({ error: 'DB error' });
    }
    const host = req.protocol + '://' + req.get('host');
    const data = rows.map(r => ({
      ...r,
      resumeUrl: r.resumeUrl ? `${host}/uploads/${r.resumeUrl}` : ''
    }));
    res.json(data);
  });
});

// ---------------- PUT update application (selected/adminNotes) ----------------
app.put('/api/applications/:id', (req, res) => {
  const id = Number(req.params.id);
  const { selected, adminNotes } = req.body;

  if (!id) return res.status(400).json({ ok: false, message: 'Invalid id' });

  const parts = [];
  const params = [];
  if (selected !== undefined) {
    parts.push('selected = ?');
    params.push(Number(selected) ? 1 : 0);
  }
  if (adminNotes !== undefined) {
    parts.push('adminNotes = ?');
    params.push(adminNotes);
  }

  if (parts.length === 0) return res.status(400).json({ ok: false, message: 'Nothing to update' });

  params.push(id);
  const sql = `UPDATE applications SET ${parts.join(', ')} WHERE id = ?`;
  db.query(sql, params, (err) => {
    if (err) {
      console.error('DB update error', err);
      return res.status(500).json({ ok: false, message: 'DB error' });
    }
    return res.json({ ok: true });
  });
});

// ---------------- Admin login endpoint ----------------
app.post('/api/admin/login', (req, res) => {
  try {
    const { email, password } = req.body || {};
    const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
    const ADMIN_PASS = process.env.ADMIN_PASS || '';

    // Basic check
    if (!ADMIN_EMAIL || !ADMIN_PASS) {
      console.warn('ADMIN_EMAIL/ADMIN_PASS not set in .env');
      return res.status(500).json({ ok: false, message: 'Server not configured' });
    }

    if (String(email) === String(ADMIN_EMAIL) && String(password) === String(ADMIN_PASS)) {
      return res.json({ ok: true });
    } else {
      return res.status(401).json({ ok: false, message: 'Invalid credentials' });
    }
  } catch (err) {
    console.error('admin login error', err);
    return res.status(500).json({ ok: false, message: 'Server error' });
  }
});

// Serve uploaded files (make resumes accessible)
app.use('/uploads', express.static(path.join(__dirname, uploadDir)));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started at http://localhost:${PORT}`));
