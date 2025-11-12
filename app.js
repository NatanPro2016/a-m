const express = require("express");
const session = require("express-session");
const MySQLStore = require("express-mysql-session")(session);
const authRoutes = require("./routes/authRoutes");
const db = require("./config/dbconfig");

const app = express();
app.use(express.json());

// Session store
const sessionStore = new MySQLStore({}, db);

// Session middleware
app.use(
  session({
    key: "session_cookie_name",
    secret: "supersecretkey",
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 3600000 },
  })
);

// Routes
app.use("/api/auth", authRoutes);

app.get("/", (req, res) => res.json({ message: "API running" }));

module.exports = app;
