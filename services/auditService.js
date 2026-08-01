const db = require('../models/db');

/**
 * Enterprise Audit Logging Service
 * Records system actions with previous/new values for security compliance.
 */
class AuditService {
    static logAction({ userId, userEmail, action, moduleName, previousValue = null, newValue = null, ipAddress = '127.0.0.1' }) {
        const query = `
            INSERT INTO audit_logs (user_id, user_email, action, module, previous_value, new_value, ip_address)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        const prevStr = previousValue ? JSON.stringify(previousValue) : null;
        const newStr = newValue ? JSON.stringify(newValue) : null;

        db.run(query, [userId, userEmail, action, moduleName, prevStr, newStr, ipAddress], (err) => {
            if (err) {
                console.error('Audit Log Insertion Error:', err.message);
            }
        });
    }

    static getLogs(callback) {
        db.all(`SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 100`, [], (err, rows) => {
            callback(err, rows);
        });
    }
}

module.exports = AuditService;