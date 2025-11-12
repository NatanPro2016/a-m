const db = require("../config/dbconfig");

async function updateMachineStatus(machineId, connected) {
  return new Promise((resolve, reject) => {
    db.query(
      "UPDATE machines SET current_status = ? WHERE id = ?",
      [connected, machineId],
      (err, result) => {
        if (err) return reject(err);
        resolve(result);
      }
    );
  });
}

module.exports = { updateMachineStatus };
