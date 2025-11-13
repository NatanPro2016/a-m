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

module.exports = router;
