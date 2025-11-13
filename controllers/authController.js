const { findUserById } = require('../models/Users'); // CommonJS import

// ---------------------------
// Login with User ID
// ---------------------------
async function loginWithId(req, res) {
  try {
    // Already logged in
    if (req.session.user) {
      return res.status(400).json({ message: 'Already logged in' });
    }

    const { userId } = req.body;

    // Validate input
    if (!userId || typeof userId !== 'number') {
      return res.status(400).json({ message: 'Invalid user ID' });
    }

    // Find user
    const user = await findUserById(userId);
    if (!user) return res.status(401).json({ message: 'User not found' });

    // Save minimal user info in session
    req.session.user = { id: user.id, name: user.name };

    res.json({ message: 'Login successful', user: req.session.user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
}

// ---------------------------
// Logout
// ---------------------------
function logout(req, res) {
  if (!req.session.user) {
    return res.status(400).json({ message: 'Not logged in' });
  }

  req.session.destroy(err => {
    if (err) {
      console.error('Logout error:', err);
      return res.status(500).json({ message: 'Logout failed' });
    }

    res.clearCookie('connect.sid'); // Clear session cookie
    res.json({ message: 'Logged out successfully' });
  });
}

// ---------------------------
// Export functions
// ---------------------------
module.exports = {
  loginWithId,
  logout,
};
