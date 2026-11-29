const User = require('../models/User');
const { ROLES } = require('../models/User');
const { AppError, asyncHandler } = require('../utils/AppError');

// GET /api/users  (admin)
exports.list = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  res.json({ users });
});

// PATCH /api/users/:id/role  (admin)  { role }
exports.updateRole = asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  if (!ROLES.includes(role)) throw new AppError('Invalid role');
  if (req.params.id === req.user.id) throw new AppError('You cannot change your own role');
  const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
  if (!user) throw new AppError('User not found', 404);
  // force re-login so the new role is reflected in their tokens
  await User.updateOne({ _id: user._id }, { $unset: { refreshTokenHash: 1 } });
  res.json({ user });
});

// DELETE /api/users/:id  (admin)
exports.remove = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) throw new AppError('You cannot delete yourself');
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new AppError('User not found', 404);
  res.json({ message: 'User deleted' });
});
