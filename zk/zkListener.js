const { ZKLib } = require("node-zklib");
const { updateMachineStatus } = require("../models/machineModel");

async function listenToMachine(ip, port, machineId) {
  const zk = new ZKLib(ip, port, 10000, 4000);

  try {
    await zk.createSocket();
    await zk.getTime();
    await updateMachineStatus(machineId, 1);

    zk.on("verify", async (data) => {
      console.log(`User scanned on machine ${machineId}:`, data);
      // TODO: save attendance record to DB
    });

    zk.on("disconnect", async () => {
      console.log(`Machine ${machineId} disconnected`);
      await updateMachineStatus(machineId, 0);
    });
  } catch (err) {
    console.log("Machine connection error:", err);
    await updateMachineStatus(machineId, 0);
  }
}

module.exports = { listenToMachine };
