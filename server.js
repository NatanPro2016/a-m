const express = require("express");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);
const db = require("./config/dbconfig");
const authRoutes = require("./routes/authRoutes");
const { startAllMachineListeners } = require("./services/machineListenerService");
const employeeRoutes = require("./routes/employeeRoutes");

const app = express();
app.use(express.json());

// Session store
const sessionStore = new MySQLStore({}, db);

// Session middleware
app.use(
  session({
    key: process.env.SESSION_COOKIE_NAME,
    secret: process.env.SESSION_COOKIE_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 3600000 },
  })
);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/employee", employeeRoutes);

app.get("/", (req, res) => res.json({ message: "API is running" }));

const PORT = process.env.PORT || 5000;

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await startAllMachineListeners(); // Start listeners dynamically from DB
});
