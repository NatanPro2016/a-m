const db = require("../config/dbconfig");

// --------------------
// Get all machines (with optional pagination)
// --------------------
async function getAllMachines(limit = 20, offset = 0) {
  const [rows] = await db.promise().query(
    "SELECT * FROM machines ORDER BY id DESC LIMIT ? OFFSET ?",
    [limit, offset]
  );
  return rows;
}

// Get single machine
async function getMachineById(machineId) {
  const [rows] = await db.promise().query(
    "SELECT * FROM machines WHERE id = ?",
    [machineId]
  );
  return rows[0];
}

// Create machine
async function createMachine(data) {
  const [result] = await db.promise().query(
    "INSERT INTO machines (name, ip, port, current_status) VALUES (?, ?, ?, ?)",
    [data.name, data.ip, data.port, data.current_status || 0]
  );
  return result.insertId;
}

// Update machine
async function updateMachine(machineId, data) {
  const fields = Object.keys(data).map((k) => `${k} = ?`).join(", ");
  const values = Object.values(data);
  const [result] = await db.promise().query(
    `UPDATE machines SET ${fields} WHERE id = ?`,
    [...values, machineId]
  );
  return result;
}

// Delete machine
async function deleteMachine(machineId) {
  const [result] = await db.promise().query(
    "DELETE FROM machines WHERE id = ?",
    [machineId]
  );
  return result;
}

// Update current status (connected/disconnected)
async function updateMachineStatus(machineId, status) {
  const [result] = await db.promise().query(
    "UPDATE machines SET current_status = ? WHERE id = ?",
    [status, machineId]
  );
  return result;
}

module.exports = {
  getAllMachines,
  getMachineById,
  createMachine,
  updateMachine,
  deleteMachine,
  updateMachineStatus,
};
