const app = require("./app");
const db = require("./config/dbconfig");
const { listenToMachine } = require("./zk/zkListener");

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Load machines from DB and start listeners
db.query("SELECT id, ip, port FROM machines WHERE status = 1", (err, machines) => {
  if (err) return console.error("Error fetching machines:", err);

  machines.forEach((m) => listenToMachine(m.ip, m.port || 4370, m.id));
});
