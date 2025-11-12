const db = require("../config/dbconfig");
const bcrypt = require("bcrypt");

async function findUserByUsername(username) {
  return new Promise((resolve, reject) => {
    db.query(
      "SELECT * FROM users WHERE username = ?",
      [username],
      (err, results) => {
        if (err) return reject(err);
        resolve(results[0]);
      }
    );
  });
}

async function checkPassword(user, password) {
  return bcrypt.compare(password, user.passwordhash);
}

async function getUserPermissions(userId) {
  return new Promise((resolve, reject) => {
    db.query(
      "SELECT p.name FROM permissions p JOIN user_permission up ON up.permission_id = p.id WHERE up.user_id = ?",
      [userId],
      (err, results) => {
        if (err) return reject(err);
        resolve(results.map((r) => r.name));
      }
    );
  });
}

module.exports = { findUserByUsername, checkPassword, getUserPermissions };
