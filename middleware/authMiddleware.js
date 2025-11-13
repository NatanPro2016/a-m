// middleware/requirePermission.js
const db = require("../config/dbconfig"); // your DB connection

// -----------------------------
// Check if user is logged in
// -----------------------------
function requireLogin(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Not logged in" });
  }
  next();
}

// -----------------------------
// Helper to query DB with Promise
// -----------------------------
function queryAsync(sql, params) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

// -----------------------------
// Check user permissions dynamically
// -----------------------------
function requirePermission(module, action) {
  return async (req, res, next) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Not logged in" });
    }

    try {
      const sql = `
        SELECT CONCAT(p.module, ':', p.action) AS perm
        FROM user_permission up
        JOIN permissions p ON up.permission_id = p.id
        WHERE up.user_id = ?
      `;

      const results = await queryAsync(sql, [req.session.userId]);
      const userPermissions = results.map(r => r.perm.trim());

      console.log("User permissions:", userPermissions, "Checking:", `${module}:${action}`);

      const hasApproveAll = action === "approve" && userPermissions.includes("approve:all");
      const hasPermission = userPermissions.includes(`${module}:${action}`);

      if (hasPermission || hasApproveAll) {
        console.log("Permission granted");
        return next(); // this will properly allow access
      } else {
        console.log("Permission dendied");
        return res.status(403).json({ message: "Forbidden: insufficient permission" });
      }
    } catch (err) {
      console.error("Permission check error:", err);
      return res.status(500).json({ message: "Server error" });
    }
  };
}

module.exports = { requireLogin, requirePermission };
