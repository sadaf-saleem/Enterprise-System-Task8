const express = require('express');
const router = express.Router();
const db = require('../models/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const logAudit = require('../middleware/auditLogger');

// 1. GET /api/admin/dashboard-stats - Dynamic Dashboard Widget Metrics
router.get('/dashboard-stats', authenticateToken, authorizeRoles('admin', 'manager', 'supervisor'), (req, res) => {
    const stats = {};

    const qTotal = `SELECT COUNT(*) as count FROM requests WHERE is_deleted = 0`;
    const qPending = `SELECT COUNT(*) as count FROM requests WHERE status LIKE 'Pending%' AND is_deleted = 0`;
    const qApproved = `SELECT COUNT(*) as count FROM requests WHERE status = 'Approved' AND is_deleted = 0`;
    const qCost = `SELECT SUM(estimated_cost) as total_budget FROM requests WHERE status = 'Approved' AND is_deleted = 0`;

    db.get(qTotal, [], (err, totalRow) => {
        stats.totalRequests = totalRow ? totalRow.count : 0;
        
        db.get(qPending, [], (err, pendingRow) => {
            stats.pendingApprovals = pendingRow ? pendingRow.count : 0;
            
            db.get(qApproved, [], (err, appRow) => {
                stats.approvedRequests = appRow ? appRow.count : 0;
                
                db.get(qCost, [], (err, costRow) => {
                    stats.approvedBudget = costRow && costRow.total_budget ? costRow.total_budget : 0;
                    
                    res.json({ success: true, stats });
                });
            });
        });
    });
});

// 2. GET /api/admin/audit-logs - View Security Audit Logs
router.get('/audit-logs', authenticateToken, authorizeRoles('admin'), (req, res) => {
    const query = `
        SELECT * FROM audit_logs 
        ORDER BY timestamp DESC 
        LIMIT 100
    `;
    db.all(query, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Failed to fetch audit trail' });
        res.json({ success: true, count: rows.length, logs: rows });
    });
});

// 3. GET /api/admin/settings & POST /api/admin/settings - Manage System Settings
router.get('/settings', authenticateToken, (req, res) => {
    db.all(`SELECT * FROM settings`, [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Failed to fetch settings' });
        const settingsObj = {};
        rows.forEach(row => { settingsObj[row.key] = row.value; });
        res.json({ success: true, settings: settingsObj });
    });
});

router.post('/settings', authenticateToken, authorizeRoles('admin'), logAudit('UPDATE_SETTINGS', 'settings'), (req, res) => {
    const { company_name, currency, tax_rate } = req.body;

    const updates = [
        ['company_name', company_name],
        ['currency', currency],
        ['tax_rate', tax_rate]
    ];

    updates.forEach(([key, val]) => {
        if (val !== undefined) {
            db.run(`INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?`, [key, val, val]);
        }
    });

    res.json({ success: true, message: 'System settings updated successfully.' });
});

// 4. GET /api/admin/reports - Executive Summary Report Generation
router.get('/reports', authenticateToken, authorizeRoles('admin', 'manager'), (req, res) => {
    const { start_date, end_date } = req.query;

    let query = `
        SELECT category, COUNT(*) as count, SUM(estimated_cost) as total_cost 
        FROM requests 
        WHERE is_deleted = 0
    `;
    let params = [];

    if (start_date && end_date) {
        query += ` AND created_at BETWEEN ? AND ?`;
        params.push(start_date, end_date);
    }

    query += ` GROUP BY category`;

    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: 'Report generation failed' });
        res.json({ success: true, report: rows });
    });
});

module.exports = router;