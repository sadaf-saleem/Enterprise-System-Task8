const db = require('../models/db');
const AuditService = require('../services/auditService');
const BusinessRules = require('../services/businessRules');

// 1. Submit New Request (Staff / User)
exports.createRequest = (req, res) => {
    const { title, category, quantity, estimated_cost, urgency, justification } = req.body;
    const userId = req.session.user.id;
    const userEmail = req.session.user.email;
    const attachmentPath = req.file ? `/uploads/${req.file.filename}` : null;

    // Validate using Business Rule Engine
    const validation = BusinessRules.validateAssetRequest({ title, category, quantity: Number(quantity), estimated_cost: Number(estimated_cost), urgency, justification });
    if (!validation.isValid) {
        return res.status(400).json({ success: false, errors: validation.errors });
    }

    const query = `
        INSERT INTO requests (user_id, title, category, quantity, estimated_cost, urgency, justification, attachment_path, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending Supervisor')
    `;

    db.run(query, [userId, title, category, quantity, estimated_cost, urgency, justification, attachmentPath], function (err) {
        if (err) {
            return res.status(500).json({ success: false, message: 'Database insert error' });
        }

        // Audit Log
        AuditService.logAction({
            userId,
            userEmail,
            action: 'CREATE_REQUEST',
            moduleName: 'Requests',
            newValue: { id: this.lastID, title, estimated_cost, urgency },
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'Request submitted for Supervisor Approval!' });
    });
};

// 2. Multi-Level Approval Process (Supervisor / Manager / Admin)
exports.processApproval = (req, res) => {
    const { requestId, action } = req.body; // action: 'approve' or 'reject'
    const role = req.session.user.role;
    const userId = req.session.user.id;
    const userEmail = req.session.user.email;

    db.get(`SELECT * FROM requests WHERE id = ? AND is_deleted = 0`, [requestId], (err, request) => {
        if (err || !request) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }

        let newStatus = request.status;
        let updateQuery = '';
        let params = [];

        if (action === 'reject') {
            newStatus = 'Rejected';
            updateQuery = `UPDATE requests SET status = ? WHERE id = ?`;
            params = [newStatus, requestId];
        } else if (action === 'approve') {
            // Level 1: Supervisor Approval
            if (role === 'supervisor' && request.status === 'Pending Supervisor') {
                newStatus = 'Pending Manager';
                updateQuery = `UPDATE requests SET status = ?, supervisor_approval = 1 WHERE id = ?`;
                params = [newStatus, requestId];
            } 
            // Level 2: Manager / Admin Approval
            else if ((role === 'manager' || role === 'admin') && request.status === 'Pending Manager') {
                newStatus = 'Approved';
                updateQuery = `UPDATE requests SET status = ?, manager_approval = 1 WHERE id = ?`;
                params = [newStatus, requestId];
            } else {
                return res.status(403).json({ success: false, message: 'Unauthorized state transition for your role.' });
            }
        }

        db.run(updateQuery, params, function (err) {
            if (err) {
                return res.status(500).json({ success: false, message: 'Approval processing failed' });
            }

            // Audit Trail
            AuditService.logAction({
                userId,
                userEmail,
                action: `WORKFLOW_${action.toUpperCase()}`,
                moduleName: 'Requests',
                previousValue: { status: request.status },
                newValue: { status: newStatus },
                ipAddress: req.ip
            });

            res.json({ success: true, message: `Request status updated to: ${newStatus}` });
        });
    });
};

// 3. Soft Delete Request (Trash)
exports.softDeleteRequest = (req, res) => {
    const { requestId } = req.body;
    const userEmail = req.session.user.email;
    const userId = req.session.user.id;

    db.run(`UPDATE requests SET is_deleted = 1 WHERE id = ?`, [requestId], function (err) {
        if (err) {
            return res.status(500).json({ success: false, message: 'Soft delete failed' });
        }

        AuditService.logAction({
            userId,
            userEmail,
            action: 'SOFT_DELETE_REQUEST',
            moduleName: 'Requests',
            previousValue: { id: requestId, is_deleted: 0 },
            newValue: { id: requestId, is_deleted: 1 },
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'Request moved to Trash (Soft Deleted).' });
    });
};

// 4. Restore Soft Deleted Request (Admin Only)
exports.restoreRequest = (req, res) => {
    const { requestId } = req.body;
    const userEmail = req.session.user.email;
    const userId = req.session.user.id;

    db.run(`UPDATE requests SET is_deleted = 0 WHERE id = ?`, [requestId], function (err) {
        if (err) {
            return res.status(500).json({ success: false, message: 'Restore failed' });
        }

        AuditService.logAction({
            userId,
            userEmail,
            action: 'RESTORE_REQUEST',
            moduleName: 'Requests',
            previousValue: { id: requestId, is_deleted: 1 },
            newValue: { id: requestId, is_deleted: 0 },
            ipAddress: req.ip
        });

        res.json({ success: true, message: 'Request successfully restored from Trash.' });
    });
};