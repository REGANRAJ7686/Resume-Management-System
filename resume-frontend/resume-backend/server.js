require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const cors = require('cors');
const fs = require('fs');
const mysql = require('mysql2');

const app = express();
app.use(cors());
app.use(express.json());

// MySQL pool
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

// Multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = Date.now() + '-' + Math.random().toString(36).slice(2,8) + ext;
    cb(null, name);
  }
});
const upload = multer({ storage });

// Utility: simple scoring function (customise as needed)
function computeScore(fields) {
  // fields: {skill, additionalSkill, experience, passedYear, rolePrediction, domain}
  // Example heuristic:
  let score = 0;
  if (fields.skill) score += 40;
  if (fields.additionalSkill) score += 20;
  const exp = Number(fields.experience || 0);
  score += Math.min(exp * 10, 30); // up to 30 points for experience
  // recent graduates slightly lower/higher - example:
  if (fields.passedYear) {
    const year = Number(fields.passedYear) || 0;
    if (year >= new Date().getFullYear() - 1) score += 5;
  }
  // predicted role match bonus (optional)
  if (fields.rolePrediction && fields.domain && fields.rolePrediction.toLowerCase().includes(fields.domain.toLowerCase())) {
    score += 5;
  }
  return Math.min(score, 100);
}

// POST /api/applications : accept form-data (fields + resume)
app.post('/api/applications', upload.single('resume'), (req, res) => {
  const body = req.body || {};
  const file = req.file;
  const resumeFilename = file ? file.filename : null;

  const fields = {
    skill: body.skill || '',
    additionalSkill: body.additionalSkill || '',
    experience: body.experience || '0',
    passedYear: body.passedYear || '',
    rolePrediction: body.rolePrediction || '',
    domain: body.domain || ''
  };

  const score = computeScore(fields);
  const selected = score >= 60 ? 1 : 0; // threshold: 60 (changeable)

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

// GET /api/applications : return all rows (resumeUrl -> absolute)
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

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, uploadDir)));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server started at http://localhost:${PORT}`));
