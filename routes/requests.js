const express = require('express');
const router = express.Router();
const db = require('../models/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const logAudit = require('../middleware/auditLogger');
const upload = require('../middleware/uploadMiddleware');
const BusinessRules = require('../services/businessRules');

// 1. GET /api/requests - Get requests with Advanced Filtering & Soft Delete check
router.get('/', authenticateToken, (req, res) => {
    const { status, category, urgency, search } = req.query;
    
    let query = `
        SELECT r.*, u.name as requester_name, u.email as requester_email
        FROM requests r
        JOIN users u ON r.user_id = u.id
        WHERE r.is_deleted = 0
    `;
    let params = [];

    // Role-based scoping: Staff only sees their own requests
    if (req.user.role === 'staff') {
        query += ` AND r.user_id = ?`;
        params.push(req.user.id);
    }

    // Dynamic Search & Filters
    if (status) {
        query += ` AND r.status = ?`;
        params.push(status);
    }
    if (category) {
        query += ` AND r.category = ?`;
        params.push(category);
    }
    if (urgency) {
        query += ` AND r.urgency = ?`;
        params.push(urgency);
    }
    if (search) {
        query += ` AND (r.title LIKE ? OR r.justification LIKE ?)`;
        params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY r.created_at DESC`;

    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: 'Database query failed' });
        res.json({ success: true, count: rows.length, data: rows });
    });
});

// 2. POST /api/requests - Create request with File Upload & Business Rules Engine
router.post('/', authenticateToken, upload.single('attachment'), logAudit('CREATE_REQUEST', 'requests'), (req, res) => {
    const { title, category, quantity, estimated_cost, urgency, justification } = req.body;
    const attachmentPath = req.file ? `/uploads/${req.file.filename}` : null;

    // Validate using Business Rule Engine
    const validation = BusinessRules.validateAssetRequest({
        title,
        category,
        quantity: Number(quantity),
        estimated_cost: Number(estimated_cost),
        urgency,
        justification
    });

    if (!validation.isValid) {
        return res.status(400).json({ success: false, errors: validation.errors });
    }

    const query = `
        INSERT INTO requests (user_id, title, category, quantity, estimated_cost, urgency, justification, attachment_path, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending Supervisor')
    `;

    db.run(query, [req.user.id, title, category, quantity, estimated_cost, urgency, justification, attachmentPath], function (err) {
        if (err) return res.status(500).json({ error: 'Failed to create request: ' + err.message });
        
        res.status(201).json({
            success: true,
            message: 'Resource request created and submitted for Supervisor approval.',
            requestId: this.lastID
        });
    });
});

// 3. PATCH /api/requests/:id/workflow - Multi-Level Approval Workflow
router.patch('/:id/workflow', authenticateToken, authorizeRoles('supervisor', 'manager', 'admin'), logAudit('WORKFLOW_ACTION', 'requests'), (req, res) => {
    const { id } = req.params;
    const { action } = req.body; // 'approve' or 'reject'
    const { role } = req.user;

    if (!['approve', 'reject'].includes(action)) {
        return res.status(400).json({ error: 'Invalid action. Must be approve or reject.' });
    }

    db.get(`SELECT * FROM requests WHERE id = ? AND is_deleted = 0`, [id], (err, request) => {
        if (err || !request) return res.status(404).json({ error: 'Request not found' });

        let newStatus = request.status;
        let updateQuery = '';
        let params = [];

        if (action === 'reject') {
            newStatus = 'Rejected';
            updateQuery = `UPDATE requests SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
            params = [newStatus, id];
        } else if (action === 'approve') {
            // Level 1: Supervisor Approval
            if (role === 'supervisor' && request.status === 'Pending Supervisor') {
                newStatus = 'Pending Manager';
                updateQuery = `UPDATE requests SET status = ?, supervisor_approval = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
                params = [newStatus, id];
            } 
            // Level 2: Manager or Admin Approval
            else if ((role === 'manager' || role === 'admin') && (request.status === 'Pending Manager' || request.status === 'Pending Supervisor')) {
                newStatus = 'Approved';
                updateQuery = `UPDATE requests SET status = ?, manager_approval = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
                params = [newStatus, id];
            } else {
                return res.status(403).json({ error: `User role '${role}' cannot approve a request in status '${request.status}'` });
            }
        }

        db.run(updateQuery, params, function (err) {
            if (err) return res.status(500).json({ error: 'Workflow state update failed' });
            res.json({ success: true, message: `Request #${id} transitioned to '${newStatus}'` });
        });
    });
});

// 4. DELETE /api/requests/:id/soft-delete - Soft Delete (Trash)
router.delete('/:id/soft-delete', authenticateToken, authorizeRoles('admin', 'manager'), logAudit('SOFT_DELETE', 'requests'), (req, res) => {
    const { id } = req.params;

    db.run(`UPDATE requests SET is_deleted = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [id], function (err) {
        if (err) return res.status(500).json({ error: 'Soft delete operation failed' });
        res.json({ success: true, message: `Request #${id} moved to Trash.` });
    });
});

// 5. POST /api/requests/:id/restore - Restore from Soft Delete (Admin Only)
router.post('/:id/restore', authenticateToken, authorizeRoles('admin'), logAudit('RESTORE_REQUEST', 'requests'), (req, res) => {
    const { id } = req.params;

    db.run(`UPDATE requests SET is_deleted = 0, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [id], function (err) {
        if (err) return res.status(500).json({ error: 'Restore operation failed' });
        res.json({ success: true, message: `Request #${id} restored successfully.` });
    });
});

module.exports = router;