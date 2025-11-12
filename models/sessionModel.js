const db = require("../config/dbconfig");

async function createSession(userId, sessionId, userAgent) {
  return db.promise().query(
    "INSERT INTO session (user_id, session_id, user_agent, created_at) VALUES (?, ?, ?, NOW())",
    [userId, sessionId, userAgent]
  );
}

async function revokeSession(sessionId) {
  return db.promise().query(
    "UPDATE session SET revoked = 1, updated_at = NOW() WHERE session_id = ?",
    [sessionId]
  );
}

async function getActiveSessions(userId) {
  const [rows] = await db.promise().query(
    "SELECT * FROM session WHERE user_id = ? AND revoked = 0",
    [userId]
  );
  return rows;
}

module.exports = { createSession, revokeSession, getActiveSessions };
