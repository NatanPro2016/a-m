const db = require("../config/dbconfig");

async function logActivity(table, recordId, action, oldData = null, newData = null) {
  await db.promise().query(
    "INSERT INTO activitylog (table_name, record_id, action, old_data, new_data) VALUES (?, ?, ?, ?, ?)",
    [table, recordId, action, oldData ? JSON.stringify(oldData) : null, newData ? JSON.stringify(newData) : null]
  );
}

module.exports = { logActivity };