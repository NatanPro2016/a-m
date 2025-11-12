import { db } from "../config/dbconfig.js";

// Save attendance to DB
export async function saveAttendance(employeeId, timestamp, machineId) {
  await db.query(
    `INSERT INTO attendance (employee_id, machine, date_time)
     VALUES (?, ?, ?)`,
    [employeeId, machineId, timestamp]
  );
}

// Authenticate user from DB
export async function authenticateUser(userId) {
  const [rows] = await db.query("SELECT * FROM employee WHERE id = ?", [
    userId,
  ]);
  return rows[0] || null;
}

// Get all active machines
export async function getActiveMachines() {
  const [rows] = await db.query("SELECT * FROM machines WHERE status = 1");
  return rows;
}

// Update machine connection status
export async function updateMachineStatus(machineId, connected) {
  await db.query("UPDATE machines SET current_status = ? WHERE id = ?", [
    connected,
    machineId,
  ]);
}
