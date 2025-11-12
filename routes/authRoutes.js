const express = require("express");
const router = express.Router();
const {
  findUserByUsername,
  checkPassword,
  getUserPermissions,
} = require("../models/userModel");
const {
  createSession,
  revokeSession,
  getActiveSessions,
} = require("../models/sessionModel");

// Login
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const user = await findUserByUsername(username);
    if (!user) return res.status(401).json({ message: "Invalid username" });

    const match = await checkPassword(user, password);
    if (!match) return res.status(401).json({ message: "Invalid password" });

    const permissions = await getUserPermissions(user.id);

    req.session.userId = user.id;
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
      permissions,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Logout
router.post("/logout", async (req, res) => {
  await revokeSession(req.sessionID);
  req.session.destroy((err) => {
    if (err) return res.status(500).json({ message: "Logout error" });
    res.json({ message: "Logged out" });
  });
});

module.exports = router;
