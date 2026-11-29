const { verifyAccessToken } = require('../utils/tokens');
const { AppError } = require('../utils/AppError');

// Verifies the JWT access token from "Authorization: Bearer <token>"
function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError('Not authenticated', 401));
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.id, role: payload.role, name: payload.name };
    next();
  } catch {
    next(new AppError('Access token invalid or expired', 401));
  }
}

// RBAC: allow only the listed roles
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('You do not have permission for this action', 403));
  }
  next();
};

module.exports = { protect, authorize };
