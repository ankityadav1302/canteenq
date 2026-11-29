const User = require('../models/User');
const { AppError, asyncHandler } = require('../utils/AppError');
const {
  signAccessToken, signRefreshToken, verifyRefreshToken, hashToken,
} = require('../utils/tokens');

async function issueTokens(user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });
  return { accessToken, refreshToken };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/register  (always creates a student)
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password) throw new AppError('Name, email and password are required');
  if (!EMAIL_RE.test(email)) throw new AppError('Invalid email');
  if (String(password).length < 6) throw new AppError('Password must be at least 6 characters');

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw new AppError('Email already registered', 409);

  const user = await User.create({ name, email, password, role: 'student' });
  const tokens = await issueTokens(user);
  res.status(201).json({ user, ...tokens });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) throw new AppError('Email and password are required');

  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new AppError('Invalid email or password', 401);

  const tokens = await issueTokens(user);
  res.json({ user, ...tokens });
});

// POST /api/auth/refresh  { refreshToken } -> new access + rotated refresh token
exports.refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body || {};
  if (!refreshToken) throw new AppError('Refresh token required', 401);

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new AppError('Refresh token invalid or expired', 401);
  }

  const user = await User.findById(payload.id).select('+refreshTokenHash');
  if (!user || user.refreshTokenHash !== hashToken(refreshToken)) {
    throw new AppError('Refresh token revoked', 401);
  }

  const tokens = await issueTokens(user); // rotation
  res.json({ user, ...tokens });
});

// POST /api/auth/logout  (protected)
exports.logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, { $unset: { refreshTokenHash: 1 } });
  res.json({ message: 'Logged out' });
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) throw new AppError('User not found', 404);
  res.json({ user });
});
