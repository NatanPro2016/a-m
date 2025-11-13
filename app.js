// const express = require("express");
// const session = require("express-session");
// const MySQLStore = require("express-mysql-session")(session);
// const authRoutes = require("./routes/authRoutes");
// const db = require("./config/dbconfig");

// const app = express();
// app.use(express.json());

// // Session store
// const sessionStore = new MySQLStore({}, db);

// // Session middleware
// app.use(
//   session({
//     key: process.env.SESSION_COOKIE_NAME,
//     secret:process.env.SESSION_COOKIE_SECRET ,
//     store: sessionStore,
//     resave: false,
//     saveUninitialized: false,
//     cookie: { secure: false, maxAge: 3600000 },
//   })
// );

// // Routes
// app.use("/api/auth", authRoutes);

// app.get("/", (req, res) => res.json({ message: "API runndfdsing" }));

// module.exports = app;
