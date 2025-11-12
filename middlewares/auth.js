// Check if user is logged in
function requireLogin(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ message: "Not logged in" });
  next();
}

// Check if user has a specific permission
function requirePermission(permissionName) {
  return (req, res, next) => {
    const userPermissions = req.session.permissions || [];
    if (!userPermissions.includes(permissionName)) {
      return res.status(403).json({ message: "Forbidden: insufficient permission" });
    }
    next();
  };
}

module.exports = { requireLogin, requirePermission };
