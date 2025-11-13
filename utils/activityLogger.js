import db from '../db.js'; // your database connection

export async function logActivity(tableName, recordId, action, oldData, newData) {
    await db.query(
        `INSERT INTO activitylog (table_name, record_id, action, old_data, new_data) VALUES (?, ?, ?, ?, ?)`,
        [tableName, recordId, action, JSON.stringify(oldData || null), JSON.stringify(newData || null)]
    );
}
