import session from "express-session";
import MySQLStoreImport from "express-mysql-session";
import { db } from "./db.js";
import dotenv from "dotenv";
dotenv.config();

const MySQLStore = MySQLStoreImport(session);

export const sessionMiddleware = session({
  secret: process.env.SESSION_SECRET || "keyboardcat",
  resave: false,
  saveUninitialized: false,
  store: new MySQLStore({}, db),
  cookie: { maxAge: 1000 * 60 * 60 * 2 }, // 2 hours
});
