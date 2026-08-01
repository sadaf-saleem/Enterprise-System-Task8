const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../data/operations.db');
const backupDir = path.join(__dirname, '../backups');

if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupPath = path.join(backupDir, `database_backup_${timestamp}.db`);

if (fs.existsSync(dbPath)) {
    fs.copyFileSync(dbPath, backupPath);
    console.log(`[Backup Success] Enterprise database backed up to: ${backupPath}`);
} else {
    console.error(`[Backup Error] Source database file not found at ${dbPath}`);
}