import { findUserById } from '../models/Users.js';

export async function loginWithId(req, res) {
  // Check if already logged in
  if (req.session.user) {
    return res.status(400).json({ message: 'Already logged in' });
  }

  const { userId } = req.body;

  // Validate input
  if (!userId || typeof userId !== 'number') {
    return res.status(400).json({ message: 'Invalid user ID' });
  }

  try {
    const user = await findUserById(userId);
    if (!user) return res.status(401).json({ message: 'Invalid user ID' });

    // Save user info in session
    req.session.user = { id: user.id, name: user.name };
    res.json({ message: 'Login successful', user: req.session.user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
}

export async function logout(req, res) {
  req.session.destroy(err => {
    if (err) return res.status(500).json({ message: 'Logout failed' });
    res.clearCookie('connect.sid');
    res.json({ message: 'Logged out successfully' });
  });
}
