const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Database connection
const { Pool } = require('pg');
let pool = null;

// Only create pool if DATABASE_URL is valid
if (process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('username:password')) {
  try {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    });

    // Test database connection (non-blocking)
    pool.query('SELECT NOW()', (err, res) => {
      if (err) {
        console.error('⚠️  Database connection failed:', err.message);
        console.log('⚠️  Server will start but database features will not work');
      } else {
        console.log('✅ Database connected successfully');
      }
    });
  } catch (err) {
    console.error('⚠️  Database pool creation failed:', err.message);
    console.log('⚠️  Server will start but database features will not work');
  }
} else {
  console.log('⚠️  DATABASE_URL not configured. Server will start but database features will not work.');
  console.log('⚠️  Please configure DATABASE_URL in backend/.env file');
}

// Export pool for use in routes (routes should handle null pool)
module.exports.pool = pool;

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/patients', require('./routes/patients'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/tests', require('./routes/tests'));
app.use('/api/invoices', require('./routes/invoices'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/stock', require('./routes/stock'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/ai', require('./routes/ai'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
}); 