const session = require("express-session");
const MySQLStoreImport = require("express-mysql-session");
const db = require("./dbconfig"); // your CommonJS db config
require("dotenv").config();

const MySQLStore = MySQLStoreImport(session);

// Use pool for store
const sessionStore = new MySQLStore(
  {
    expiration: 1000 * 60 * 60 * 2, // 2 hours
    createDatabaseTable: true,
  },
  db.promise ? db.promise() : db // if using mysql2 pool
);

const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || "keyboardcat",
  resave: false,
  saveUninitialized: false,
  store: sessionStore,
  cookie: { maxAge: 1000 * 60 * 60 * 2 }, // 2 hours
});

module.exports = sessionMiddleware;
