const net = require("net");
const db = require("../config/dbconfig");

// Update machine status in DB
async function updateMachineStatus(machineId, status) {
  try {
    await db.promise().query(
      "UPDATE machines SET current_status = ? WHERE id = ?",
      [status, machineId]
    );
  } catch (err) {
    console.error(`Failed to update machine ${machineId} status:`, err.message);
  }
}

// Save attendance record
async function saveAttendance(machineId, data) {
  try {
    const parsed = data.toString().trim();
    // Assuming your machine sends something like "userId,timestamp"
    const [userId, timestamp] = parsed.split(",");
    await db.promise().query(
      "INSERT INTO attendance (employee_id, machine_id, time) VALUES (?, ?, ?)",
      [userId, machineId, timestamp || new Date()]
    );
    console.log(`Attendance saved for user ${userId} on machine ${machineId}`);
  } catch (err) {
    console.error(`Failed to save attendance for machine ${machineId}:`, err.message);
  }
}

// Listen to a single machine via TCP
function listenToMachine(ip, port, machineId, reconnectDelay = 5000) {
  let client = new net.Socket();

  function connect() {
    client.connect(port, ip, async () => {
      console.log(`Machine ${machineId} connected`);
      await updateMachineStatus(machineId, 1);
    });
  }

  client.on("data", async (data) => {
    await saveAttendance(machineId, data);
  });

  client.on("close", async () => {
    console.log(`Machine ${machineId} disconnected`);
    await updateMachineStatus(machineId, 0);
    client.destroy();
    setTimeout(() => {
      client = new net.Socket();
      setupListeners();
      connect();
    }, reconnectDelay);
  });

  client.on("error", async (err) => {
    console.error(`Machine ${machineId} error:`, err.message);
    await updateMachineStatus(machineId, 0);
    client.destroy();
    setTimeout(() => {
      client = new net.Socket();
      setupListeners();
      connect();
    }, reconnectDelay);
  });

  function setupListeners() {
    client.on("data", async (data) => {
      await saveAttendance(machineId, data);
    });

    client.on("close", async () => {
      console.log(`Machine ${machineId} disconnected`);
      await updateMachineStatus(machineId, 0);
    });

    client.on("error", async (err) => {
      console.error(`Machine ${machineId} error:`, err.message);
      await updateMachineStatus(machineId, 0);
    });
  }

  setupListeners();
  connect();
}

// Start listeners for all machines
async function startAllMachineListeners() {
  try {
    const [machines] = await db.promise().query(
      "SELECT id, ip, port FROM machines WHERE status = 1"
    );

    machines.forEach((machine) => {
      listenToMachine(machine.ip, machine.port, machine.id);
    });

    console.log(`${machines.length} machine listeners started`);
  } catch (err) {
    console.error("Failed to start machine listeners:", err.message);
  }
}

module.exports = {
  listenToMachine,
  startAllMachineListeners,
  updateMachineStatus,
};
