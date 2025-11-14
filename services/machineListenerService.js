// const ZK = require("node-zklib");

// // Initialize device
// const ip = "192.168.23.231";
// const port = 4370;
// const password = "";
// const timeout = 10000;

// const zk = new ZK({ ip, port, timeout, password }); // pass as object

// // Connect and fetch attendance
// (async () => {
//   try {
//     await zk.createSocket();
//     console.log("✅ Connected");

//     const logs = await zk.getAttendances();
//     console.log("Logs:", logs);

//     await zk.disconnect();
//     console.log("🔌 Disconnected");
//   } catch (err) {
//     console.error("❌ Error:", err.message);
//   }
// })();
