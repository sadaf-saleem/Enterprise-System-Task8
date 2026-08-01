const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.resolve(__dirname, '../data/operations.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Database connection failed:', err.message);
    } else {
        console.log('Connected to Enterprise SQLite Database.');
    }
});

// Enable Foreign Key Constraints
db.run("PRAGMA foreign_keys = ON;");

db.serialize(() => {
    // 1. Users Table
    db.run(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role TEXT CHECK(role IN ('admin', 'manager', 'supervisor', 'staff')) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // 2. Asset Requests Table (Supports Multi-Level Approval & Soft Delete)
    db.run(`
        CREATE TABLE IF NOT EXISTS requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            quantity INTEGER NOT NULL CHECK(quantity > 0),
            estimated_cost REAL NOT NULL CHECK(estimated_cost >= 0),
            urgency TEXT CHECK(urgency IN ('Low', 'Medium', 'High', 'Critical')) NOT NULL,
            justification TEXT NOT NULL,
            attachment_path TEXT,
            status TEXT CHECK(status IN ('Pending Supervisor', 'Pending Manager', 'Approved', 'Rejected')) DEFAULT 'Pending Supervisor',
            supervisor_approval INTEGER DEFAULT 0,
            manager_approval INTEGER DEFAULT 0,
            is_deleted INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // 3. Complete Audit Trail Table
    db.run(`
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            user_email TEXT NOT NULL,
            action TEXT NOT NULL,
            module TEXT NOT NULL,
            previous_value TEXT,
            new_value TEXT,
            ip_address TEXT,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

    // 4. System Settings Table
    db.run(`
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
    `);

    // 5. Notifications Table
    db.run(`
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            message TEXT NOT NULL,
            is_read INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    `);

    // Seed Initial Settings & System Admin
    const defaultSettings = [
        ['company_name', 'Allied Enterprise Solutions'],
        ['currency', '$'],
        ['tax_rate', '15']
    ];

    defaultSettings.forEach(([key, val]) => {
        db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`, [key, val]);
    });

    // Seed Demo Users (Admin, Manager, Supervisor, Staff)
    const salt = bcrypt.genSaltSync(10);
    const defaultPassword = bcrypt.hashSync('Password@123', salt);

    const initialUsers = [
        ['System Admin', 'admin@enterprise.com', defaultPassword, 'admin'],
        ['Ops Manager', 'manager@enterprise.com', defaultPassword, 'manager'],
        ['Site Supervisor', 'supervisor@enterprise.com', defaultPassword, 'supervisor'],
        ['Staff Analyst', 'staff@enterprise.com', defaultPassword, 'staff']
    ];

    initialUsers.forEach(([name, email, pass, role]) => {
        db.run(
            `INSERT OR IGNORE INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`,
            [name, email, pass, role]
        );
    });
});

module.exports = db;