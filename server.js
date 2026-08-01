const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const authRoutes = require('./routes/auth');
const requestRoutes = require('./routes/requests');
const auditRoutes = require('./routes/audit');
const adminRoutes = require('./routes/admin'); // Added Task 7 Admin Routes

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    message: { error: 'Too many requests from this IP, please try again later.' }
});
app.use('/api/', limiter);

// Serve Static Frontend & File Uploads
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));

// API Routes Binding
app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/admin', adminRoutes); // Admin & Settings Routes

// Health Check Endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'UP', 
        environment: process.env.NODE_ENV || 'development',
        timestamp: new Date().toISOString() 
    });
});

// Centralized Error Handling Middleware (Task 7 Enterprise Error Management)
app.use((err, req, res, next) => {
    console.error('Unhandled Exception:', err.stack);
    
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ success: false, error: 'Invalid JSON payload.' });
    }
    
    if (err.message && err.message.includes('Only PDF, JPG')) {
        return res.status(400).json({ success: false, error: err.message });
    }

    res.status(500).json({ 
        success: false, 
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`  Allied Software Engineers - Task 7 Enterprise Platform`);
    console.log(`  Server running on http://localhost:${PORT}`);
    console.log(`=======================================================`);
});