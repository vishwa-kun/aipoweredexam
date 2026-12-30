const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const accountRoutes = require('./routes/accountRoutes');
const adminRoutes = require('./routes/adminRoutes');
const associateRoutes = require('./routes/associateRoutes');
const learningRoutes = require('./routes/learningRoutes');
const assessmentRoutes = require('./routes/assessmentRoutes');
const interviewRoutes = require('./routes/interviewRoutes');
const trainerRoutes = require('./routes/trainerRoutes');
const readinessRoutes = require('./routes/readinessRoutes');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Prep & Deploy Portal API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/associates', associateRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/assessments', assessmentRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/trainer', trainerRoutes);
app.use('/api/readiness', readinessRoutes);

app.use('/api', (req, res) => {
  res.status(404).json({ message: 'API route not found' });
});

// Serve React frontend production build when available (e.g. inside Docker)
const publicDir = path.join(__dirname, 'public');
const frontendDistDir = path.join(__dirname, '..', 'frontend', 'dist');
const staticDir = fs.existsSync(publicDir)
  ? publicDir
  : fs.existsSync(frontendDistDir)
  ? frontendDistDir
  : null;

if (staticDir) {
  app.use(express.static(staticDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(staticDir, 'index.html'));
  });
}

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Prep & Deploy Backend running on http://localhost:${PORT}`);
});
