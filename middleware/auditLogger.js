const db = require('../models/db');

function logAudit(action, resource) {
    return (req, res, next) => {
        res.on('finish', () => {
            if (res.statusCode >= 200 && res.statusCode < 400) {
                try {
                    const userId = req.user ? req.user.id : null;
                    const userEmail = req.user ? req.user.email : 'anonymous';
                    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress;
                    
                    const details = JSON.stringify({
                        params: req.params,
                        query: req.query,
                        body: req.body ? sanitizeBody(req.body) : {}
                    });

                    const stmt = db.prepare(`
                        INSERT INTO audit_logs (user_id, user_email, action, resource, ip_address, details)
                        VALUES (?, ?, ?, ?, ?, ?)
                    `);
                    stmt.run(userId, userEmail, action, resource, ip, details);
                    stmt.finalize();
                } catch (err) {
                    console.error('Audit Logging Error:', err.message);
                }
            }
        });
        next();
    };
}

function sanitizeBody(body) {
    const copy = { ...body };
    if (copy.password) copy.password = '[REDACTED_PII]';
    return copy;
}

module.exports = logAudit;
