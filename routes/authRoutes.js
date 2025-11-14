const express = require("express");
const router = express.Router();
const {
  findUserById,
  checkPassword,
  getUserPermissions,
} = require("../models/userModel");
const {
  createSession,
  revokeSession,
  getActiveSessions,
} = require("../models/sessionModel");

const { requireLogin } = require("../middleware/authMiddleware");


// Login
router.post("/login", async (req, res) => {
  const { id, password } = req.body;
  try {
    const user = await findUserById(id);
    if (!user) return res.status(401).json({ message: "Invalid id" });

    const match = await checkPassword(user, password);
    if (!match) return res.status(401).json({ message: "Invalid password" });

    const permissions = await getUserPermissions(user.id);

    req.session.userId = user.id;
    req.session.name = user.name;
    req.session.permissions = permissions;

    // Track session in DB
    await createSession(user.id, req.sessionID, req.headers["user-agent"]);

    // Optional: revoke previous sessions
    const activeSessions = await getActiveSessions(user.id);
    for (let s of activeSessions) {
      if (s.session_id !== req.sessionID) await revokeSession(s.session_id);
    }

    res.json({
      message: "Login successful",
      user: { id: user.id, name: user.name },

    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/logout", async (req, res) => {
  // Destroy the session in the store
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ message: "Logout error" });

    // Clear the cookie on the client
    res.clearCookie(process.env.SESSION_COOKIE_NAME, {
      path: "/", // match the cookie path used in session middleware
      httpOnly: true,
      secure: false, // set true if using HTTPS
    });

    res.json({ message: "Logged out successfully" });
  });
});
router.get("/me", (req, res) => {
  if (req.session?.userId) {
    res.json({
      loggedIn: true,
      user: { id: req.session.userId, name: req.session.name, permissions: req.session.permissions },
    });
  } else {
    res.status(401).json({ loggedIn: false, message: "Not logged in" });
  }
});

router.get("/permissions", requireLogin, async (req, res) => {
  try {
    const sql = `
      SELECT CONCAT(p.module, ':', p.action) AS perm
      FROM user_permission up
      JOIN permissions p ON up.permission_id = p.id
      WHERE up.user_id = ?
    `;
    const results = await queryAsync(sql, [req.session.userId]);
    const permissions = results.map(r => r.perm.trim());
    res.json({ permissions });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
